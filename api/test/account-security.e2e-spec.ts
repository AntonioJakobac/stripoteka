import { ConsoleLogger } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { accountForm, cookieOf, send, startApp } from './account-app.js';

const PREFIX = 'e2e-security-';
const SITE = 'https://stripoteka.example';

const { paths } = JSON.parse(
  readFileSync(join(import.meta.dirname, '../openapi.json'), 'utf8'),
) as { paths: Record<string, object> };
/** Every route of the API, like "GET /series/{slug}". */
const routes = Object.entries(paths).flatMap(([path, methods]) =>
  Object.keys(methods).map((method) => `${method.toUpperCase()} ${path}`),
);

describe('Account security (e2e)', () => {
  let app: NestExpressApplication;
  /** The same API, but its database refuses every change. */
  let brokenApp: NestExpressApplication;
  let prisma: PrismaService;
  /** Everything the API has printed during one test. */
  let output: string;

  const removeTestRows = () =>
    prisma.user.deleteMany({ where: { email: { startsWith: PREFIX } } });

  function captureOutput() {
    output = '';
    const capture = (...parts: unknown[]) => {
      output += parts.map(String).join(' ');
      return true;
    };
    vi.spyOn(process.stdout, 'write').mockImplementation(capture);
    vi.spyOn(process.stderr, 'write').mockImplementation(capture);
    for (const method of ['log', 'warn', 'error'] as const) {
      vi.spyOn(console, method).mockImplementation(capture);
    }
  }

  beforeAll(async () => {
    captureOutput();
    app = await startApp({ SITE_ORIGIN: SITE }, new ConsoleLogger());
    const readOnly = new URL(process.env.DATABASE_URL ?? '');
    readOnly.searchParams.set('options', '-c default_transaction_read_only=on');
    brokenApp = await startApp(
      { DATABASE_URL: readOnly.href },
      new ConsoleLogger(),
    );
    prisma = app.get(PrismaService);
    await removeTestRows();
  });

  beforeEach(captureOutput);

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
    await brokenApp.close();
  });

  const form = (key: string) => accountForm(PREFIX, key);
  const register = (key: string) =>
    send(app, 'POST /auth/sign-up', { body: form(key) }).expect(201);
  const me = (cookie: string) => send(app, 'GET /me', { cookie });

  describe('secrets', () => {
    const { password } = form('');

    /** Looks for the password, its hash and anything as long as a session key. */
    function expectNoSecrets(text: string) {
      expect(text).not.toContain(password);
      expect(text).not.toContain('$scrypt$');
      expect(text).not.toMatch(/(?<![\w-])[\w-]{43}(?![\w-])/);
    }

    it('rules 11 and 22: the session key is only in a protected cookie', async () => {
      const response = await register('cookie');

      const cookies = response.get('Set-Cookie') ?? [];
      expect(cookies).toHaveLength(1);
      const [pair, ...attributes] = cookies[0].split('; ');
      expect(pair).toMatch(/^__Host-sid=[\w-]{43}$/);
      expect(attributes.toSorted()).toEqual([
        'HttpOnly',
        `Max-Age=${90 * 24 * 60 * 60}`,
        'Path=/',
        'SameSite=Lax',
        'Secure',
      ]);
      expectNoSecrets(response.text + output);
    });

    it('rule 22: the database does not know the password or the session key', async () => {
      const cookie = cookieOf(await register('stored'));

      const user = await prisma.user.findUnique({
        where: { email: form('stored').email },
        include: { sessions: true },
      });

      expect(user?.sessions).toHaveLength(1);
      const stored = JSON.stringify(user);
      expect(stored).not.toContain(password);
      expect(stored).not.toContain(cookie.split('=')[1]);
    });

    it('rule 22: a refused sign-up or sign-in leaks nothing', async () => {
      await register('refused');
      const post = (action: string, body: object) =>
        send(app, `POST /auth/${action}`, { body });

      const taken = await post('sign-up', form('refused')).expect(409);
      const wrong = await post('sign-in', form('nobody')).expect(401);

      expectNoSecrets(taken.text + wrong.text + output);
    });

    it.each([`{"password":"${password}`, password])(
      'rule 22: a body that is not JSON does not come back: %s',
      async (body) => {
        const response = await send(app, 'POST /auth/sign-in', {
          body,
          headers: { 'Content-Type': 'application/json' },
        }).expect(400);

        // Node quotes only the first characters of a longer text.
        expect(response.text + output).not.toContain(password.slice(0, 5));
      },
    );

    it.each(['sign-up', 'sign-in'])(
      'rule 22: %s leaks nothing when the database fails',
      async (action) => {
        const body = form(`broken-${action}`);
        if (action === 'sign-in') {
          await register('broken-sign-in');
        }

        const response = await send(brokenApp, `POST /auth/${action}`, {
          body,
        }).expect(500);

        expect(output).toContain('read-only transaction');
        expect(cookieOf(response)).toBe('');
        expectNoSecrets(response.text + output);
      },
    );

    it('rules 12 and 22: when sign-out fails, the user stays signed in and nothing leaks', async () => {
      const cookie = cookieOf(await register('broken-sign-out'));

      const response = await send(brokenApp, 'POST /auth/sign-out', {
        cookie,
      }).expect(500);

      expect(output).toContain('read-only transaction');
      expect(response.get('Set-Cookie')).toBeUndefined();
      expectNoSecrets(response.text + output);
      await me(cookie).expect(200);
    });
  });

  describe('requests from other sites', () => {
    it.each<[string, Record<string, string>]>([
      ['another site', { Origin: 'https://primer.rs' }],
      ['a hidden origin', { Origin: 'null' }],
      ['a subdomain', { Origin: 'https://lazna.stripoteka.example' }],
      ['a browser without Origin', { 'Sec-Fetch-Site': 'cross-site' }],
    ])('rule 23: every write refuses %s', async (from, headers) => {
      const cookie = cookieOf(await register(`from-${from.length}`));
      const body = form('from-new');
      const writes = routes.filter((route) => !route.startsWith('GET '));

      const statuses: Record<string, number> = {};
      for (const route of writes) {
        const response = await send(app, route, { body, cookie, headers });
        statuses[route] = response.status;
        expect(response.get('Set-Cookie')).toBeUndefined();
      }

      expect(statuses).toMatchObject({
        'POST /auth/sign-up': 403,
        'POST /auth/sign-in': 403,
        'POST /auth/sign-out': 403,
      });
      expect(new Set(Object.values(statuses))).toEqual(new Set([403]));
      await me(cookie).expect(200);
      const { email } = body;
      expect(await prisma.user.findUnique({ where: { email } })).toBeNull();
    });

    it('rule 23: our own site can sign up, sign in and sign out', async () => {
      const headers = { Origin: SITE };
      const body = form('site');

      await send(app, 'POST /auth/sign-up', { body, headers }).expect(201);
      const cookie = cookieOf(
        await send(app, 'POST /auth/sign-in', { body, headers }).expect(200),
      );
      await send(app, 'POST /auth/sign-out', { cookie, headers }).expect(204);

      await me(cookie).expect(401);
    });
  });

  describe('visitors without an account', () => {
    it('rule 24: can open only the public routes', async () => {
      const open: string[] = [];
      for (const route of routes) {
        const realRoute = route.replace(/\{\w+\}/g, `${PREFIX}missing`);
        const { status } = await send(app, realRoute);
        if (status !== 401) {
          open.push(route);
        }
      }

      expect(routes).toContain('GET /me');
      expect(open.toSorted()).toEqual([
        'GET /editions/{slug}',
        'GET /publishers/{slug}',
        'GET /series',
        'GET /series/{slug}',
        'POST /auth/sign-in',
        'POST /auth/sign-out',
        'POST /auth/sign-up',
      ]);
    });

    it.each(['__Host-sid=abc', `__Host-sid=${'a'.repeat(43)}`])(
      'rule 24: a made-up cookie is not a sign-in: %s',
      async (cookie) => {
        await me(cookie).expect(401);
      },
    );
  });
});
