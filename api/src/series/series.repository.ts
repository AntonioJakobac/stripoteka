import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class SeriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.series.findMany({
      select: {
        slug: true,
        name: true,
        finished: true,
        publisher: { select: { slug: true, name: true } },
        _count: { select: { editions: true } },
      },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.series.findUnique({
      where: { slug },
      select: {
        id: true,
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
        },
      },
    });
  }
}
