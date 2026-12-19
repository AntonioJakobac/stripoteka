import { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  errors,
  newAddress,
  send,
  startApp,
} from './account-app.js';

const PREFIX = 'e2e-limits-';
const MINUTE = 60 * 1000;
const tooMany = errors({ code: 'TOO_MANY_ATTEMPTS' });

describe('Attempt limits (e2e)', () => {
  let app: NestExpressApplication;

  const removeTestRows = () =>
    app.get(PrismaService).user.deleteMany({
      where: { email: { startsWith: PREFIX } },
    });

  beforeAll(async () => {
    app = await startApp();
    await removeTestRows();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const form = (key: string | number) => accountForm(PREFIX, String(key));
  const signIn = (address: string, body: object, to = app) =>
    send(to, 'POST /auth/sign-in', { address, body });
  const signUp = (address: string, body: object, to = app) =>
    send(to, 'POST /auth/sign-up', { address, body });

  /** Moves the clock of the API without waiting. */
  const pass = (time: number) => vi.setSystemTime(Date.now() + time);

  it('rule 10: allows 5 sign-ins for one email in 15 minutes, right ones included', async () => {
    const address = newAddress();
    const { email, password } = form('email');
    await signUp(address, form('email')).expect(201);

    await signIn(address, { email, password }).expect(200);
    const sameEmail = ` ${email.toUpperCase()} `;
    await signIn(address, { email: sameEmail, password }).expect(200);
    for (let attempt = 3; attempt <= 5; attempt += 1) {
      await signIn(address, { email, password: 'wrong' }).expect(401);
    }

    const { body } = await signIn(address, { email, password }).expect(429);
    expect(body).toEqual(tooMany);
    await signIn(address, form('other')).expect(401);
    await signIn(newAddress(), { email, password }).expect(200);

    pass(14 * MINUTE);
    await signIn(address, { email, password }).expect(429);
    pass(MINUTE);
    await signIn(address, { email, password }).expect(200);
  });

  it('rule 10: allows 30 sign-ins from one address in 15 minutes', async () => {
    const address = newAddress();
    for (let attempt = 1; attempt <= 30; attempt += 1) {
      await signIn(address, form(attempt)).expect(401);
    }

    const { body } = await signIn(address, form('last')).expect(429);
    expect(body).toEqual(tooMany);

    pass(15 * MINUTE);
    await signIn(address, form('last')).expect(401);
  });

  it('rule 10: allows 30 sign-ups from one address in an hour, refused ones included', async () => {
    const address = newAddress();
    for (let attempt = 1; attempt <= 30; attempt += 1) {
      await signUp(address, {}).expect(400);
    }

    const { body } = await signUp(address, form('last')).expect(429);
    expect(body).toEqual(tooMany);

    pass(59 * MINUTE);
    await signUp(address, form('last')).expect(429);
    pass(MINUTE);
    await signUp(address, form('last')).expect(201);
  });

  it('rule 10: settings change the limits, and the catalog has none', async () => {
    const strict = await startApp({
      SIGN_INS_PER_EMAIL: '1',
      SIGN_INS_PER_ADDRESS: '2',
      SIGN_UPS_PER_ADDRESS: '1',
    });
    onTestFinished(() => strict.close());
    const address = newAddress();
    await signIn(address, form(1), strict).expect(401);
    await signIn(address, form(1), strict).expect(429);
    await signIn(address, form(2), strict).expect(429);
    await signUp(address, {}, strict).expect(400);
    await signUp(address, {}, strict).expect(429);

    await send(strict, 'GET /series', { address }).expect(200);
    await send(strict, 'POST /auth/sign-out', { address }).expect(204);
  });

  it('rule 10: ignores the visitor address when the request is not from our site', async () => {
    const strict = await startApp({
      SITE_ADDRESS: '10.0.0.1',
      SIGN_INS_PER_ADDRESS: '1',
    });
    onTestFinished(() => strict.close());

    await signIn(newAddress(), form(1), strict).expect(401);
    await signIn(newAddress(), form(2), strict).expect(429);
  });
});
