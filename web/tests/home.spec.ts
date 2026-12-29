import { expect, type Page, test } from '@playwright/test';
import {
  createAccount,
  expectNoSidewaysScroll,
  header,
  tabTo,
} from './account';

// The numbers of the rules are from docs/specs/pocetna.md.

const main = (page: Page) => page.getByRole('main');
const region = (page: Page, name: string) =>
  main(page).getByRole('region', { name });

test('rules 2, 3 and 28: a visitor is invited to sign up and comes back', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Stripoteka');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Svi tvoji stripovi na jednoj polici',
  );
  await expect(main(page)).toContainText(
    'Obeleži šta imaš, šta je pročitano i šta želiš, pa oceni svaki strip.',
  );
  await expect(region(page, 'Najbliže celoj slici')).toHaveCount(0);
  await expect(main(page).getByText('Moje police')).toHaveCount(0);

  await main(page).getByRole('link', { name: 'Napravi svoju policu' }).click();
  await expect(page).toHaveURL('/prijava?tab=registracija');
});

test('rule 8: shows the newest comics that the server chose', async ({
  page,
  request,
}) => {
  const { newest } = (await (await request.get('/api/home')).json()) as {
    newest: { slug: string; title: string; publisherName: string }[];
  };
  expect(newest.length).toBeGreaterThan(0);
  await page.goto('/');

  const part = region(page, 'Napravi mesto na polici');
  await expect(part).toContainText('Najnovija izdanja u katalogu');
  await expect(part.getByRole('listitem')).toContainText(
    newest.map(({ title }) => title),
  );
  const first = part.getByRole('link').first();
  await expect(first).toContainText(newest[0].publisherName);
  await first.click();
  await expect(page).toHaveURL(`/strip/${newest[0].slug}`);
});

test('the menu opens the list of series', async ({ page }) => {
  await page.goto('/strip/kapetan-bura-12');
  await header(page).getByRole('link', { name: 'Serijali' }).click();
  await expect(page).toHaveURL('/#serijali');
  await expect(
    page.getByRole('heading', { name: 'Svi serijali' }),
  ).toBeInViewport();
});

test('rules 4 to 6, 11 and 24: the shelf follows a change after going back', async ({
  page,
}) => {
  await createAccount(page.request);
  await page.goto('/');
  await expect(main(page)).toContainText(
    'Ovde još nema stripova. Nađi strip i udari pečat.',
  );
  await expect(main(page)).not.toContainText('0 stripova');
  await expect(
    main(page).getByRole('link', { name: 'Moje police' }),
  ).toBeVisible();
  await expect(
    main(page).getByRole('link', { name: 'Nađi strip' }),
  ).toHaveAttribute('href', '/pretraga');
  await expect(main(page).getByText('Napravi svoju policu')).toHaveCount(0);

  await region(page, 'Svi serijali')
    .getByRole('link', { name: 'Kapetan Bura' })
    .click();
  await page.getByRole('button', { name: 'Imam ga' }).first().click();
  await expect(main(page)).toContainText('Imaš 1 od 3 broja');
  await page.goBack();

  await expect(main(page)).toContainText(
    '1 strip na polici. Na čitanje čeka još 1.',
  );
  await expect(region(page, 'Najbliže celoj slici')).toContainText('1 od 3');
  const spines = main(page)
    .getByRole('list', { name: 'Kapetan Bura' })
    .getByRole('link');
  await expect(spines).toHaveCount(3);
  await expect(spines.nth(1)).toHaveAccessibleName(/prazno mesto$/);
  await spines.first().click();
  await expect(page).toHaveURL('/strip/kapetan-bura-1');
});

test('rules 20 to 23: the results can be put in another order', async ({
  page,
}) => {
  await page.goto('/pretraga?q=bura');
  const order = main(page).getByRole('navigation', { name: 'Poredaj' });
  const current = order.locator('[aria-current=page]');
  const issues = main(page).getByRole('listitem');
  const NOTE = 'Prvo idu stripovi sa bar 3 ocene.';
  await expect(current).toHaveText('Po serijalu i broju');
  await expect(issues.first()).toContainText('Kapetan Bura, broj 1');
  await expect(main(page)).not.toContainText(NOTE);

  await order.getByRole('link', { name: 'Najnoviji' }).click();
  await expect(page).toHaveURL('/pretraga?q=bura&poredaj=godina');
  await expect(current).toHaveText('Najnoviji');
  await expect(issues.first()).not.toContainText('Prva plima');

  await order.getByRole('link', { name: 'Najbolje ocenjeni' }).click();
  await expect(page).toHaveURL('/pretraga?q=bura&poredaj=ocena');
  await expect(main(page)).toContainText(NOTE);

  await main(page).getByRole('searchbox').fill('orbita');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/pretraga?q=orbita');
  await expect(current).toHaveText('Po serijalu i broju');

  for (const query of ['poredaj=nesto', 'poredaj=ocena&poredaj=ocena']) {
    await page.goto(`/pretraga?q=bura&${query}`);
    await expect(current).toHaveText('Po serijalu i broju');
  }
  await page.goto('/pretraga?q=svetionik%20bura%2012');
  await expect(issues).toHaveCount(1);
  await expect(order).toHaveCount(0);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('rule 26: works with the keyboard and never scrolls sideways', async ({
    page,
  }) => {
    await page.goto('/');
    await expectNoSidewaysScroll(page);
    await tabTo(main(page).getByRole('link', { name: 'Napravi svoju policu' }));

    await page.goto('/pretraga?q=bura');
    await expectNoSidewaysScroll(page);
    await tabTo(main(page).getByRole('link', { name: 'Najnoviji' }));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/pretraga?q=bura&poredaj=godina');
  });
});
