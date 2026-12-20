import { Get } from '@nestjs/common';
import { AdminController } from '../auth/editor.guard.js';
import { AdminPublisherListItemDto } from './admin-publishers.dto.js';
import { AdminPublishersService } from './admin-publishers.service.js';

@AdminController('publishers')
export class AdminPublishersController {
  constructor(private readonly publishers: AdminPublishersService) {}

  @Get()
  findAll(): Promise<AdminPublisherListItemDto[]> {
    return this.publishers.findAll();
  }
}
