import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiNotFoundResponse } from '@nestjs/swagger';
import { SlugPipe } from '../common/slug.pipe.js';
import { SeriesDto, SeriesListItemDto } from './series.dto.js';
import { SeriesService } from './series.service.js';

@Public()
@Controller('series')
export class SeriesController {
  constructor(private readonly series: SeriesService) {}

  @Get()
  findAll(): Promise<SeriesListItemDto[]> {
    return this.series.findAll();
  }

  @Get(':slug')
  @ApiNotFoundResponse()
  findOne(@Param('slug', SlugPipe) slug: string): Promise<SeriesDto> {
    return this.series.findOne(slug);
  }
}
