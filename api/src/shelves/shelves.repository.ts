import { Injectable } from '@nestjs/common';
import { Shelf } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** A comic that is owned is no longer wanted, and the other way round. */
const OPPOSITE: Partial<Record<Shelf, Shelf>> = {
  OWNED: Shelf.WANTED,
  WANTED: Shelf.OWNED,
};

@Injectable()
export class ShelvesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async add(userId: number, editionId: number, shelf: Shelf) {
    const opposite = OPPOSITE[shelf];
    await this.prisma.$transaction(async (transaction) => {
      // One change of a user's shelves at a time, or two could leave a comic both owned and wanted.
      await transaction.$executeRaw`SELECT FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;
      if (opposite) {
        await transaction.shelfItem.deleteMany({
          where: { userId, editionId, shelf: opposite },
        });
      }
      await transaction.shelfItem.createMany({
        data: { userId, editionId, shelf },
        skipDuplicates: true,
      });
    });
  }

  async remove(userId: number, editionId: number, shelf: Shelf) {
    await this.prisma.shelfItem.deleteMany({
      where: { userId, editionId, shelf },
    });
  }

  findEdition(userId: number, editionId: number) {
    return this.prisma.edition.findUnique({
      where: { id: editionId },
      select: { shelfItems: { where: { userId }, select: { shelf: true } } },
    });
  }

  /** Only the editions that are on some shelf of this user. */
  findSeries(userId: number, seriesId: number) {
    return this.prisma.series.findUnique({
      where: { id: seriesId },
      select: {
        editions: {
          where: { shelfItems: { some: { userId } } },
          orderBy: { id: 'asc' },
          select: {
            id: true,
            shelfItems: { where: { userId }, select: { shelf: true } },
          },
        },
      },
    });
  }
}
