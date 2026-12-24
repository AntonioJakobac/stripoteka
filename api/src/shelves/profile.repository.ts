import { Injectable } from '@nestjs/common';
import { coverFields } from '../covers/cover-fields.js';
import { Shelf } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  findUser(slug: string) {
    return this.prisma.user.findUnique({
      where: { slug },
      select: {
        id: true,
        shelfName: true,
        slug: true,
        createdAt: true,
        shelfItems: {
          select: {
            shelf: true,
            editionId: true,
            edition: { select: { number: true, seriesId: true } },
          },
        },
      },
    });
  }

  /** Every series with a comic that is owned or read, and how many of its editions have a number. */
  findSeries(userId: number) {
    return this.prisma.series.findMany({
      where: {
        editions: {
          some: {
            shelfItems: {
              some: { userId, shelf: { in: [Shelf.OWNED, Shelf.READ] } },
            },
          },
        },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        publisher: { select: { name: true } },
        _count: { select: { editions: { where: { number: { not: null } } } } },
      },
    });
  }

  findEditions(seriesIds: number[]) {
    return this.prisma.edition.findMany({
      where: { seriesId: { in: seriesIds } },
      select: {
        id: true,
        slug: true,
        title: true,
        number: true,
        year: true,
        seriesId: true,
      },
    });
  }

  /** The last ratings that the user changed, each with the oldest edition of its story. */
  findLastRatings(userId: number, take: number) {
    return this.prisma.rating.findMany({
      where: { userId },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      take,
      select: {
        value: true,
        review: true,
        work: {
          select: {
            editions: {
              orderBy: [
                { year: { sort: 'asc', nulls: 'last' } },
                { id: 'asc' },
              ],
              take: 1,
              select: {
                slug: true,
                title: true,
                number: true,
                ...coverFields,
                series: { select: { name: true } },
              },
            },
          },
        },
      },
    });
  }

  findWanted(userId: number) {
    return this.prisma.edition.findMany({
      where: { shelfItems: { some: { userId, shelf: Shelf.WANTED } } },
      select: {
        slug: true,
        title: true,
        number: true,
        year: true,
        ...coverFields,
        series: {
          select: {
            id: true,
            name: true,
            publisher: { select: { name: true } },
          },
        },
      },
    });
  }
}
