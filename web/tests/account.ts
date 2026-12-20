import { randomUUID } from 'node:crypto';
import {
  type APIRequestContext,
  expect,
  type Locator,
  type Page,
} from '@playwright/test';
import { runSql, TEST_EMAIL_PREFIX } from './database';

export const COMIC = '/strip/kapetan-bura-12';
export const BROKEN = 'Nešto je puklo, probaj ponovo';
export const INVITATION =
  'Prijavi se da vodiš svoju policu i ocenjuješ stripove';

export function newAccount() {
  const id = randomUUID().slice(0, 8);
  return {
    shelfName: `Čitalac ${id}`,
    email: `${TEST_EMAIL_PREFIX}${id}@primer.rs`,
    password: 'papirni-brod-42',
  };
}

export type NewAccount = ReturnType<typeof newAccount>;

/** With `page.request` the browser is signed in too, because they share cookies. */
export async function createAccount(
  request: APIRequestContext,
  account = newAccount(),
) {
  const response = await request.post('/api/auth/sign-up', { data: account });
  expect(response.status()).toBe(201);
  return account;
}

/** Like `npm run editor -- add <email>` in api/, without another build. */
export async function createEditor(request: APIRequestContext) {
  const account = await createAccount(request);
  runSql(
    `UPDATE "User" SET "isEditor" = true WHERE "email" = '${account.email}';`,
  );
  return account;
}

export const header = (page: Page) => page.getByRole('banner');

export const form = (page: Page) => ({
  shelfName: page.getByLabel('Ime na polici'),
  email: page.getByLabel('Email'),
  password: page.getByLabel('Lozinka', { exact: true }),
  signIn: page.getByRole('button', { name: 'Prijavi se' }),
  signUp: page.getByRole('button', { name: 'Napravi nalog' }),
});

export async function fillSignIn(
  page: Page,
  { email, password }: Pick<NewAccount, 'email' | 'password'>,
) {
  await form(page).email.fill(email);
  await form(page).password.fill(password);
}

export async function fillSignUp(page: Page, account: NewAccount) {
  await form(page).shelfName.fill(account.shelfName);
  await fillSignIn(page, account);
}

export async function expectError(field: Locator, text: string) {
  await expect(field.page().getByText(text)).toBeVisible();
  await expect(field).toHaveAccessibleDescription(new RegExp(`^${text}`));
}

export const expectNoError = (field: Locator) =>
  expect(field).toHaveAttribute('aria-invalid', 'false');

export async function expectSignedIn(page: Page, shelfName: string) {
  await expect(header(page).getByText(shelfName)).toBeVisible();
  await expect(
    header(page).getByRole('button', { name: 'Odjavi se' }),
  ).toBeVisible();
  await expect(header(page).getByText('Prijavi se')).toHaveCount(0);
}

export async function expectGuest(page: Page) {
  await expect(
    header(page).getByRole('link', { name: 'Prijavi se' }),
  ).toBeVisible();
  await expect(header(page).getByText('Odjavi se')).toHaveCount(0);
}

export async function expectNoSidewaysScroll(page: Page) {
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBe(page.viewportSize()?.width);
}

export async function tabTo(target: Locator) {
  const isFocused = () =>
    target.evaluate((element) => element === document.activeElement);
  for (let presses = 0; presses < 40 && !(await isFocused()); presses++) {
    await target.page().keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

/** Keeps the matching requests waiting until the returned function is called. */
export async function holdRequests(page: Page, url: string) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(url, async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}
