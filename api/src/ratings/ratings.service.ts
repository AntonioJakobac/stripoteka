import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '../common/api-error.js';
import { orRefuse } from '../prisma/refusals.js';
import { averageOf } from './average.js';
import { OwnRatingDto, RatingSummaryDto } from './ratings.dto.js';
import { RatingsRepository } from './ratings.repository.js';

@Injectable()
export class RatingsService {
  constructor(private readonly repository: RatingsRepository) {}

  async findOwn(userId: number, editionId: number): Promise<OwnRatingDto> {
    const asOf = Date.now();
    const edition = await this.repository.findOwn(userId, editionId);
    if (!edition) {
      throw new NotFoundException();
    }
    const { workId, work } = edition;
    const own = work.ratings.at(0);
    const summaryOf = await this.findSummaries([workId]);
    return {
      asOf,
      workId,
      value: own?.value ?? null,
      review: own?.review ?? null,
      rating: summaryOf(workId),
    };
  }

  async setValue(userId: number, editionId: number, value: number) {
    await orMissing(this.repository.setValue(userId, editionId, value));
    return this.findOwn(userId, editionId);
  }

  async remove(userId: number, editionId: number, withReview: boolean) {
    const isRemoved = await orMissing(
      this.repository.remove(userId, editionId, withReview),
    );
    if (!isRemoved) {
      throw apiError(HttpStatus.CONFLICT, [{ code: 'HAS_REVIEW' }]);
    }
    return this.findOwn(userId, editionId);
  }

  async setReview(userId: number, editionId: number, review: string) {
    const isSaved = await orMissing(
      this.repository.setReview(userId, editionId, review),
    );
    if (!isSaved) {
      throw apiError(HttpStatus.CONFLICT, [{ code: 'NOT_RATED' }]);
    }
    return this.findOwn(userId, editionId);
  }

  async removeReview(userId: number, editionId: number) {
    await orMissing(this.repository.removeReview(userId, editionId));
    return this.findOwn(userId, editionId);
  }

  /** Reads the ratings of all these works at once, and returns where to look one up. */
  async findSummaries(workIds: number[]) {
    const totals = await this.repository.findTotals(workIds);
    const byWork = new Map(totals.map((total) => [total.workId, total]));
    return (workId: number): RatingSummaryDto => {
      const { sum, count } = byWork.get(workId) ?? { sum: 0, count: 0 };
      return { average: averageOf(sum, count), count };
    };
  }
}

/** The edition may be missing from the start, or deleted together with its work meanwhile. */
const orMissing = <T>(write: Promise<T>) =>
  orRefuse(write, {
    missing: new NotFoundException(),
    linked: new NotFoundException(),
  });
