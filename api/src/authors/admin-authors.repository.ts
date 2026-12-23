import { Injectable } from '@nestjs/common';
import { AuthorForm } from '@stripoteka/schemas';
import { searchTextOf } from '../common/search-text.js';
import { inCatalogTransaction } from '../prisma/catalog-transaction.js';
import { PrismaService } from '../prisma/prisma.service.js';

const select = { id: true, name: true } as const;

const dataFrom = ({ name }: AuthorForm) => ({
  name,
  searchText: searchTextOf(name),
});

@Injectable()
export class AdminAuthorsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.author.findMany({ select });
  }

  findById(id: number) {
    return this.prisma.author.findUnique({ where: { id }, select });
  }

  create(form: AuthorForm) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.author.create({ data: dataFrom(form), select }),
    );
  }

  update(id: number, form: AuthorForm) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.author.update({
        where: { id },
        data: dataFrom(form),
        select,
      }),
    );
  }

  delete(id: number) {
    return inCatalogTransaction(this.prisma, (transaction) =>
      transaction.author.delete({ where: { id }, select: { id: true } }),
    );
  }
}
