import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  SessionRecord,
  SessionStore,
} from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';

/** Where `@nestjs/authentication` keeps its sessions. */
@Injectable()
export class SessionsRepository implements SessionStore {
  constructor(
    private readonly prisma: PrismaService,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ sessions: this });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        user: { select: { shelfName: true, slug: true, isEditor: true } },
      },
    });
    if (!session) {
      return undefined;
    }
    const { user, userId, ...times } = session;
    return { ...times, userId: String(userId), extra: { user } };
  }

  async createSession(record: SessionRecord) {
    const { id, userId, createdAt, expiresAt, lastActiveAt } = record;
    await this.prisma.session.deleteMany({
      where: { expiresAt: { lt: createdAt } },
    });
    await this.prisma.session.create({
      data: { id, userId: Number(userId), createdAt, expiresAt, lastActiveAt },
    });
  }

  async touchSession(id: string, lastActiveAt: Date) {
    await this.prisma.session.updateMany({
      where: { id, lastActiveAt: { lt: lastActiveAt } },
      data: { lastActiveAt },
    });
  }

  async deleteSession(id: string) {
    const { count } = await this.prisma.session.deleteMany({ where: { id } });
    return count > 0;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const sessions = await this.prisma.session.findMany({
      where: { userId: Number(userId) },
    });
    return sessions.map((session) => ({ ...session, userId }));
  }

  async deleteUserSessions(userId: string) {
    await this.prisma.session.deleteMany({ where: { userId: Number(userId) } });
  }
}
