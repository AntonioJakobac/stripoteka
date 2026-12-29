import { Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiQuery } from '@nestjs/swagger';
import { PagePipe } from '../common/page.pipe.js';
import { SearchPipe } from '../common/search.pipe.js';
import { SearchPageDto } from './search.dto.js';
import { SearchService } from './search.service.js';
import { type Sort, SortPipe, SORTS } from './sort.pipe.js';

@Public()
@Controller('search')
export class SearchController {
  constructor(private readonly service: SearchService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  @ApiQuery({ name: 'page', required: false })
  @ApiQuery({ name: 'sort', required: false, enum: SORTS })
  search(
    @Query('q', SearchPipe) text: string,
    @Query('page', PagePipe) page: number,
    @Query('sort', SortPipe) sort?: Sort,
  ): Promise<SearchPageDto> {
    return this.service.search(text, page, sort);
  }
}
