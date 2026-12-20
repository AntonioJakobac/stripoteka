import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PublishersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findBySlug(slug: string) {
    return this.prisma.publisher.findUnique({
      where: { slug },
      select: {
        id: true,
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
