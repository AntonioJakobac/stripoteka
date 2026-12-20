import { PasswordHasher } from '@nestjs/authentication';
import { NestExpressApplication } from '@nestjs/platform-express';
import { SessionsRepository } from '../src/auth/sessions.repository.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  cookieOf,
  errors,
  send,
  startApp,
} from './account-app.js';

const PREFIX = 'e2e-account-';
const DAY = 24 * 60 * 60 * 1000;

const emptySignUp = errors(
  { field: 'shelfName', code: 'SHELF_NAME_LENGTH' },
  { field: 'email', code: 'EMAIL_INVALID' },
  { field: 'password', code: 'PASSWORD_LENGTH' },
);
const emptySignIn = errors(
  { field: 'email', code: 'EMAIL_REQUIRED' },
  { field: 'password', code: 'PASSWORD_REQUIRED' },
);
const nameTaken = { field: 'shelfName', code: 'SHELF_NAME_TAKEN' };
const emailTaken = { field: 'email', code: 'EMAIL_TAKEN' };
const wrongCredentials = errors({ code: 'WRONG_CREDENTIALS' });

describe('Account (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  const removeTestRows = () =>
    prisma.user.deleteMany({ where: { email: { startsWith: PREFIX } } });

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const form = (key: string) => accountForm(PREFIX, key);
  const signUp = (body?: object) => send(app, 'POST /auth/sign-up', { body });
  const signIn = (body?: object, cookie?: string) =>
    send(app, 'POST /auth/sign-in', { body, cookie });
  const signOut = (cookie?: string) =>
    send(app, 'POST /auth/sign-out', { cookie });
  const me = (cookie: string) => send(app, 'GET /me', { cookie });

  /** Adds an account and returns its cookie. */
  const register = async (key: string) =>
    cookieOf(await signUp(form(key)).expect(201));

  describe('sign-up', () => {
    it('rules 1 and 2: tidies the name and signs the user in', async () => {
      const response = await signUp({
        ...form('tidy'),
        shelfName: `  ${PREFIX}Čika   Đorđe `,
      }).expect(201);

      const user = {
        shelfName: `${PREFIX}Čika Đorđe`,
        slug: `${PREFIX}cika-djordje`,
      };
      expect(response.body).toEqual(user);
      const { body } = await me(cookieOf(response)).expect(200);
      expect(body).toEqual({ ...user, isEditor: false });
    });

    it('rule 1: nobody becomes an editor by asking for it', async () => {
      await signUp({ ...form('editor'), isEditor: true }).expect(201);

      const user = await prisma.user.findUnique({
        where: { email: form('editor').email },
      });
      expect(user?.isEditor).toBe(false);
    });

    it('rule 2: refuses a name with other characters', async () => {
      const { body } = await signUp({
        ...form('cyrillic'),
        shelfName: 'Јелена',
      }).expect(400);

      expect(body).toEqual(
        errors({ field: 'shelfName', code: 'SHELF_NAME_CHARACTERS' }),
      );
    });

    it.each([
      ['Ana Marija', 'ana-marija'],
      ['Đorđe', 'Djordje'],
    ])('rule 3: "%s" and "%s" are the same name', async (first, second) => {
      const formFor = (key: string, name: string) => ({
        ...form(key),
        shelfName: PREFIX + name,
      });
      await signUp(formFor(`first-${second}`, first)).expect(201);

      const { body } = await signUp(formFor(`second-${second}`, second)).expect(
        409,
      );

      expect(body).toEqual(errors(nameTaken));
    });

    it.each(['Admin', 'urednik', 'STRIPOTEKA'])(
      'rule 4: nobody can be called %s',
      async (shelfName) => {
        const { body } = await signUp({
          ...form('reserved'),
          shelfName,
        }).expect(409);

        expect(body).toEqual(errors(nameTaken));
      },
    );

    it('rules 5 and 7: reports a taken name and email together, in any letter case', async () => {
      await register('taken');

      const { body } = await signUp({
        ...form('taken'),
        shelfName: `${PREFIX}TAKEN`,
        email: ` ${form('taken').email.toUpperCase()} `,
      }).expect(409);

      expect(body).toEqual(errors(nameTaken, emailTaken));
    });

    it('rule 6: keeps all 128 characters of a password, spaces included', async () => {
      const password = ` ${'a'.repeat(126)} `;
      const { email } = form('password');
      await signUp({ ...form('password'), password }).expect(201);

      await signIn({ email, password: password.slice(1) }).expect(401);
      await signIn({ email, password: password.slice(0, -1) }).expect(401);
      await signIn({ email, password }).expect(200);
    });

    it('rule 6: accepts 128 emoji', async () => {
      const password = '📚'.repeat(128);

      await signUp({ ...form('bytes'), password }).expect(201);
    });

    it('rule 1: a sign-up that fails halfway can be sent again', async () => {
      vi.spyOn(
        app.get(SessionsRepository),
        'createSession',
      ).mockRejectedValueOnce(new Error('The database is gone.'));

      const failed = await signUp(form('halfway')).expect(500);

      expect(cookieOf(failed)).toBe('');
      await signUp(form('halfway')).expect(201);
    });

    /** Both requests pass the first check before either one saves its account. */
    function makeThemRace() {
      const hasher = app.get(PasswordHasher);
      const hash = hasher.hash.bind(hasher);
      let arrived = 0;
      let release: () => void;
      const bothArrived = new Promise<void>((resolve) => (release = resolve));
      vi.spyOn(hasher, 'hash').mockImplementation(async (password) => {
        arrived += 1;
        if (arrived === 2) {
          release();
        }
        await bothArrived;
        return hash(password);
      });
    }

    it.each([
      ['name', { email: form('race-name-2').email }, [nameTaken]],
      ['email', { shelfName: form('race-email-2').shelfName }, [emailTaken]],
      ['name and email', {}, [nameTaken, emailTaken]],
    ])(
      'rule 8: of two at the same moment with the same %s, one gets the account',
      async (what, change, expected) => {
        const first = form(`race-${what.split(' ').length}${what[0]}`);
        makeThemRace();

        const responses = await Promise.all([
          signUp(first),
          signUp({ ...first, ...change }),
        ]);

        const [winner, loser] = responses.toSorted(
          (a, b) => a.status - b.status,
        );
        expect([winner.status, loser.status]).toEqual([201, 409]);
        expect(loser.body).toEqual(errors(...expected));
        expect(cookieOf(loser)).toBe('');
      },
    );
  });

  it.each([
    ['no body', undefined],
    ['an empty form', '{}'],
    ['a list', '[]'],
    ['fields that are not text', '{"shelfName":1,"email":[],"password":{}}'],
  ])('rule 7: %s gets the codes of an empty form', async (_, body) => {
    const headers = { 'Content-Type': 'application/json' };
    const post = (route: string) =>
      send(app, route, { body, headers }).expect(400);

    expect((await post('POST /auth/sign-up')).body).toEqual(emptySignUp);
    expect((await post('POST /auth/sign-in')).body).toEqual(emptySignIn);
  });

  describe('sign-in', () => {
    it('rule 5: finds the account in any letter case and with spaces around', async () => {
      await register('case');
      const { shelfName, email, password } = form('case');

      const response = await signIn({
        email: ` ${email.toUpperCase()} `,
        password,
      }).expect(200);

      expect(response.body).toEqual({ shelfName, slug: shelfName });
      await me(cookieOf(response)).expect(200);
    });

    it('rule 9: a wrong email and a wrong password get the same answer and the same work', async () => {
      await register('wrong');
      const { email, password } = form('wrong');
      const verify = vi.spyOn(app.get(PasswordHasher), 'verify');

      const attempts = [
        { email, password: 'x' },
        { email: form('nobody').email, password },
        { email: 'not an email', password },
        { email: 'nul\0@primer.rs', password },
      ];
      for (const attempt of attempts) {
        verify.mockClear();

        const response = await signIn(attempt).expect(401);

        expect(response.body).toEqual(wrongCredentials);
        expect(cookieOf(response)).toBe('');
        expect(verify).toHaveBeenCalled();
      }
    });

    it('table of routes: a new sign-in replaces the old one in this browser', async () => {
      const old = await register('again');

      const response = await signIn(form('again'), old).expect(200);

      await me(old).expect(401);
      await me(cookieOf(response)).expect(200);
    });
  });

  describe('session', () => {
    const ownedBy = (key: string) => ({ user: { email: form(key).email } });
    const changeSession = (
      key: string,
      data: { lastActiveAt?: Date; expiresAt?: Date },
    ) => prisma.session.updateMany({ where: ownedBy(key), data });
    const findSession = (key: string) =>
      prisma.session.findFirstOrThrow({ where: ownedBy(key) });
    const ago = (time: number) => new Date(Date.now() - time);

    it('rule 11: ends after 30 days without a visit', async () => {
      const cookie = await register('idle');

      await changeSession('idle', { lastActiveAt: ago(30 * DAY - 60_000) });
      await me(cookie).expect(200);
      const { lastActiveAt } = await findSession('idle');
      expect(lastActiveAt.getTime()).toBeGreaterThan(ago(60_000).getTime());

      await changeSession('idle', { lastActiveAt: ago(30 * DAY) });
      await me(cookie).expect(401);
    });

    it('rule 11: ends after 90 days, however often the user visits', async () => {
      const cookie = await register('absolute');
      const { createdAt, expiresAt } = await findSession('absolute');
      expect(expiresAt.getTime() - createdAt.getTime()).toBe(90 * DAY);

      await changeSession('absolute', { expiresAt: ago(0) });

      await me(cookie).expect(401);
    });

    it('rule 12: sign-out ends the session on this device only', async () => {
      const phone = await register('devices');
      const laptop = cookieOf(await signIn(form('devices')).expect(200));

      const response = await signOut(phone).expect(204);

      expect(response.get('Set-Cookie')?.[0]).toContain('=; Max-Age=0;');
      await me(phone).expect(401);
      await me(laptop).expect(200);
    });

    it('rule 12: sign-out works when the session is already over', async () => {
      const cookie = await register('expired');
      await changeSession('expired', { expiresAt: ago(0) });

      const response = await signOut(cookie).expect(204);

      expect(response.get('Set-Cookie')?.[0]).toContain('=; Max-Age=0;');
      await signOut().expect(204);
    });
  });
});
