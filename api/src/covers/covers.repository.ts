import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

type CoverData = {
  coverName: string | null;
  coverSource: string | null;
  coverAllowed: boolean;
  coverWidth: number | null;
  coverHeight: number | null;
};

@Injectable()
export class CoversRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEdition(id: number) {
    return this.prisma.edition.findUnique({
      where: { id },
      select: { coverName: true },
    });
  }

  async isAllowed(coverName: string) {
    const where = { coverName, coverAllowed: true };
    return (await this.prisma.edition.count({ where })) > 0;
  }

  /** Returns the cover from before, or null when there is no such edition. */
  replace(id: number, data: CoverData) {
    return inCatalogTransaction(this.prisma, async (transaction) => {
      const edition = await transaction.edition.findUnique({
        where: { id },
        select: { coverName: true },
      });
      if (edition) {
        await transaction.edition.update({ where: { id }, data });
      }
      return edition;
    });
  }

  /** Changes nothing when the edition no longer has this cover. */
  async describe(
    id: number,
    coverName: string,
    data: Pick<Prisma.EditionUpdateInput, 'coverSource' | 'coverAllowed'>,
  ) {
    const { count } = await this.prisma.edition.updateMany({
      where: { id, coverName },
      data,
    });
    return count > 0;
  }
}
