import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PublishersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.publisher.findMany({ select: { id: true, name: true } });
  }

  findBySlug(slug: string) {
    return this.prisma.publisher.findUnique({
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
  }
}
