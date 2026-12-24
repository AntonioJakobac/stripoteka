import { Body, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common';
import { ApiBadRequestResponse, ApiConflictResponse } from '@nestjs/swagger';
import { type ReviewForm, reviewSchema } from '@stripoteka/schemas';
import { AdminController } from '../auth/editor.guard.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { ReviewsService } from './reviews.service.js';

@AdminController('reviews')
export class AdminReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  /** Deletes only the text that the editor has seen; the rating stays. */
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  remove(
    @Param('id', IdPipe) id: number,
    @Body({ schema: reviewSchema }) { review }: ReviewForm,
  ): Promise<void> {
    return this.reviews.removeSeen(id, review);
  }
}
