import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ReviewsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findWorkId(editionSlug: string) {
    const edition = await this.prisma.edition.findUnique({
      where: { slug: editionSlug },
      select: { workId: true },
    });
    return edition?.workId;
  }

  count(workId: number, exceptSlug?: string) {
    return this.prisma.rating.count({ where: published(workId, exceptSlug) });
  }

  findPage(
    workId: number,
    exceptSlug: string | undefined,
    skip: number,
    take: number,
  ) {
    return this.prisma.rating.findMany({
      where: published(workId, exceptSlug),
      orderBy: [{ reviewedAt: 'desc' }, { id: 'desc' }],
      skip,
      take,
      select: {
        id: true,
        value: true,
        review: true,
        user: { select: { shelfName: true, slug: true } },
      },
    });
  }

  /** False when there is a review, but not with this text. */
  async removeSeen(id: number, review: string) {
    // Prisma would also move updatedAt, and then the profile would show it as the owner's change.
    const removed = await this.prisma.$executeRaw`
      UPDATE "Rating" SET "review" = NULL, "reviewedAt" = NULL
      WHERE "id" = ${id} AND "review" = ${review}`;
    if (removed > 0) {
      return true;
    }
    const left = await this.prisma.rating.count({
      where: { id, review: { not: null } },
    });
    return left === 0;
  }
}

const published = (
  workId: number,
  exceptSlug?: string,
): Prisma.RatingWhereInput => ({
  workId,
  review: { not: null },
  ...(exceptSlug && { user: { slug: { not: exceptSlug } } }),
});
