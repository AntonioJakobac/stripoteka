import { Controller, Get, Param } from '@nestjs/common';
import { ApiNotFoundResponse } from '@nestjs/swagger';
import { SlugPipe } from '../common/slug.pipe.js';
import { EditionDto } from './editions.dto.js';
import { EditionsService } from './editions.service.js';

@Controller('editions')
export class EditionsController {
  constructor(private readonly editions: EditionsService) {}

  @Get(':slug')
  @ApiNotFoundResponse()
  findOne(@Param('slug', SlugPipe) slug: string): Promise<EditionDto> {
    return this.editions.findOne(slug);
  }
}
