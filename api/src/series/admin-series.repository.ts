import { Injectable } from '@nestjs/common';
import { SeriesForm, toSlug } from '@stripoteka/schemas';
import { freeSlug } from '../common/free-slug.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

const publisher = { select: { id: true, name: true } } as const;
const select = {
  id: true,
  slug: true,
  name: true,
  altNames: true,
  description: true,
  finished: true,
  publisher,
} as const;

@Injectable()
export class AdminSeriesRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.series.findMany({
      select: { id: true, name: true, publisher },
    });
  }

  findById(id: number) {
    return this.prisma.series.findUnique({ where: { id }, select });
  }

  create(form: SeriesForm) {
    return inCatalogTransaction(this.prisma, async (transaction) => {
      const slug = toSlug(form.name);
      const similar = await transaction.series.findMany({
        where: { slug: { startsWith: slug } },
        select: { slug: true },
      });
      return transaction.series.create({
        data: { ...form, slug: freeSlug(slug, similar) },
        select,
      });
    });
  }

  update(id: number, form: SeriesForm) {
    return this.prisma.series.update({ where: { id }, data: form, select });
  }

  delete(id: number) {
    return this.prisma.series.delete({ where: { id }, select: { id: true } });
  }
}
