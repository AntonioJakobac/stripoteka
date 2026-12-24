import { Injectable } from '@nestjs/common';
import { Prisma, type Rating } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { refusalOf } from '../prisma/refusals.js';

/** Thrown inside a transaction, so nothing of it is saved. */
class EditionMoved extends Error {}

@Injectable()
export class RatingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOwn(userId: number, editionId: number) {
    return this.prisma.edition.findUnique({
      where: { id: editionId },
      select: {
        workId: true,
        work: {
          select: {
            ratings: {
              where: { userId },
              select: { value: true, review: true },
            },
          },
        },
      },
    });
  }

  /** Works without ratings are left out. */
  async findTotals(workIds: number[]) {
    const rows = await this.prisma.rating.groupBy({
      by: ['workId'],
      where: { workId: { in: workIds } },
      _sum: { value: true },
      _count: true,
    });
    return rows.map(({ workId, _sum, _count }) => ({
      workId,
      sum: _sum.value ?? 0,
      count: _count,
    }));
  }

  // Saving what is already there writes nothing, so it does not count as a change.

  /**
   * An editor may move the edition to another story meanwhile, or delete the old story, and
   * then it starts again, once. Only a rating does: a review, or a consent to delete one,
   * was meant for the story that the user was looking at.
   */
  async setValue(userId: number, editionId: number, value: number) {
    try {
      await this.saveValue(userId, editionId, value, true);
    } catch (error) {
      if (!(error instanceof EditionMoved) && refusalOf(error) !== 'linked') {
        throw error;
      }
      await this.saveValue(userId, editionId, value, false);
    }
  }

  private async saveValue(
    userId: number,
    editionId: number,
    value: number,
    refuseMoved: boolean,
  ) {
    await this.change(
      userId,
      editionId,
      async (transaction, workId, rating) => {
        if (!rating) {
          await transaction.rating.create({ data: { userId, workId, value } });
        } else if (rating.value !== value) {
          await transaction.rating.update({
            where: { id: rating.id },
            data: { value },
          });
        }
        // A lock on the edition would make ratings wait for a whole import.
        const isThere = await transaction.edition.count({
          where: { id: editionId, workId },
        });
        if (refuseMoved && !isThere) {
          throw new EditionMoved();
        }
      },
    );
  }

  /** False when there is a review and `withReview` does not allow deleting it. */
  remove(userId: number, editionId: number, withReview: boolean) {
    return this.change(userId, editionId, async (transaction, _, rating) => {
      if (rating && rating.review !== null && !withReview) {
        return false;
      }
      if (rating) {
        await transaction.rating.delete({ where: { id: rating.id } });
      }
      return true;
    });
  }

  /** False when the user has not rated the story. */
  setReview(userId: number, editionId: number, review: string) {
    return this.change(userId, editionId, async (transaction, _, rating) => {
      if (rating && rating.review !== review) {
        await transaction.rating.update({
          where: { id: rating.id },
          data: { review, reviewedAt: rating.reviewedAt ?? new Date() },
        });
      }
      return rating !== null;
    });
  }

  async removeReview(userId: number, editionId: number) {
    await this.change(userId, editionId, async (transaction, _, rating) => {
      if (rating && rating.review !== null) {
        await transaction.rating.update({
          where: { id: rating.id },
          data: { review: null, reviewedAt: null },
        });
      }
    });
  }

  /** Gives `work` the rating as it is, and nobody can change it until `work` is done. */
  private change<T>(
    userId: number,
    editionId: number,
    work: (
      transaction: Prisma.TransactionClient,
      workId: number,
      rating: Rating | null,
    ) => Promise<T>,
  ) {
    return this.prisma.$transaction(async (transaction) => {
      // The lock on the user stops their other requests, also while there is no rating to lock.
      await transaction.$executeRaw`SELECT FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
      const { workId } = await transaction.edition.findUniqueOrThrow({
        where: { id: editionId },
        select: { workId: true },
      });
      // The lock on the rating stops an editor who is deleting the review.
      await transaction.$executeRaw`
        SELECT FROM "Rating" WHERE "userId" = ${userId} AND "workId" = ${workId} FOR UPDATE`;
      const rating = await transaction.rating.findUnique({
        where: { userId_workId: { userId, workId } },
      });
      return work(transaction, workId, rating);
    });
  }
}
