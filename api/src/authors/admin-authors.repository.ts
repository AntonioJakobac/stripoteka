import { Injectable } from '@nestjs/common';
import { AuthorForm } from '@stripoteka/schemas';
import { PrismaService } from '../prisma/prisma.service.js';

const select = { id: true, name: true } as const;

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
    return this.prisma.author.create({ data: form, select });
  }

  update(id: number, form: AuthorForm) {
    return this.prisma.author.update({ where: { id }, data: form, select });
  }

  delete(id: number) {
    return this.prisma.author.delete({ where: { id }, select: { id: true } });
  }
}
