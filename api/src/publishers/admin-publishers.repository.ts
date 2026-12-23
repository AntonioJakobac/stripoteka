import { Injectable } from '@nestjs/common';
import { PublisherForm, toSlug } from '@stripoteka/schemas';
import { freeSlug } from '../common/free-slug.js';
import { searchTextOf } from '../common/search-text.js';
import { Prisma } from '../generated/prisma/client.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

const select = {
  id: true,
  slug: true,
  name: true,
  website: true,
  description: true,
} as const;

const dataFrom = (form: PublisherForm) => ({
  ...form,
  searchText: searchTextOf(form.name),
});

export async function addPublisher(
  transaction: Prisma.TransactionClient,
  form: PublisherForm,
) {
  const slug = toSlug(form.name);
  const similar = await transaction.publisher.findMany({
    where: { slug: { startsWith: slug } },
    select: { slug: true },
  });
  return transaction.publisher.create({
    data: { ...dataFrom(form), slug: freeSlug(slug, similar) },
    select,
  });
}

@Injectable()
export class AdminPublishersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.publisher.findMany({ select: { id: true, name: true } });
  }

  findById(id: number) {
    return this.prisma.publisher.findUnique({ where: { id }, select });
  }

  create(form: PublisherForm) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      addPublisher(transaction, form),
    );
  }

  update(id: number, form: PublisherForm) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.publisher.update({
        where: { id },
        data: dataFrom(form),
        select,
      }),
    );
  }

  delete(id: number) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.publisher.delete({
        where: { id },
        select: { id: true },
      }),
    );
  }
}
