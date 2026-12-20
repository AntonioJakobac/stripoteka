import { Injectable, NotFoundException } from '@nestjs/common';
import { SeriesForm } from '@stripoteka/schemas';
import { choiceGone, nameTaken, stillHas } from '../common/catalog-errors.js';
import { sortByName } from '../common/sorting.js';
import { orRefuse } from '../prisma/refusals.js';
import { AdminSeriesDto, AdminSeriesListItemDto } from './admin-series.dto.js';
import { AdminSeriesRepository } from './admin-series.repository.js';

@Injectable()
export class AdminSeriesService {
  constructor(private readonly repository: AdminSeriesRepository) {}

  async findAll(): Promise<AdminSeriesListItemDto[]> {
    return sortByName(await this.repository.findAll());
  }

  async findOne(id: number): Promise<AdminSeriesDto> {
    const series = await this.repository.findById(id);
    if (!series) {
      throw new NotFoundException();
    }
    return series;
  }

  create(form: SeriesForm): Promise<AdminSeriesDto> {
    return orRefuse(this.repository.create(form), {
      duplicate: nameTaken(),
      linked: choiceGone('publisherId'),
    });
  }

  update(id: number, form: SeriesForm): Promise<AdminSeriesDto> {
    return orRefuse(this.repository.update(id, form), {
      duplicate: nameTaken(),
      linked: choiceGone('publisherId'),
      missing: new NotFoundException(),
    });
  }

  async delete(id: number) {
    await orRefuse(this.repository.delete(id), {
      linked: stillHas('HAS_EDITIONS'),
      missing: new NotFoundException(),
    });
  }
}
