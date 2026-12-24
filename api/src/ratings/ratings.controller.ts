import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiQuery,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  type RatingForm,
  ratingSchema,
  type ReviewForm,
  reviewSchema,
} from '@stripoteka/schemas';
import { UserId } from '../auth/user-id.js';
import { ApiErrorsDto } from '../common/api-error.dto.js';
import { IdPipe } from '../common/id.pipe.js';
import { OwnRatingDto } from './ratings.dto.js';
import { RatingsService } from './ratings.service.js';

@Controller('me/ratings/:editionId')
@ApiUnauthorizedResponse()
@ApiNotFoundResponse()
export class RatingsController {
  constructor(private readonly ratings: RatingsService) {}

  @Get()
  findOwn(
    @UserId() userId: number,
    @Param('editionId', IdPipe) editionId: number,
  ): Promise<OwnRatingDto> {
    return this.ratings.findOwn(userId, editionId);
  }

  @Put()
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  setValue(
    @UserId() userId: number,
    @Param('editionId', IdPipe) editionId: number,
    @Body({ schema: ratingSchema }) { value }: RatingForm,
  ): Promise<OwnRatingDto> {
    return this.ratings.setValue(userId, editionId, value);
  }

  @Delete()
  @ApiQuery({ name: 'withReview', required: false, type: Boolean })
  @ApiConflictResponse({ type: ApiErrorsDto })
  remove(
    @UserId() userId: number,
    @Param('editionId', IdPipe) editionId: number,
    @Query('withReview') withReview: unknown,
  ): Promise<OwnRatingDto> {
    return this.ratings.remove(userId, editionId, withReview === 'true');
  }

  @Put('review')
  @ApiBadRequestResponse({ type: ApiErrorsDto })
  @ApiConflictResponse({ type: ApiErrorsDto })
  setReview(
    @UserId() userId: number,
    @Param('editionId', IdPipe) editionId: number,
    @Body({ schema: reviewSchema }) { review }: ReviewForm,
  ): Promise<OwnRatingDto> {
    return this.ratings.setReview(userId, editionId, review);
  }

  @Delete('review')
  removeReview(
    @UserId() userId: number,
    @Param('editionId', IdPipe) editionId: number,
  ): Promise<OwnRatingDto> {
    return this.ratings.removeReview(userId, editionId);
  }
}
