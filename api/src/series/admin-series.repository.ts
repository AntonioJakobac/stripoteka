import { Injectable } from '@nestjs/common';
import { SeriesForm, toSlug } from '@stripoteka/schemas';
import { freeSlug } from '../common/free-slug.js';
import { searchTextOf } from '../common/search-text.js';
import { Prisma } from '../generated/prisma/client.js';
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

const dataFrom = (form: SeriesForm) => ({
  ...form,
  searchText: searchTextOf(form.name, ...form.altNames),
});

export async function addSeries(
  transaction: Prisma.TransactionClient,
  form: SeriesForm,
) {
  const slug = toSlug(form.name);
  const similar = await transaction.series.findMany({
    where: { slug: { startsWith: slug } },
    select: { slug: true },
  });
  return transaction.series.create({
    data: { ...dataFrom(form), slug: freeSlug(slug, similar) },
    select,
  });
}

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
    return inCatalogTransaction(this.prisma, (transaction) =>
      addSeries(transaction, form),
    );
  }

  update(id: number, form: SeriesForm) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.series.update({
        where: { id },
        data: dataFrom(form),
        select,
      }),
    );
  }

  delete(id: number) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.series.delete({ where: { id }, select: { id: true } }),
    );
  }
}
