import {
  type APIRequestContext,
  expect,
  type Page,
  test,
} from '@playwright/test';
import {
  createAccount,
  expectNoSidewaysScroll,
  header,
  tabTo,
} from './account';

type Shelf = 'owned' | 'read' | 'wanted';

const main = (page: Page) => page.getByRole('main');
const shelves = (page: Page) =>
  main(page).getByRole('navigation', { name: 'Police' });
const spines = (page: Page, series: string) =>
  main(page).getByRole('list', { name: series }).getByRole('link');

/** Puts comics on the shelves of a new user, and returns the address of the profile. */
async function profileWith(
  request: APIRequestContext,
  comics: [slug: string, shelf: Shelf][] = [],
) {
  const { shelfName } = await createAccount(request);
  for (const [comic, shelf] of comics) {
    const { id } = await (await request.get(`/api/editions/${comic}`)).json();
    const response = await request.put(`/api/me/shelves/${shelf}/${id}`);
    expect(response.ok()).toBe(true);
  }
  const { slug } = await (await request.get('/api/me')).json();
  return { shelfName, path: `/korisnik/${slug}` };
}

test('rules 12 and 25: the menu opens my shelves', async ({ page }) => {
  await profileWith(page.request);
  await page.goto('/');
  await header(page).getByRole('link', { name: 'Moje police' }).click();

  await expect(page).toHaveURL(/\/korisnik\/citalac-/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Moje police',
  );
  await expect(main(page)).toContainText(/Na Stripoteci od \p{L}+ 20\d\d\./u);
  await expect(main(page)).not.toContainText('Gledaš tuđe police');
  await expect(main(page).getByRole('button')).toHaveCount(0);
});

test('rules 12, 24 and 25: a visitor sees whose shelves these are', async ({
  page,
  playwright,
  baseURL,
}) => {
  const owner = await playwright.request.newContext({ baseURL });
  const { shelfName, path } = await profileWith(owner);
  await owner.dispose();
  await page.goto(path);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    `Police: ${shelfName}`,
  );
  await expect(main(page)).toContainText(
    'Gledaš tuđe police. Javne su, ali samo vlasnik može da ih menja.',
  );
  await expect(main(page)).toContainText('Na ovoj polici još nema stripova.');
  await expect(main(page).getByText('udari pečat')).toHaveCount(0);
  await expect(header(page).getByText('Moje police')).toHaveCount(0);
  await expect(page.locator('meta[name=robots]')).toHaveAttribute(
    'content',
    /noindex/,
  );
  await expect(page).toHaveTitle(`Police: ${shelfName} | Stripoteka`);
});

test('rules 13 to 15, 17 and 18: every shelf has its own address', async ({
  page,
}) => {
  const { path } = await profileWith(page.request, [
    ['kapetan-bura-12', 'owned'],
    ['kapetan-bura-specijal', 'owned'],
    ['kapetan-bura-12', 'read'],
    ['orbita-9-6', 'wanted'],
  ]);
  await page.goto(path);

  await expect(shelves(page).getByRole('link')).toHaveText([
    'Imam 2',
    'Pročitano 1',
    'Želim 1',
  ]);
  const open = shelves(page).locator('[aria-current=page]');
  await expect(open).toHaveText('Imam 2');
  const comics = spines(page, 'Kapetan Bura');
  await expect(comics).toHaveCount(4);
  await expect(comics.nth(0)).toHaveAccessibleName(
    'Kapetan Bura 1, Prva plima, prazno mesto',
  );
  await expect(comics.nth(0)).toHaveText('Kapetan Bura1');
  await expect(comics.nth(2)).toHaveAccessibleName(
    'Kapetan Bura 12, Svetionik koji ne spava, na polici',
  );
  await expect(comics.nth(3)).toHaveText(
    'Svetionik koji ne spava, tvrdi povez',
  );

  await shelves(page).getByRole('link', { name: 'Pročitano 1' }).click();
  await expect(page).toHaveURL(`${path}?polica=procitano`);
  await expect(open).toHaveText('Pročitano 1');
  await expect(main(page)).toContainText('Na čitanje čeka još 1.');
  await expect(comics).toHaveCount(2);
  await expect(comics.nth(1)).toHaveAccessibleName(
    'Kapetan Bura, Svetionik koji ne spava, tvrdi povez, čeka na čitanje',
  );

  await shelves(page).getByRole('link', { name: 'Želim 1' }).click();
  await expect(page).toHaveURL(`${path}?polica=zelim`);
  await main(page)
    .getByRole('link', { name: /Orbita 9, broj 6/ })
    .click();
  await expect(page).toHaveURL('/strip/orbita-9-6');

  await page.goto(`${path}?polica=nesto`);
  await expect(open).toHaveText('Imam 2');
  await comics.nth(2).click();
  await expect(page).toHaveURL('/strip/kapetan-bura-12');
});

test('rule 21: shows how close a series is to complete', async ({ page }) => {
  const { path } = await profileWith(page.request, [
    ['kapetan-bura-12', 'owned'],
    ['kapetan-bura-specijal', 'owned'],
  ]);
  await page.goto(path);

  await expect(
    page.getByRole('heading', { name: 'Najbliže celoj slici' }),
  ).toBeVisible();
  await expect(
    main(page).getByRole('listitem').filter({ hasText: '1 od 3' }),
  ).toContainText('Kapetan Bura');
});

test('rules 21 and 22: an empty shelf leads its owner to the search', async ({
  page,
}) => {
  const { path } = await profileWith(page.request);
  for (const query of ['', '?polica=procitano', '?polica=zelim']) {
    await page.goto(path + query);
    await expect(main(page)).toContainText('Ovde još nema stripova.');
    await expect(main(page)).toContainText('Nađi strip i udari pečat.');
  }
  await expect(page.getByText('Najbliže celoj slici')).toHaveCount(0);
  await main(page).getByRole('link', { name: 'Nađi strip' }).click();
  await expect(page).toHaveURL('/pretraga');
});

test('rule 23: a user who does not exist has no page', async ({ page }) => {
  const response = await page.goto('/korisnik/nema-takvog');

  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Nema te stranice',
  );
});

test('rule 26: the back button shows the shelves after a change', async ({
  page,
}) => {
  const { path } = await profileWith(page.request, [
    ['kapetan-bura-12', 'owned'],
    ['kapetan-bura-11', 'owned'],
  ]);
  await page.goto(path);
  await spines(page, 'Kapetan Bura').nth(2).click();
  const owned = page.getByRole('button', { name: 'Imam', exact: true });
  await owned.click();
  await expect(owned).toHaveAttribute('aria-pressed', 'false');

  await page.goBack();
  await expect(shelves(page).getByText('Imam 1')).toBeVisible();
  await expect(spines(page, 'Kapetan Bura').nth(2)).toHaveAccessibleName(
    /prazno mesto$/,
  );
});

test('rule 26: a profile made just before the save catches up', async ({
  page,
}) => {
  await profileWith(page.request);
  await page.goto('/strip/kapetan-bura-12');
  const profileRead = Promise.withResolvers<void>();
  const saved = Promise.withResolvers<void>();
  let held = false;
  await page.route('**/korisnik/**', async (route) => {
    if (held || route.request().headers()['next-router-prefetch']) {
      return route.fallback();
    }
    held = true;
    const response = await route.fetch();
    profileRead.resolve();
    await saved.promise;
    await route.fulfill({ response });
  });
  await page.route('**/api/me/shelves/**', async (route) => {
    await profileRead.promise;
    await route.fallback();
  });

  const owned = page.getByRole('button', { name: 'Imam', exact: true });
  await owned.click();
  await header(page).getByRole('link', { name: 'Moje police' }).click();
  await expect(owned).toHaveAttribute('aria-pressed', 'true');
  saved.resolve();

  await expect(shelves(page).getByText('Imam 1')).toBeVisible();
});

test('rule 27: works on a phone and with the keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  const { path } = await profileWith(page.request, [
    ['kapetan-bura-12', 'owned'],
    ['orbita-9-6', 'wanted'],
  ]);
  await page.goto(`${path}?polica=zelim`);
  await expectNoSidewaysScroll(page);
  await page.goto(path);
  await expectNoSidewaysScroll(page);

  await tabTo(spines(page, 'Kapetan Bura').first());
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/strip/kapetan-bura-1');
});
