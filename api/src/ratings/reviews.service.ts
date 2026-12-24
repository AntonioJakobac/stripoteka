import { HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { apiError } from '../common/api-error.js';
import { pageAt } from '../common/paging.js';
import { ReviewPageDto } from './reviews.dto.js';
import { ReviewsRepository } from './reviews.repository.js';

const PAGE_SIZE = 20;

@Injectable()
export class ReviewsService {
  constructor(private readonly repository: ReviewsRepository) {}

  async findPage(
    editionSlug: string,
    wantedPage: number,
    exceptSlug?: string,
  ): Promise<ReviewPageDto> {
    const workId = await this.repository.findWorkId(editionSlug);
    if (workId === undefined) {
      throw new NotFoundException();
    }
    const total = await this.repository.count(workId, exceptSlug);
    const { page, lastPage, skip } = pageAt(
      wantedPage,
      total,
      PAGE_SIZE,
      'last',
    );
    const rows = await this.repository.findPage(
      workId,
      exceptSlug,
      skip,
      PAGE_SIZE,
    );
    const items = rows.map(({ id, value, review, user }) => ({
      id,
      ...user,
      value,
      review: review!,
    }));
    return { items, page, lastPage };
  }

  async removeSeen(id: number, review: string) {
    if (!(await this.repository.removeSeen(id, review))) {
      throw apiError(HttpStatus.CONFLICT, [{ code: 'REVIEW_CHANGED' }]);
    }
  }
}
