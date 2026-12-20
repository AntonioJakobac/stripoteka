import { NestExpressApplication } from '@nestjs/platform-express';
import { UsersRepository } from '../src/auth/users.repository.js';
import { setEditor } from '../src/editor/set-editor.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  allRoutes,
  cookieOf,
  send,
  startApp,
} from './account-app.js';

const PREFIX = 'e2e-editor-';
const JSON_TYPE = { 'Content-Type': 'application/json' };

describe('Editor role (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const removeTestRows = () =>
    prisma.user.deleteMany({ where: { email: { startsWith: PREFIX } } });

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const form = (key: string) => accountForm(PREFIX, key);
  const run = (...args: string[]) => setEditor(app.get(UsersRepository), args);
  const register = async (key: string) =>
    cookieOf(
      await send(app, 'POST /auth/sign-up', { body: form(key) }).expect(201),
    );
  const isEditor = async (cookie: string) => {
    const { body } = await send(app, 'GET /me', { cookie }).expect(200);
    return (body as { isEditor: boolean }).isEditor;
  };

  describe('command', () => {
    it('rules 1 and 2: gives and takes the role, at once and without a new sign-in', async () => {
      const cookie = await register('role');
      const { shelfName, email } = form('role');
      expect(await isEditor(cookie)).toBe(false);

      expect(await run('add', email)).toContain(shelfName);
      expect(await isEditor(cookie)).toBe(true);
      await send(app, 'GET /admin/publishers', { cookie }).expect(200);

      expect(await run('remove', email)).toContain(shelfName);
      expect(await isEditor(cookie)).toBe(false);
      await send(app, 'GET /admin/publishers', { cookie }).expect(403);
    });

    it('rule 1: finds the email as sign-in does, and may be repeated', async () => {
      const cookie = await register('again');
      const typed = ` ${form('again').email.toUpperCase()} `;

      await run('add', typed);
      await run('add', typed);
      expect(await isEditor(cookie)).toBe(true);

      await run('remove', typed);
      await run('remove', typed);
      expect(await isEditor(cookie)).toBe(false);
    });

    it('rule 1: changes nobody when there is no such account', async () => {
      const cookie = await register('other');

      await expect(run('add', form('nobody').email)).rejects.toThrow(
        'no account',
      );

      expect(await isEditor(cookie)).toBe(false);
    });

    it.each([[[]], [['add']], [['add', ' ']], [['make', form('x').email]]])(
      'rule 1: explains itself when called with %j',
      async (args) => {
        await expect(run(...args)).rejects.toThrow('Usage');
      },
    );
  });

  it('spec, Server: sign-up and sign-in do not return the role', async () => {
    const body = form('answer');
    const account = { shelfName: body.shelfName, slug: body.shelfName };
    const signedUp = await send(app, 'POST /auth/sign-up', { body });
    await run('add', body.email);
    const signedIn = await send(app, 'POST /auth/sign-in', { body });

    expect(signedUp.body).toEqual(account);
    expect(signedIn.body).toEqual(account);
  });

  describe('routes under /admin', () => {
    const adminRoutes = allRoutes()
      .filter((route) => route.includes(' /admin'))
      // No record has this id, and an empty form is wrong everywhere.
      .map((route) => route.replace(/\{\w+\}/g, '2147483647'));

    it('are in openapi.json', () => {
      expect(adminRoutes).toContain('GET /admin/publishers');
    });

    it.each(adminRoutes)(
      'rule 3: %s refuses everyone who is not an editor',
      async (route) => {
        const key = `rule-3-${adminRoutes.indexOf(route)}`;
        const cookie = await register(key);

        await send(app, route, { body: {} }).expect(401);
        await send(app, route, { body: {}, cookie }).expect(403);
      },
    );

    it.each(adminRoutes.filter((route) => !route.startsWith('GET ')))(
      'rule 3: %s checks the site and the JSON before the visitor',
      async (route) => {
        const headers = { Origin: 'https://primer.rs' };
        await send(app, route, { body: {}, headers }).expect(403);
        await send(app, route, { body: '{', headers: JSON_TYPE }).expect(400);
      },
    );
  });
});
