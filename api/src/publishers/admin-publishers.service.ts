import { Injectable } from '@nestjs/common';
import { sortByName } from '../common/sorting.js';
import { AdminPublisherListItemDto } from './admin-publishers.dto.js';
import { PublishersRepository } from './publishers.repository.js';

@Injectable()
export class AdminPublishersService {
  constructor(private readonly repository: PublishersRepository) {}

  async findAll(): Promise<AdminPublisherListItemDto[]> {
    return sortByName(await this.repository.findAll());
  }
}
