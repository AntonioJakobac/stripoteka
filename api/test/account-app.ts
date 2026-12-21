import { LoggerService } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request, { type Response } from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

// An empty value means the default, so a developer's own .env does not change the tests.
// Covers have a folder of their own, so the tests never touch the real ones.
const DEFAULTS = {
  SITE_ORIGIN: '',
  SITE_ADDRESS: '',
  SIGN_INS_PER_EMAIL: '',
  SIGN_INS_PER_ADDRESS: '',
  SIGN_UPS_PER_ADDRESS: '',
  COVERS_DIR: join(tmpdir(), 'stripoteka-covers'),
};

/** Starts the API as main.ts does, with cheap password hashing. */
export async function startApp(
  settings: Record<string, string> = {},
  logger?: LoggerService,
) {
  for (const [name, value] of Object.entries({ ...DEFAULTS, ...settings })) {
    vi.stubEnv(name, value);
  }
  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PasswordHasher)
    .useValue(new PasswordHasher({ logN: 10 }));
  if (logger) {
    builder.setLogger(logger);
  }
  const module = await builder.compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  vi.unstubAllEnvs();
  await app.listen(0, '127.0.0.1');
  return app;
}

let lastAddress = 0;

/** A visitor nobody has seen yet, so tests do not use up each other's attempts. */
export function newAddress() {
  lastAddress += 1;
  return `10.1.${lastAddress >> 8}.${lastAddress & 255}`;
}

type Options = {
  body?: string | object;
  cookie?: string;
  address?: string;
  headers?: Record<string, string>;
};

/** Sends a request to a route like "GET /me". */
export function send(
  app: NestExpressApplication,
  route: string,
  { body, cookie, address = newAddress(), headers = {} }: Options = {},
) {
  const [method, path] = route.split(' ');
  const agent = request(app.getHttpServer() as App);
  const call =
    agent[method.toLowerCase() as 'get' | 'post' | 'put' | 'delete'](path);
  return call
    .set({
      'X-Forwarded-For': address,
      ...(cookie && { Cookie: cookie }),
      ...headers,
    })
    .send(body);
}

/** Every account a test adds has an email with the prefix of its file. */
export const accountForm = (prefix: string, key: string) => ({
  shelfName: prefix + key,
  email: `${prefix}${key}@primer.rs`,
  password: 'tajna-lozinka-1',
});

/** Every route in openapi.json, like "GET /series/{slug}". */
export function allRoutes() {
  const { paths } = JSON.parse(
    readFileSync(join(import.meta.dirname, '../openapi.json'), 'utf8'),
  ) as { paths: Record<string, object> };
  return Object.entries(paths).flatMap(([path, methods]) =>
    Object.keys(methods).map((method) => `${method.toUpperCase()} ${path}`),
  );
}

/** What the browser would send back: "name=value", without the attributes. */
export const cookieOf = (response: Response) =>
  response.get('Set-Cookie')?.[0].split(';')[0] ?? '';

export const errors = (...list: { field?: string; code: string }[]) => ({
  errors: list,
});
