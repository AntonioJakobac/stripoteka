import { Injectable, NotFoundException } from '@nestjs/common';
import { sortByName } from '../common/sorting.js';
import { PublisherDto } from './publishers.dto.js';
import { PublishersRepository } from './publishers.repository.js';

@Injectable()
export class PublishersService {
  constructor(private readonly repository: PublishersRepository) {}

  async findOne(slug: string): Promise<PublisherDto> {
    const publisher = await this.repository.findBySlug(slug);
    if (!publisher) {
      throw new NotFoundException();
    }

    return {
      ...publisher,
      series: sortByName(publisher.series).map(({ _count, ...item }) => ({
        ...item,
        editionCount: _count.editions,
      })),
    };
  }
}
