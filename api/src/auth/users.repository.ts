import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, shelfName: true, slug: true, passwordHash: true },
    });
  }

  async findTaken({ slug, email }: { slug: string; email: string }) {
    const users = await this.prisma.user.findMany({
      where: { OR: [{ slug }, { email }] },
      select: { slug: true, email: true },
    });
    return {
      slug: users.some((user) => user.slug === slug),
      email: users.some((user) => user.email === email),
    };
  }

  /** Returns null when someone else took the name or the email a moment earlier. */
  async create(
    data: Pick<
      Prisma.UserCreateInput,
      'shelfName' | 'slug' | 'email' | 'passwordHash'
    >,
  ) {
    try {
      return await this.prisma.user.create({ data, select: { id: true } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        return null;
      }
      throw error;
    }
  }

  /** Returns null when nobody has an account with this email. */
  async setEditor(email: string, isEditor: boolean) {
    const [user] = await this.prisma.user.updateManyAndReturn({
      where: { email },
      data: { isEditor },
      select: { shelfName: true },
    });
    return user ?? null;
  }

  async delete(id: number) {
    await this.prisma.user.delete({ where: { id } });
  }
}
