import { Injectable, NotFoundException } from '@nestjs/common';
import { compareNumbers, compareText, sortByName } from '../common/sorting.js';
import { visibleCover } from '../common/visible-cover.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { EditionDto } from './editions.dto.js';

const link = { select: { slug: true, name: true } } as const;

@Injectable()
export class EditionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findOne(slug: string): Promise<EditionDto> {
    const edition = await this.prisma.edition.findUnique({
      where: { slug },
      select: {
        slug: true,
        title: true,
        number: true,
        year: true,
        pageCount: true,
        coverPath: true,
        coverAllowed: true,
        series: { select: { slug: true, name: true, publisher: link } },
        authors: {
          select: { role: true, author: { select: { name: true } } },
        },
        work: {
          select: {
            description: true,
            editions: {
              where: { slug: { not: slug } },
              select: {
                slug: true,
                title: true,
                year: true,
                series: { select: { publisher: link } },
              },
            },
          },
        },
      },
    });
    if (!edition) {
      throw new NotFoundException();
    }

    const { work, series, authors, coverAllowed, coverPath, ...rest } = edition;
    const { publisher, ...seriesLink } = series;
    return {
      ...rest,
      coverPath: visibleCover({ coverPath, coverAllowed }),
      description: work.description,
      series: seriesLink,
      publisher,
      authors: sortByName(
        authors.map(({ author, role }) => ({ name: author.name, role })),
      ),
      otherEditions: work.editions
        .toSorted(
          (a, b) =>
            compareNumbers(a.year, b.year) || compareText(a.title, b.title),
        )
        .map(({ series: other, ...item }) => ({
          ...item,
          publisher: other.publisher,
        })),
    };
  }
}
