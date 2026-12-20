import { Injectable, NotFoundException } from '@nestjs/common';
import { PublisherForm } from '@stripoteka/schemas';
import { nameTaken, stillHas } from '../common/catalog-errors.js';
import { sortByName } from '../common/sorting.js';
import { orRefuse } from '../prisma/refusals.js';
import {
  AdminPublisherDto,
  AdminPublisherListItemDto,
} from './admin-publishers.dto.js';
import { AdminPublishersRepository } from './admin-publishers.repository.js';

@Injectable()
export class AdminPublishersService {
  constructor(private readonly repository: AdminPublishersRepository) {}

  async findAll(): Promise<AdminPublisherListItemDto[]> {
    return sortByName(await this.repository.findAll());
  }

  async findOne(id: number): Promise<AdminPublisherDto> {
    const publisher = await this.repository.findById(id);
    if (!publisher) {
      throw new NotFoundException();
    }
    return publisher;
  }

  create(form: PublisherForm): Promise<AdminPublisherDto> {
    return orRefuse(this.repository.create(form), { duplicate: nameTaken() });
  }

  update(id: number, form: PublisherForm): Promise<AdminPublisherDto> {
    return orRefuse(this.repository.update(id, form), {
      duplicate: nameTaken(),
      missing: new NotFoundException(),
    });
  }

  async delete(id: number) {
    await orRefuse(this.repository.delete(id), {
      linked: stillHas('HAS_SERIES'),
      missing: new NotFoundException(),
    });
  }
}
