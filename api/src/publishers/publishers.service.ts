import { Injectable, NotFoundException } from '@nestjs/common';
import { sortByName } from '../common/sort-by-name.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { PublisherDto } from './publishers.dto.js';

@Injectable()
export class PublishersService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(slug: string): Promise<PublisherDto> {
    const publisher = await this.prisma.publisher.findUnique({
      where: { slug },
      select: {
        slug: true,
        name: true,
        website: true,
        description: true,
        series: {
          select: {
            slug: true,
            name: true,
            finished: true,
            _count: { select: { editions: true } },
          },
        },
      },
    });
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
