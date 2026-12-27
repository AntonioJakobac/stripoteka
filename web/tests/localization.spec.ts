import { expect, type Page, test } from '@playwright/test';
import { createAccount, createEditor } from './account';
import { main, rowNames } from './admin';
import { NAMESPACES } from './messages';

const KEY = new RegExp(`\\b(${NAMESPACES.join('|')})\\.\\w`);

/** Everything that a reader sees or hears, and the title. */
async function expectNoKeys(page: Page) {
  const texts = await page.evaluate(() => [
    document.title,
    document.querySelector('meta[name="description"]')?.getAttribute('content'),
    document.body.innerText,
    ...['aria-label', 'placeholder', 'alt', 'title'].flatMap((name) =>
      [...document.querySelectorAll(`[${name}]`)].map((element) =>
        element.getAttribute(name),
      ),
    ),
  ]);
  expect(texts.filter((text) => text && KEY.test(text))).toEqual([]);
}

test.describe('with a browser in English', () => {
  test.use({ locale: 'en-US' });

  test('rule 15: the site stays in Serbian', async ({ page, context }) => {
    await context.addCookies([
      { name: 'NEXT_LOCALE', value: 'en', url: 'http://localhost:3101' },
    ]);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'sr-Latn');
    await expect(
      page.getByRole('heading', { name: 'Serijali', level: 1 }),
    ).toBeVisible();
    await expect(page.getByText(/^\d+ (broj|broja|brojeva)$/)).not.toHaveCount(
      0,
    );
  });
});

test('rule 16: no page shows a key instead of a text', async ({ page }) => {
  const paths = [
    '/',
    '/pretraga',
    '/pretraga?q=zzzzzz',
    '/prijava',
    '/prijava?tab=registracija',
    '/nema-ovoga',
  ];
  for (const path of paths) {
    await page.goto(path);
    await expectNoKeys(page);
  }

  const { shelfName } = await createAccount(page.request);
  await page.goto('/');
  await expect(page.getByText(shelfName)).toBeVisible();
  await page.getByRole('link', { name: 'Moje police' }).click();
  await expect(
    page.getByRole('heading', { name: 'Moje police' }),
  ).toBeVisible();
  await expectNoKeys(page);
});

test('rule 16: no admin page shows a key instead of a text', async ({
  page,
}) => {
  await createEditor(page.request);
  const lists = {
    '/admin': '/admin/stripovi/novi',
    '/admin/serijali': '/admin/serijali/novi',
    '/admin/izdavaci': '/admin/izdavaci/novi',
    '/admin/autori': '/admin/autori/novi',
  };
  for (const [list, newOne] of Object.entries(lists)) {
    await page.goto(newOne);
    await expect(page).toHaveTitle(/^Nov. .+, urednički panel \| Stripoteka$/);
    await expectNoKeys(page);

    await page.goto(list);
    await expectNoKeys(page);
    await rowNames(page).first().getByRole('link').click();
    await expect(page).toHaveTitle(
      /^Izmena .+, urednički panel \| Stripoteka$/,
    );
    await expectNoKeys(page);
  }

  await page.goto('/admin/uvoz');
  await page.getByText('Kako izgleda fajl').click();
  await expectNoKeys(page);
});

const HARD_SEARCH = `zz{search} <b>'q'</b> {`;

test('rule 6: an editor sees the search as it was typed', async ({ page }) => {
  await createEditor(page.request);
  await page.goto(`/admin?q=${encodeURIComponent(HARD_SEARCH)}`);
  await expect(
    main(page).getByRole('heading', {
      name: `Nema stripa za „${HARD_SEARCH}“.`,
    }),
  ).toBeVisible();
  await expect(main(page)).toContainText(`0 stripova za „${HARD_SEARCH}“`);
});

test('rule 6: what is searched is shown as it was typed', async ({ page }) => {
  const search = HARD_SEARCH;
  await page.goto(`/pretraga?q=${encodeURIComponent(search)}`);
  await expect(
    page.getByRole('heading', { name: `za „${search}“` }),
  ).toBeVisible();
  await expect(page).toHaveTitle(`Pretraga: ${search} | Stripoteka`);
});
