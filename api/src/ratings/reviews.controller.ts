import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiNotFoundResponse, ApiQuery } from '@nestjs/swagger';
import { PagePipe } from '../common/page.pipe.js';
import { OptionalSlugPipe, SlugPipe } from '../common/slug.pipe.js';
import { ReviewPageDto } from './reviews.dto.js';
import { ReviewsService } from './reviews.service.js';

@Public()
@Controller('editions/:slug/reviews')
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get()
  @ApiNotFoundResponse()
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({
    name: 'except',
    required: false,
    type: String,
    description: 'The profile whose review is left out',
  })
  findPage(
    @Param('slug', SlugPipe) slug: string,
    @Query('page', PagePipe) page: number,
    @Query('except', OptionalSlugPipe) except?: string,
  ): Promise<ReviewPageDto> {
    return this.reviews.findPage(slug, page, except);
  }
}
