import { randomUUID } from 'node:crypto';
import { expect, type Page, test } from '@playwright/test';
import {
  createAccount,
  createEditor,
  expectGuest,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  form,
  header,
} from './account';
import { runSql } from './database';

const LISTS = {
  '/admin': 'Stripovi',
  '/admin/serijali': 'Serijali',
  '/admin/izdavaci': 'Izdavači',
  '/admin/autori': 'Autori',
};
const PATHS = Object.keys(LISTS);

const main = (page: Page) => page.getByRole('main');
const panelLink = (page: Page) =>
  header(page).getByRole('link', { name: 'Urednički panel' });
const menu = (page: Page) =>
  page.getByRole('navigation', { name: 'Urednički meni' });
const menuLink = (page: Page, name: string) =>
  menu(page).getByRole('link', { name });
const searchField = (page: Page) =>
  page.getByLabel('Traži po naslovu i serijalu');
const rowNames = (page: Page) => main(page).getByRole('rowheader');

const expectList = (page: Page, title: string) =>
  expect(main(page).getByRole('heading', { level: 1 })).toHaveText(title);

async function search(page: Page, text: string) {
  await searchField(page).fill(text);
  await page.getByRole('button', { name: 'Traži', exact: true }).click();
}

async function expectNothingFound(page: Page, text: string) {
  await expect(main(page).getByRole('heading', { level: 2 })).toHaveText(
    `Nema stripa za „${text}“.`,
  );
  await expect(main(page)).toContainText(/kvačice se razlikuju/i);
  await expect(rowNames(page)).toHaveCount(0);
}

async function tabTo(page: Page, role: 'link' | 'searchbox', name: string) {
  const target = page.getByRole(role, { name, exact: true });
  for (let press = 0; press < 30; press++) {
    await page.keyboard.press('Tab');
    if (await target.evaluate((e) => e === document.activeElement)) {
      return;
    }
  }
  throw new Error(`Tab never reaches "${name}"`);
}

for (const [path, title] of Object.entries(LISTS)) {
  test(`rule 4: a visitor signs in and returns to ${path}`, async ({
    page,
    request,
  }) => {
    const editor = await createEditor(request);
    await page.goto(path);
    await expect(page).toHaveURL(`/prijava?nazad=${encodeURIComponent(path)}`);
    await fillSignIn(page, editor);
    await form(page).signIn.click();

    await expect(page).toHaveURL(path);
    await expectList(page, title);
  });
}

test('rule 4: signing in keeps the search and the page number', async ({
  page,
  request,
}) => {
  const editor = await createEditor(request);
  const query = { q: 'Šešir & kiša + 100% #1?', strana: '2' };
  await page.goto(`/admin?${new URLSearchParams(query).toString()}`);
  await expect(page).toHaveURL(/\/prijava\?/);
  await fillSignIn(page, editor);
  await form(page).signIn.click();

  await expect(page).toHaveURL(/\/admin\?/);
  expect(Object.fromEntries(new URL(page.url()).searchParams)).toEqual(query);
  await expect(searchField(page)).toHaveValue(query.q);
});

test('rule 4: an ordinary user goes to the home page', async ({ page }) => {
  const { shelfName } = await createAccount(page.request);
  for (const path of [...PATHS, '/admin?q=more&strana=2']) {
    await page.goto(path);
    await expect(page, path).toHaveURL('/');
    await expectSignedIn(page, shelfName);
  }
});

test('rule 4: an ordinary user who signs in on the way goes home too', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await page.goto('/admin');
  await expect(page).toHaveURL('/prijava?nazad=%2Fadmin');
  await fillSignIn(page, account);
  await form(page).signIn.click();

  await expect(page).toHaveURL('/');
  await expectSignedIn(page, account.shelfName);
});

test('rule 4: losing the role between two clicks leads home', async ({
  page,
}) => {
  const { email, shelfName } = await createEditor(page.request);
  await page.goto('/admin');
  await expectList(page, 'Stripovi');
  runSql(`UPDATE "User" SET "isEditor" = false WHERE "email" = '${email}';`);
  await menuLink(page, 'Serijali').click();

  await expect(page).toHaveURL('/');
  await expectSignedIn(page, shelfName);
  await expect(panelLink(page)).toHaveCount(0);
  await expect(menu(page)).toHaveCount(0);
});

test('rule 4: a session that ends between two clicks leads to signing in and back', async ({
  page,
}) => {
  const editor = await createEditor(page.request);
  await page.goto('/admin');
  await expectList(page, 'Stripovi');
  await page.request.post('/api/auth/sign-out');
  await menuLink(page, 'Izdavači').click();

  await expect(page).toHaveURL('/prijava?nazad=%2Fadmin%2Fizdavaci');
  await expectGuest(page);
  await fillSignIn(page, editor);
  await form(page).signIn.click();
  await expect(page).toHaveURL('/admin/izdavaci');
  await expectList(page, 'Izdavači');
});

test('rule 4: after signing out the back button does not open the lists', async ({
  page,
}) => {
  await createEditor(page.request);
  await page.goto('/admin/serijali');
  await menuLink(page, 'Autori').click();
  await expectList(page, 'Autori');
  await header(page).getByRole('button', { name: 'Odjavi se' }).click();
  await expectGuest(page);
  await page.goBack();

  await expect(page).toHaveURL(/\/prijava/);
  await expectGuest(page);
  await expect(main(page).getByRole('table')).toHaveCount(0);
});

test('rule 5: a visitor and an ordinary user do not see the link to the panel', async ({
  page,
}) => {
  await page.goto('/');
  await expectGuest(page);
  await expect(panelLink(page)).toHaveCount(0);

  const { shelfName } = await createAccount(page.request);
  await page.goto('/');
  await expectSignedIn(page, shelfName);
  await expect(panelLink(page)).toHaveCount(0);
});

test('rule 5: an editor opens the panel from the header', async ({ page }) => {
  await createEditor(page.request);
  for (const path of ['/admin/autori', '/strip/kapetan-bura-12', '/']) {
    await page.goto(path);
    await expect(panelLink(page)).toBeVisible();
  }
  await panelLink(page).click();
  await expect(page).toHaveURL('/admin');
  await expectList(page, 'Stripovi');
});

test('rule 28: the menu opens every list and marks the open one', async ({
  page,
}) => {
  await createEditor(page.request);
  await page.goto('/admin/autori');
  for (const [path, title] of Object.entries(LISTS)) {
    await menuLink(page, title).click();
    await expect(page).toHaveURL(path);
    await expectList(page, title);
    await expect(menu(page).locator('[aria-current="page"]')).toHaveText(title);
  }
});

test('rule 30: Google is told not to show the lists', async ({ page }) => {
  await createEditor(page.request);
  const robots = page.locator('meta[name="robots"]');
  for (const path of [...PATHS, '/admin?q=nema-ga&strana=2']) {
    await page.goto(path);
    await expect(robots, path).toHaveAttribute('content', /noindex/);
  }
  await page.goto('/');
  await expect(robots).toHaveCount(0);
});

const STRANGE_SEARCHES = {
  'a percent sign': '%',
  'an underscore': '_',
  'a backslash': '\\',
  quotes: `'"„“`,
  HTML: '<b>x</b>',
  'address signs': '&strana=2#?+=/',
  'a smiley': '\u{1F600}',
  Cyrillic: 'Поноћ',
  'two thousand letters': 'š'.repeat(2000),
};

for (const [name, text] of Object.entries(STRANGE_SEARCHES)) {
  test(`rule 28: searches for ${name}`, async ({ page }) => {
    await createEditor(page.request);
    const wanted = `${randomUUID().slice(0, 8)}${text}`;
    await page.goto('/admin');
    await search(page, wanted);

    await expectNothingFound(page, wanted);
    await expect(searchField(page)).toHaveValue(wanted);
  });
}

test('rule 28: a search that is empty, repeated or broken opens the list', async ({
  page,
}) => {
  await createEditor(page.request);
  for (const query of [
    'q=',
    'q=%20%09%20',
    'q=%00',
    'q=nema-ga&q=nema-ga',
    'q[]=nema-ga',
    'strana=',
    'strana=x&strana=2',
  ]) {
    const response = await page.goto(`/admin?${query}`);
    expect(response?.status(), query).toBe(200);
    await expect(searchField(page), query).toHaveValue('');
    await expect(rowNames(page).first(), query).toBeVisible();
  }

  const response = await page.goto('/admin?q=%E0%A4%A&strana=%FF');
  expect(response?.status()).toBe(200);
  await expectList(page, 'Stripovi');
});

test.describe('with new records', () => {
  let id: string;

  test.beforeEach(async ({ page }) => {
    id = randomUUID().slice(0, 8);
    await createEditor(page.request);
  });

  // Every record a test adds has the id in its name.
  test.afterEach(() => {
    runSql(
      [
        ['Edition', 'title'],
        ['Work', 'title'],
        ['Series', 'name'],
        ['Publisher', 'name'],
        ['Author', 'name'],
      ]
        .map(
          ([table, column]) =>
            `DELETE FROM "${table}" WHERE "${column}" LIKE '%${id}%';`,
        )
        .join('\n'),
    );
  });

  async function add(page: Page, kind: string, data: object) {
    const response = await page.request.post(`/api/admin/${kind}`, { data });
    expect(response.status(), await response.text()).toBe(201);
    return ((await response.json()) as { id: number }).id;
  }

  const addPublisher = (page: Page, name: string) =>
    add(page, 'publishers', { name, website: null, description: null });

  const addSeries = (page: Page, name: string, publisherId: number) =>
    add(page, 'series', {
      name,
      altNames: [],
      description: null,
      finished: false,
      publisherId,
    });

  const addOnlySeries = async (page: Page, name = `Serijal ${id}`) =>
    addSeries(page, name, await addPublisher(page, `Izdavač ${id}`));

  const addEdition = (
    page: Page,
    seriesId: number,
    title: string,
    number: number | null = null,
    year: number | null = null,
  ) =>
    add(page, 'editions', {
      title,
      number,
      year,
      pageCount: null,
      series: { kind: 'existing', id: seriesId },
      authors: [],
      work: { kind: 'new', title: null, year: null, description: null },
    });

  test('rule 28: fifty comics on a page, the newest first', async ({
    page,
  }) => {
    test.slow();
    const seriesId = await addOnlySeries(page);
    for (let number = 1; number <= 51; number++) {
      await addEdition(page, seriesId, `Priča ${number} ${id}`, number);
    }
    const pager = page.getByRole('navigation', { name: 'Strane spiska' });
    const expectPage = async (number: number, first: string, count: number) => {
      await expect(pager).toContainText(`Strana ${number} od 2`);
      await expect(rowNames(page)).toHaveCount(count);
      await expect(rowNames(page).first()).toContainText(first);
      await expect(main(page)).toContainText(`51 strip za „${id}“`);
    };
    const expectFirst = () => expectPage(1, `Priča 51 ${id}`, 50);
    const expectSecond = () => expectPage(2, `Priča 1 ${id}`, 1);

    await page.goto('/admin');
    await expect(rowNames(page)).toHaveCount(50);
    await search(page, id);
    await expectFirst();
    await expect(rowNames(page).last()).toContainText(`Priča 2 ${id}`);
    await expect(
      pager.getByRole('button', { name: 'Prethodna' }),
    ).toBeDisabled();

    await pager.getByRole('link', { name: 'Sledeća' }).click();
    await expectSecond();
    await expect(pager.getByRole('button', { name: 'Sledeća' })).toBeDisabled();
    await page.goBack();
    await expectFirst();
    await page.goForward();
    await expectSecond();
    await pager.getByRole('link', { name: 'Prethodna' }).click();
    await expectFirst();

    for (const wrong of [
      '0',
      '-1',
      '3',
      '1.5',
      '02',
      '2x',
      '%202',
      '%D9%A2',
      '1e0',
      '999999',
      '9'.repeat(400),
      '%00',
      '2&strana=2',
    ]) {
      await test.step(`strana=${wrong.slice(0, 20)}`, async () => {
        const response = await page.goto(`/admin?q=${id}&strana=${wrong}`);
        expect(response?.status()).toBe(200);
        await expectFirst();
      });
    }

    // A new search starts from its first page.
    await page.goto(`/admin?q=${id}&strana=2`);
    await expectSecond();
    await search(page, `Serijal ${id}`);
    await expect(rowNames(page)).toHaveCount(50);
    await expect(pager).toContainText('Strana 1 od 2');
  });

  test('rules 28 and 29: searches titles and series in any letter case, but with diacritics', async ({
    page,
  }) => {
    const seriesId = await addOnlySeries(page, `Šumska Đačka Četa ${id}`);
    await addEdition(page, seriesId, `Žuti Ćilim ${id}`);
    await addEdition(page, seriesId, `Plavi most ${id}`);
    await page.goto('/admin');

    for (const [text, total] of [
      [`žuti ćilim ${id}`, '1 strip'],
      [`ŽUTI ĆILIM ${id.toUpperCase()}`, '1 strip'],
      [`  žUTI   ćiLIM ${id} `, '1 strip'],
      [`šumska đačka četa ${id}`, '2 stripa'],
      [`ŠUMSKA ĐAČKA ČETA ${id}`, '2 stripa'],
    ]) {
      await search(page, text);
      const shown = text.replace(/\s+/g, ' ').trim();
      await expect(main(page)).toContainText(`${total} za „${shown}“`);
      await expect(rowNames(page)).toHaveCount(Number.parseInt(total, 10));
    }

    for (const text of [
      `zuti cilim ${id}`,
      `žuti čilim ${id}`,
      `sumska dacka ceta ${id}`,
    ]) {
      await search(page, text);
      await expectNothingFound(page, text);
    }

    await page.getByRole('link', { name: 'Prikaži sve stripove' }).click();
    await expect(page).toHaveURL('/admin');
    await expect(searchField(page)).toHaveValue('');
    await expect(rowNames(page).first()).toBeVisible();
  });

  test('rule 28: a row shows the number, year, series and publisher', async ({
    page,
  }) => {
    const seriesId = await addOnlySeries(page);
    await addEdition(page, seriesId, `Nulti ${id}`, 0, 2021);
    await addEdition(page, seriesId, `Bez broja ${id}`);
    await page.goto(`/admin?q=${id}`);

    const cells = (name: string) =>
      main(page).getByRole('row').filter({ hasText: name }).getByRole('cell');
    const shared = [`Serijal ${id}`, `Izdavač ${id}`];
    await expect(cells('Nulti')).toHaveText(['0', '2021', ...shared]);
    await expect(cells('Bez broja')).toHaveText(['–', '–', ...shared]);
  });

  test.describe('after two searches', () => {
    const expectFound = async (page: Page, text: string) => {
      await expect(main(page)).toContainText(`1 strip za „${text}“`);
      await expect(rowNames(page)).toHaveCount(1);
      await expect(rowNames(page)).toContainText(text);
    };

    test.beforeEach(async ({ page }) => {
      const seriesId = await addOnlySeries(page);
      await page.goto('/admin');
      for (const title of [`Jutro ${id}`, `Veče ${id}`]) {
        await addEdition(page, seriesId, title);
        await search(page, title);
        await expectFound(page, title);
        await expect(searchField(page)).toHaveValue(title);
      }
    });

    test('rule 28: the back button returns the earlier results', async ({
      page,
    }) => {
      await page.goBack();
      await expectFound(page, `Jutro ${id}`);
      await menuLink(page, 'Serijali').click();
      await expectList(page, 'Serijali');
      await page.goBack();
      await expectFound(page, `Jutro ${id}`);
    });

    test('rule 28: after the back button the field holds the search that is shown', async ({
      page,
    }) => {
      await page.goBack();
      await expectFound(page, `Jutro ${id}`);
      await expect(searchField(page)).toHaveValue(`Jutro ${id}`);
    });
  });

  test('rule 28: text that was typed but not searched does not stay in the field', async ({
    page,
  }) => {
    const seriesId = await addOnlySeries(page);
    for (let number = 1; number <= 51; number++) {
      await addEdition(page, seriesId, `Priča ${number} ${id}`, number);
    }
    await page.goto(`/admin?q=${id}`);
    await searchField(page).fill('magla');
    await page.getByRole('link', { name: 'Sledeća' }).click();
    await expect(main(page)).toContainText('Strana 2 od 2');
    await expect(searchField(page)).toHaveValue(id);

    await menuLink(page, 'Stripovi').click();
    await expect(page).toHaveURL('/admin');
    await expect(searchField(page)).toHaveValue('');
    await searchField(page).fill('magla');
    await menuLink(page, 'Stripovi').click();
    await expect(searchField(page)).toHaveValue('');
  });

  test('rule 28: the other lists are in the order of our alphabet', async ({
    page,
  }) => {
    const names = [
      'cvet',
      'čvor',
      'ćup',
      'duga',
      'džep',
      'đak',
      'đon',
      'zub',
    ].map((word) => `${id} ${word}`);
    const last = `${id} žar`;
    const publisherId = await addPublisher(page, last);
    for (const name of names.toReversed()) {
      await addPublisher(page, name);
      await add(page, 'authors', { name });
      await addSeries(page, name, publisherId);
    }

    const own = rowNames(page).filter({ hasText: id });
    await page.goto('/admin/izdavaci');
    await expect(own).toHaveText([...names, last]);
    await page.goto('/admin/autori');
    await expect(own).toHaveText(names);
    await page.goto('/admin/serijali');
    await expect(own).toHaveText(names);
    await expect(
      main(page)
        .getByRole('row')
        .filter({ hasText: names[0] })
        .getByRole('cell'),
    ).toHaveText(last);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('rule 8: the lists fit, and everything to press is 44 px high', async ({
    page,
  }) => {
    await createEditor(page.request);
    for (const path of [...PATHS, '/admin?q=nema-ga']) {
      await page.goto(path);
      await expect(main(page).getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoSidewaysScroll(page);
      const controls = page.locator('header, main').locator('a, button, input');
      for (const control of await controls.all()) {
        const box = await control.boundingBox();
        expect
          .soft(box?.height, `${path}: ${await control.innerText()}`)
          .toBeGreaterThanOrEqual(44);
      }
    }
  });

  test('rule 8: searching and the menu work with the keyboard only', async ({
    page,
  }) => {
    await createEditor(page.request);
    const text = `nema ${randomUUID()}`;
    await page.goto('/admin');
    await tabTo(page, 'searchbox', 'Traži po naslovu i serijalu');
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
    await expectNothingFound(page, text);

    await tabTo(page, 'link', 'Prikaži sve stripove');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/admin');
    await expect(rowNames(page).first()).toBeVisible();

    await page.reload();
    await tabTo(page, 'link', 'Autori');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/admin/autori');
    await expectList(page, 'Autori');
  });
});
