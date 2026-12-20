import { expect, type Page, test } from '@playwright/test';
import {
  BROKEN,
  COMIC,
  createAccount,
  expectGuest,
  expectNoSidewaysScroll,
  expectSignedIn,
  header,
  INVITATION,
  newAccount,
} from './account';

const signOut = (page: Page) =>
  header(page).getByRole('button', { name: 'Odjavi se' }).click();

test('rule 12: signing out stays on the page, now as a visitor', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  await page.goto(COMIC);
  await expectSignedIn(page, shelfName);
  await signOut(page);

  await expectGuest(page);
  await expect(page).toHaveURL(COMIC);
  await expect(page.getByText(INVITATION)).toBeVisible();
  await expect(page.getByText(shelfName)).toHaveCount(0);
});

test('rule 12: signs out only on this device', async ({ page, request }) => {
  const { email, password, shelfName } = await createAccount(request);
  await page.request.post('/api/auth/sign-in', { data: { email, password } });
  await page.goto('/');
  await expectSignedIn(page, shelfName);
  await signOut(page);
  await expectGuest(page);

  const onOtherDevice = await request.get('/');
  expect(await onOtherDevice.text()).toContain(shelfName);
});

test('rules 12 and 17: the old cookie no longer works', async ({
  page,
  context,
}) => {
  await createAccount(page.request);
  const cookies = await context.cookies();
  await page.goto('/');
  await signOut(page);
  await expectGuest(page);
  expect(await context.cookies()).toEqual([]);

  await context.addCookies(cookies);
  await page.goto(COMIC);
  await expectGuest(page);
  await expect(page.getByText(INVITATION)).toBeVisible();
});

test('rule 12: signing out works when the session is already over', async ({
  page,
  context,
}) => {
  const { shelfName } = await createAccount(page.request);
  const cookies = await context.cookies();
  await page.goto('/');
  await page.request.post('/api/auth/sign-out');
  await context.addCookies(cookies);
  await expectSignedIn(page, shelfName);
  await signOut(page);

  await expectGuest(page);
});

test('rules 16 and 18: the header and the page agree after the session ends', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  await page.goto('/serijal/kapetan-bura');
  await expectSignedIn(page, shelfName);
  await page.request.post('/api/auth/sign-out');
  await page.locator(`main a[href="${COMIC}"]`).first().click();

  await expect(page.getByText(INVITATION)).toBeVisible();
  await expectGuest(page);
});

test('rule 16: a page that does not exist has the header too', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  for (const path of [
    '/nema-je',
    '/nema/je',
    '/strip/nema-ga',
    '/strip/100%',
  ]) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page).toHaveTitle('Nema te stranice | Stripoteka');
    await expectSignedIn(page, shelfName);
  }
});

test('rules 12 and 20: a failed sign-out says so and can be repeated', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  await page.route(
    '**/api/auth/sign-out',
    (route) => route.fulfill({ status: 500, json: {} }),
    { times: 1 },
  );
  await page.goto('/');
  await signOut(page);
  await expect(header(page).getByText(BROKEN)).toBeVisible();
  await expectSignedIn(page, shelfName);

  await signOut(page);
  await expectGuest(page);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('rule 16: the HTML already knows who is looking', async ({ page }) => {
    await page.goto(COMIC);
    await expectGuest(page);

    const { shelfName } = await createAccount(page.request);
    await page.goto(COMIC);
    await expectSignedIn(page, shelfName);
  });
});

for (const width of [1280, 390]) {
  test.describe(`${width} px wide`, () => {
    test.use({ viewport: { width, height: 844 } });

    test('rules 16 and 21: a long name is cut with three dots', async ({
      page,
    }) => {
      const account = newAccount();
      const shelfName = account.shelfName.slice(-8).padStart(30, 'W');
      await createAccount(page.request, { ...account, shelfName });
      await page.route('**/api/auth/sign-out', (route) => route.abort());
      await page.goto(COMIC);

      const name = header(page).getByText(shelfName);
      await expect(name).toHaveCSS('text-overflow', 'ellipsis');
      const isCut = await name.evaluate((e) => e.scrollWidth > e.clientWidth);
      expect(isCut).toBe(true);
      await expectNoSidewaysScroll(page);

      await signOut(page);
      await expect(header(page).getByText(BROKEN)).toBeVisible();
      await expectNoSidewaysScroll(page);
    });
  });
}
