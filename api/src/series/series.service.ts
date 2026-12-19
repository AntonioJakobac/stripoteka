import { Injectable, NotFoundException } from '@nestjs/common';
import { sortByName } from '../common/sort-by-name.js';
import { visibleCover } from '../common/visible-cover.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SeriesDto, SeriesListItemDto } from './series.dto.js';

@Injectable()
export class SeriesService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<SeriesListItemDto[]> {
    const series = await this.prisma.series.findMany({
      select: {
        slug: true,
        name: true,
        finished: true,
        publisher: { select: { slug: true, name: true } },
        _count: { select: { editions: true } },
      },
    });

    return sortByName(series).map(({ _count, ...item }) => ({
      ...item,
      editionCount: _count.editions,
    }));
  }

  async findOne(slug: string): Promise<SeriesDto> {
    const series = await this.prisma.series.findUnique({
      where: { slug },
      select: {
        slug: true,
        name: true,
        description: true,
        finished: true,
        publisher: { select: { slug: true, name: true } },
        editions: {
          select: {
            slug: true,
            title: true,
            number: true,
            year: true,
            coverPath: true,
            coverAllowed: true,
          },
          orderBy: [
            { number: { sort: 'asc', nulls: 'last' } },
            { year: { sort: 'asc', nulls: 'last' } },
            { title: 'asc' },
          ],
        },
      },
    });
    if (!series) {
      throw new NotFoundException();
    }

    return {
      ...series,
      editions: series.editions.map(({ coverAllowed, coverPath, ...item }) => ({
        ...item,
        coverPath: visibleCover({ coverPath, coverAllowed }),
      })),
    };
  }
}
