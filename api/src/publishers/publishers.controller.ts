import { Controller, Get, Param } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiNotFoundResponse } from '@nestjs/swagger';
import { SlugPipe } from '../common/slug.pipe.js';
import { PublisherDto } from './publishers.dto.js';
import { PublishersService } from './publishers.service.js';

@Public()
@Controller('publishers')
export class PublishersController {
  constructor(private readonly publishers: PublishersService) {}

  @Get(':slug')
  @ApiNotFoundResponse()
  findOne(@Param('slug', SlugPipe) slug: string): Promise<PublisherDto> {
    return this.publishers.findOne(slug);
  }
}
