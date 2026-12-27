import { expect, test } from '@playwright/test';
import {
  COMIC,
  createAccount,
  expectError,
  expectGuest,
  expectSignedIn,
  fillSignIn,
  fillSignUp,
  form,
  header,
  INVITATION,
  newAccount,
} from './account';

const WRONG = 'Email ili lozinka nisu tačni.';

test('rule 1: signing up also signs in', async ({ page }) => {
  const account = newAccount();
  await page.goto('/prijava?tab=registracija');
  await fillSignUp(page, account);
  await form(page).signUp.click();

  await expect(page).toHaveURL('/');
  await expectSignedIn(page, account.shelfName);
});

test('rule 9: a wrong email and a wrong password get the same answer', async ({
  page,
  request,
}) => {
  const { email, password } = await createAccount(request);

  for (const attempt of [
    { email, password: 'pogresna-lozinka' },
    { email: newAccount().email, password },
  ]) {
    await page.goto('/prijava');
    await fillSignIn(page, attempt);
    await form(page).signIn.click();

    await expect(page.getByText(WRONG)).toBeVisible();
    await expect(form(page).email).toHaveValue(attempt.email);
    await expect(form(page).password).toHaveValue(attempt.password);
  }
});

test('rules 9 and 21: the sign-in form sends whatever is not empty', async ({
  page,
}) => {
  await page.goto('/prijava');
  // The browser itself would refuse to send a name instead of an email.
  await fillSignIn(page, { email: newAccount().shelfName, password: 'x' });
  await form(page).signIn.click();

  await expect(page.getByText(WRONG)).toBeVisible();
});

test('rule 10: the sixth sign-in with the same email has to wait', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  for (let attempt = 1; attempt <= 5; attempt++) {
    const response = await request.post('/api/auth/sign-in', {
      data: { email: account.email, password: 'pogresna-lozinka' },
    });
    expect(response.status()).toBe(401);
  }

  await page.goto('/prijava');
  await fillSignIn(page, account);
  await form(page).signIn.click();

  await expect(
    page.getByText('Previše pokušaja. Probaj ponovo za 15 minuta.'),
  ).toBeVisible();
});

test('rule 10: too many sign-ups have to wait for an hour', async ({
  page,
}) => {
  await page.route('**/api/auth/sign-up', (route) =>
    route.fulfill({
      status: 429,
      json: { errors: [{ code: 'TOO_MANY_ATTEMPTS' }] },
    }),
  );
  await page.goto('/prijava?tab=registracija');
  await fillSignUp(page, newAccount());
  await form(page).signUp.click();

  await expect(
    page.getByText('Previše pokušaja. Probaj ponovo za sat vremena.'),
  ).toBeVisible();
});

for (const [query, title] of [
  ['', 'Prijava'],
  ['?tab=prijava', 'Prijava'],
  ['?tab=registracija', 'Registracija'],
  ['?tab=', 'Prijava'],
  ['?tab=Registracija', 'Prijava'],
  ['?tab=nesto', 'Prijava'],
  ['?tab=registracija&tab=registracija', 'Prijava'],
]) {
  test(`rules 13 and 21: /prijava${query} opens "${title}"`, async ({
    page,
  }) => {
    await page.goto(`/prijava${query}`);

    await expect(page).toHaveTitle(`${title} | Stripoteka`);
    await expect(form(page).shelfName).toHaveCount(
      title === 'Registracija' ? 1 : 0,
    );
  });
}

test('rule 14: returns to the page the visitor came from', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await page.goto('/serijal/kapetan-bura');
  await page.getByRole('main').getByRole('listitem').nth(2).click();
  await expect(page).toHaveURL(COMIC);
  await header(page).getByRole('link', { name: 'Prijavi se' }).click();
  await fillSignIn(page, account);
  await form(page).signIn.click();

  await expect(page).toHaveURL(COMIC);
  await expectSignedIn(page, account.shelfName);
});

test('rule 14: an older browser remembers the page too', async ({ page }) => {
  // Safari before 17 does not have it.
  await page.addInitScript(() => {
    Reflect.deleteProperty(URLSearchParams.prototype, 'size');
  });
  await page.goto('/serijal/kapetan-bura');
  await page.locator(`main a[href="${COMIC}"]`).first().click();
  await expect(page).toHaveURL(COMIC);
  await header(page).getByRole('link', { name: 'Prijavi se' }).click();

  await expect(page).toHaveURL(`/prijava?nazad=${encodeURIComponent(COMIC)}`);
});

test('rule 14: changing the tab does not forget the page', async ({ page }) => {
  const tab = (name: string) =>
    page
      .getByRole('navigation', { name: 'Prijava ili registracija' })
      .getByRole('link', { name });
  const account = newAccount();

  await page.goto(`/prijava?nazad=${COMIC}`);
  await tab('Registracija').click();
  await expect(form(page).signUp).toBeVisible();
  await tab('Prijava').click();
  await expect(form(page).signIn).toBeVisible();
  await page.getByRole('link', { name: 'Registruj se' }).click();
  await fillSignUp(page, account);
  await form(page).signUp.click();

  await expect(page).toHaveURL(COMIC);
  await expectSignedIn(page, account.shelfName);
});

test('rules 7 and 14: a taken email offers signing in, with the same return', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await page.goto(`/prijava?tab=registracija&nazad=${COMIC}`);
  await fillSignUp(page, { ...newAccount(), email: account.email });
  await form(page).signUp.click();
  const message = 'Već postoji nalog sa ovim emailom.';
  await expectError(form(page).email, message);
  await page.getByText(message).getByRole('link').click();
  await expect(page).toHaveTitle('Prijava | Stripoteka');
  await fillSignIn(page, account);
  await form(page).signIn.click();

  await expect(page).toHaveURL(COMIC);
});

const GOOD_RETURNS = [COMIC, `${COMIC}?strana=2#utisci`, '/nema-je'];

const BAD_RETURNS = [
  '',
  'primer.rs',
  'https://primer.rs',
  'javascript:alert(1)',
  '//primer.rs',
  '/\\primer.rs',
  '/\t/primer.rs',
  '/%2Fprimer.rs',
  '/%5Cprimer.rs',
  '/.//primer.rs',
  '/strip/..//primer.rs',
  '/strip/../\\primer.rs',
  '/strip/%2e%2e//primer.rs',
  '/prijava',
  '/prijava/',
  '/prijava?tab=registracija',
  '/strip/../prijava',
  '/%70rijava',
  '/api',
  '/api/me',
  '/strip/../api/me',
  '/%61pi/me',
];

const query = (back: string) => `nazad=${encodeURIComponent(back)}`;

const RETURNS = [
  ...GOOD_RETURNS.map((back) => [query(back), back]),
  ...BAD_RETURNS.map((back) => [query(back), '/']),
  [`${query(COMIC)}&${query(COMIC)}`, '/'],
  [`${query(COMIC)}&${query('//primer.rs')}`, '/'],
];

test.describe('return address', () => {
  test.beforeEach(({ context }) =>
    context.route(/^https?:\/\/primer\.rs/, (route) => route.abort()),
  );

  for (const [search, target] of RETURNS) {
    test(`rule 14: signing in with ${search} opens ${target}`, async ({
      page,
    }) => {
      await page.route('**/api/auth/sign-in', (route) =>
        route.fulfill({ json: { shelfName: 'Jelena', slug: 'jelena' } }),
      );
      await page.goto(`/prijava?${search}`);
      await fillSignIn(page, newAccount());
      await form(page).signIn.click();

      await expect(page).toHaveURL(target);
    });
  }

  test('rule 15: someone signed in goes on by the same rule', async ({
    page,
  }) => {
    test.slow();
    await createAccount(page.request);

    for (const [search, target] of [['', '/'], ...RETURNS]) {
      await page.goto(`/prijava?${search}`);
      await expect.soft(page, search).toHaveURL(target);
    }
  });
});

test.describe('invitation', () => {
  test('rule 18: leads a visitor to both forms and back', async ({ page }) => {
    const link = (name: string) =>
      // The first one, because there is another invitation under the reviews.
      page.getByRole('main').getByRole('link', { name }).first();

    await page.goto(COMIC);
    await expect(page.getByText(INVITATION)).toBeVisible();
    await link('Prijavi se').click();
    await expect(page).toHaveTitle('Prijava | Stripoteka');

    await page.goBack();
    await link('Napravi nalog').click();
    await expect(page).toHaveTitle('Registracija | Stripoteka');
    await fillSignUp(page, newAccount());
    await form(page).signUp.click();
    await expect(page).toHaveURL(COMIC);
  });

  test('rule 18: is not there for someone signed in', async ({ page }) => {
    const { shelfName } = await createAccount(page.request);
    await page.goto(COMIC);

    await expectSignedIn(page, shelfName);
    await expect(page.getByText(INVITATION)).toHaveCount(0);
  });

  test('rule 18: is not on other pages', async ({ page }) => {
    await page.goto('/serijal/kapetan-bura');

    await expectGuest(page);
    await expect(page.getByText(INVITATION)).toHaveCount(0);
  });
});
