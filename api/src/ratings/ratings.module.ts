import { Module } from '@nestjs/common';
import { AdminReviewsController } from './admin-reviews.controller.js';
import { RatingsController } from './ratings.controller.js';
import { RatingsRepository } from './ratings.repository.js';
import { RatingsService } from './ratings.service.js';
import { ReviewsController } from './reviews.controller.js';
import { ReviewsRepository } from './reviews.repository.js';
import { ReviewsService } from './reviews.service.js';

@Module({
  controllers: [RatingsController, ReviewsController, AdminReviewsController],
  providers: [
    RatingsService,
    RatingsRepository,
    ReviewsService,
    ReviewsRepository,
  ],
  exports: [RatingsService],
})
export class RatingsModule {}
