import { Injectable } from '@nestjs/common';
import { coverFields } from '../covers/cover-fields.js';
import { PrismaService } from '../prisma/prisma.service.js';

const link = { select: { slug: true, name: true } } as const;

@Injectable()
export class EditionsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findBySlug(slug: string) {
    return this.prisma.edition.findUnique({
      where: { slug },
      select: {
        id: true,
        slug: true,
        title: true,
        number: true,
        year: true,
        pageCount: true,
        ...coverFields,
        series: { select: { slug: true, name: true, publisher: link } },
        authors: {
          select: { role: true, author: { select: { name: true } } },
        },
        work: {
          select: {
            id: true,
            description: true,
            editions: {
              where: { slug: { not: slug } },
              select: {
                slug: true,
                title: true,
                year: true,
                ...coverFields,
                series: { select: { publisher: link } },
              },
            },
          },
        },
      },
    });
  }
}
