import { Injectable, NotFoundException } from '@nestjs/common';
import { compareNumbers, compareText, sortByName } from '../common/sorting.js';
import { visibleCover } from '../common/visible-cover.js';
import { SeriesDto, SeriesListItemDto } from './series.dto.js';
import { SeriesRepository } from './series.repository.js';

@Injectable()
export class SeriesService {
  constructor(private readonly repository: SeriesRepository) {}

  async findAll(): Promise<SeriesListItemDto[]> {
    const series = await this.repository.findAll();

    return sortByName(series).map(({ _count, ...item }) => ({
      ...item,
      editionCount: _count.editions,
    }));
  }

  async findOne(slug: string): Promise<SeriesDto> {
    const series = await this.repository.findBySlug(slug);
    if (!series) {
      throw new NotFoundException();
    }

    return {
      ...series,
      editions: series.editions
        .toSorted(
          (a, b) =>
            compareNumbers(a.number, b.number) ||
            compareNumbers(a.year, b.year) ||
            compareText(a.title, b.title),
        )
        .map(({ coverAllowed, coverPath, ...item }) => ({
          ...item,
          coverPath: visibleCover({ coverPath, coverAllowed }),
        })),
    };
  }
}
