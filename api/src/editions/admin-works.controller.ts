import { Get, Query } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import { AdminController } from '../auth/editor.guard.js';
import { SearchPipe } from '../common/search.pipe.js';
import { AdminWorkDto } from './admin-editions.dto.js';
import { AdminEditionsService } from './admin-editions.service.js';

/** Stories to choose from in the form for an edition. */
@AdminController('works')
export class AdminWorksController {
  constructor(private readonly editions: AdminEditionsService) {}

  @Get()
  @ApiQuery({ name: 'q', required: false })
  findAll(@Query('q', SearchPipe) search: string): Promise<AdminWorkDto[]> {
    return this.editions.findWorks(search);
  }
}
