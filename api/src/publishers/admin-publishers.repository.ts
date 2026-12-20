import { Injectable } from '@nestjs/common';
import { PublisherForm, toSlug } from '@stripoteka/schemas';
import { freeSlug } from '../common/free-slug.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

const select = {
  id: true,
  slug: true,
  name: true,
  website: true,
  description: true,
} as const;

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
    return inCatalogTransaction(this.prisma, async (transaction) => {
      const slug = toSlug(form.name);
      const similar = await transaction.publisher.findMany({
        where: { slug: { startsWith: slug } },
        select: { slug: true },
      });
      return transaction.publisher.create({
        data: { ...form, slug: freeSlug(slug, similar) },
        select,
      });
    });
  }

  update(id: number, form: PublisherForm) {
    return this.prisma.publisher.update({ where: { id }, data: form, select });
  }

  delete(id: number) {
    return this.prisma.publisher.delete({
      where: { id },
      select: { id: true },
    });
  }
}
