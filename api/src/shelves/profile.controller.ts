import { Controller, Get, Param, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiNotFoundResponse, ApiParam, ApiQuery } from '@nestjs/swagger';
import { PagePipe } from '../common/page.pipe.js';
import { SlugPipe } from '../common/slug.pipe.js';
import { Shelf } from '../generated/prisma/enums.js';
import { ProfileDto } from './profile.dto.js';
import { ProfileService } from './profile.service.js';
import { ShelfPipe, SHELVES } from './shelf.pipe.js';

@Public()
@Controller('users')
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Get(':slug/shelves/:shelf')
  @ApiNotFoundResponse()
  @ApiParam({ name: 'shelf', enum: Object.keys(SHELVES) })
  @ApiQuery({ name: 'page', required: false })
  findShelf(
    @Param('slug', SlugPipe) slug: string,
    @Param('shelf', ShelfPipe) shelf: Shelf,
    @Query('page', PagePipe) page: number,
  ): Promise<ProfileDto> {
    return this.profiles.findShelf(slug, shelf, page);
  }
}
