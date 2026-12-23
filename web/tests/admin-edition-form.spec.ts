import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  BROKEN,
  createAccount,
  createEditor,
  expectError,
  expectNoError,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  form,
  holdRequests,
  type NewAccount,
  tabTo,
} from './account';
import {
  addAuthor,
  addEdition,
  addPublisher,
  addSeries,
  AUTHOR_NAME_LENGTH,
  CHOICE_GONE,
  deleteRecords,
  deletion,
  DESCRIPTION_LENGTH,
  expectFits,
  expectTitle,
  GONE,
  holdWrites,
  LATIN_ONLY,
  main,
  MISSING_IDS,
  NAME_LENGTH,
  NAME_TAKEN,
  newRecordId,
  NO_LETTERS,
  NOT_EDITOR,
  ownRow,
  PUBLISHER_REQUIRED,
  read,
  setRole,
  SIGNED_OUT,
  SIGNED_OUT_DELETING,
} from './admin';
import { runSql } from './database';

const TITLE_LENGTH = 'Naslov ima od 1 do 200 znakova.';
const NUMBER_RANGE = 'Broj je ceo, od 0 do 9999.';
const YEAR_RANGE = 'Godina je od 1900 do 2100.';
const PAGE_COUNT_RANGE = 'Broj strana je od 1 do 5000.';
const SERIES_REQUIRED = 'Izaberi serijal.';
const WORK_REQUIRED = 'Izaberi delo.';
const ROLE_INVALID = 'Izaberi ulogu.';
const AUTHOR_REPEATED = 'Ovaj autor već ima tu ulogu.';
const AUTHORS_COUNT = 'Najviše 20 autora.';
const EDITION_EXISTS = 'Taj strip već postoji u ovom serijalu.';
const WORK_CHANGED =
  'Strip je u međuvremenu prebačen na drugo delo. Otvori formu ponovo.';
const WORK_RATED = 'Priča ima ocene, a ovo joj je jedino izdanje.';
const ON_SHELF = 'Ne može da se obriše, jer je na nečijoj polici.';
const NO_WORKS =
  'Nema takvog dela. Ako ga još nismo uneli, izaberi „Novo delo“.';

const NEW_PATH = '/admin/stripovi/novi';
const EDITIONS = { api: 'editions' };
const API = '**/api/admin/editions**';
const WORKS_API = '**/api/admin/works**';

const comic = (page: Page) => ({
  title: page.getByLabel('Naslov (obavezno)', { exact: true }),
  series: page.getByLabel(/^Serijal/),
  number: page.getByLabel('Broj', { exact: true }),
  seriesName: page.getByLabel(/^Naziv novog serijala/),
  publisher: page.getByLabel(/^Izdavač/),
  publisherName: page.getByLabel(/^Naziv novog izdavača/),
  year: page.getByLabel('Godina', { exact: true }),
  pageCount: page.getByLabel('Broj strana'),
  author: (row: number) => page.getByLabel(`Autor ${row}`, { exact: true }),
  role: (row: number) =>
    page.getByLabel(`Uloga autora ${row}`, { exact: true }),
  removeAuthor: (row: number) =>
    page.getByRole('button', { name: `Ukloni autora ${row}`, exact: true }),
  addAuthor: page.getByRole('button', { name: 'Dodaj autora' }),
  currentWork: page.getByRole('radio', { name: 'Trenutno delo' }),
  newWork: page.getByRole('radio', { name: 'Novo delo' }),
  existingWork: page.getByRole('radio', { name: 'Postojeće delo' }),
  workTitle: page.getByLabel(/^Originalni naslov dela/),
  workYear: page.getByLabel('Godina dela'),
  description: page.getByLabel('Opis priče'),
  search: page.getByLabel('Traži delo'),
  works: page.getByRole('group', { name: 'Pronađena dela' }).getByRole('radio'),
  save: page.getByRole('button', { name: 'Sačuvaj strip' }),
  next: page.getByRole('button', { name: 'Sačuvaj i unesi sledeći broj' }),
  cancel: page.getByRole('link', { name: 'Odustani' }),
  remove: page.getByRole('button', { name: 'Obriši strip' }),
  yes: page.getByRole('button', { name: 'Da, obriši' }),
  // The message about the next issue.
  // Hidden while empty, so not found by its role then.
  saved: main(page).locator('output'),
  // Hidden while empty. The authors and the story have alerts of their own.
  alert: page.locator('form > [role=alert]'),
});

type Sent = {
  title: string;
  number: number | null;
  year: number | null;
  pageCount: number | null;
  series: object;
  authors: object[];
  work: object;
};

/** Presses the button and returns what the form sent. */
async function sentBy(page: Page, button: Locator) {
  const request = page.waitForRequest(
    (sent) =>
      sent.url().includes('/api/admin/editions') && sent.method() !== 'GET',
  );
  await button.click();
  return (await request).postDataJSON() as Sent;
}

async function list<Item = { id: number; name: string }>(
  page: Page,
  path: string,
) {
  const response = await page.request.get(`/api/admin/${path}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Item;
}

const expectStrip = (page: Page, slug: string) =>
  expect(page).toHaveURL(`/strip/${slug}`);

test('rule 4: a visitor signs in and returns to the form for a comic', async ({
  page,
  request,
}) => {
  const editor = await createEditor(request);
  for (const end of ['1', 'nema', 'novi']) {
    await page.goto(`/admin/stripovi/${end}`);
    await expect(page).toHaveURL(
      `/prijava?nazad=${encodeURIComponent(`/admin/stripovi/${end}`)}`,
    );
  }
  await fillSignIn(page, editor);
  await form(page).signIn.click();
  await expect(page).toHaveURL(NEW_PATH);
  await expectTitle(page, 'Novi strip');
});

test('rule 4: an ordinary user goes from the form for a comic to the home page', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  for (const end of ['novi', '1', '999999999', 'nema']) {
    await page.goto(`/admin/stripovi/${end}`);
    await expect(page, end).toHaveURL('/');
    await expectSignedIn(page, shelfName);
  }
});

test('rule 4: a comic with a missing or broken id has no form', async ({
  page,
}) => {
  await createEditor(page.request);
  for (const id of MISSING_IDS) {
    await test.step(id.slice(0, 20), async () => {
      const response = await page.goto(`/admin/stripovi/${id}`);
      expect(response?.status()).toBe(404);
      await expectTitle(page, 'Nema te stranice');
      await expect(page).toHaveTitle('Nema te stranice | Stripoteka');
    });
  }
});

test.describe('with a series', () => {
  let id: string;
  let editor: NewAccount;
  let publisherId: number;
  let seriesId: number;
  const named = (word: string) => `${word} ${id}`;

  test.beforeEach(async ({ page }) => {
    id = newRecordId();
    editor = await createEditor(page.request);
    publisherId = await addPublisher(page, named('Kuća'));
    seriesId = await addSeries(page, named('Niz'), publisherId);
  });
  test.afterEach(() => {
    const user = `SELECT "id" FROM "User" WHERE "email" = '${editor.email}'`;
    runSql(
      `DELETE FROM "ShelfItem" WHERE "userId" IN (${user});
       DELETE FROM "Rating" WHERE "userId" IN (${user});`,
    );
    deleteRecords(id);
  });

  const rate = (workId: number) =>
    runSql(
      `INSERT INTO "Rating" ("value", "updatedAt", "userId", "workId")
       SELECT 4, now(), "id", ${workId} FROM "User" WHERE "email" = '${editor.email}';`,
    );

  const workOf = async (page: Page, editionId: number) =>
    (await read(page, EDITIONS, editionId)).work as {
      id: number;
      title: string;
      year: number | null;
      description: string | null;
      editionCount: number;
    };

  /** The saved comic with this title. */
  async function saved(page: Page, title: string) {
    const { items } = await list<{ items: { id: number }[] }>(
      page,
      `editions?q=${encodeURIComponent(title)}`,
    );
    expect(items).toHaveLength(1);
    return read(page, EDITIONS, items[0].id);
  }

  /** The records of this test, without those of the others. */
  const ownNames = async (
    page: Page,
    kind: 'series' | 'publishers' | 'authors',
  ) =>
    (await list<{ name: string }[]>(page, kind))
      .map(({ name }) => name)
      .filter((name) => name.toLowerCase().includes(id));

  async function change(page: Page, editionId: number, data: object) {
    const response = await page.request.put(
      `/api/admin/editions/${editionId}`,
      { data },
    );
    expect(response.status(), await response.text()).toBe(200);
  }

  async function removeEdition(page: Page, editionId: number) {
    const response = await page.request.delete(
      `/api/admin/editions/${editionId}`,
    );
    expect(response.status()).toBe(204);
  }

  /** Opens the form for a new comic and makes it ready to save. */
  async function fillNew(page: Page, title = named('Oluja'), number = '7') {
    await page.goto(NEW_PATH);
    const fields = comic(page);
    await fields.title.fill(title);
    await fields.series.selectOption(String(seriesId));
    await fields.number.fill(number);
  }

  test('rules 5 and 28: the lists and the page of a comic lead to its form', async ({
    page,
  }) => {
    const editionId = await addEdition(page, seriesId, named('Oluja'), {
      number: 7,
    });
    await page.goto(`/admin?q=${id}`);
    await ownRow(page, named('Oluja')).getByRole('link').click();
    await expect(page).toHaveURL(`/admin/stripovi/${editionId}`);
    await expectTitle(page, named('Oluja'));
    await expect(page).toHaveTitle(
      'Izmena stripa, urednički panel | Stripoteka',
    );
    const robots = page.locator('meta[name="robots"]');
    await expect(robots).toHaveAttribute('content', /noindex/);

    await page.goto('/admin');
    await page.getByRole('link', { name: 'Novi strip' }).click();
    await expect(page).toHaveURL(NEW_PATH);
    await expectTitle(page, 'Novi strip');
    await expect(page).toHaveTitle('Novi strip, urednički panel | Stripoteka');
    await expect(robots).toHaveAttribute('content', /noindex/);
    await expect(comic(page).remove).toHaveCount(0);
    await expect(main(page)).not.toContainText(/masovni uvoz|naslovna strana/i);

    await page.goto(`/strip/niz-${id}-7`);
    const link = main(page).getByRole('link', { name: 'Izmeni strip' });
    await expect(link).toHaveText('Izmeni');
    const linkBox = (await link.boundingBox())!;
    const titleBox = (await main(page)
      .getByRole('heading', { level: 1 })
      .boundingBox())!;
    expect(linkBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
    expect(linkBox.y).toBeLessThan(titleBox.y + titleBox.height);
    await link.click();
    await expect(page).toHaveURL(`/admin/stripovi/${editionId}`);
    await expect(comic(page).title).toHaveValue(named('Oluja'));
  });

  test('rule 5: a visitor and an ordinary user do not see "Izmeni" on a comic', async ({
    page,
  }) => {
    await addEdition(page, seriesId, named('Oluja'), { number: 7 });
    const expectNoLink = async () => {
      await page.goto(`/strip/niz-${id}-7`);
      await expectTitle(page, named('Oluja'));
      await expect(page.getByText('Izmeni')).toHaveCount(0);
    };
    await page.request.post('/api/auth/sign-out');
    await expectNoLink();
    await createAccount(page.request);
    await expectNoLink();
  });

  test('rules 8 and 10: an untouched form has no errors, and only the title and series are needed', async ({
    page,
  }) => {
    await page.goto(NEW_PATH);
    const fields = comic(page);
    for (const field of [
      fields.title,
      fields.series,
      fields.number,
      fields.year,
      fields.pageCount,
      fields.author(1),
      fields.role(1),
      fields.workTitle,
      fields.workYear,
      fields.description,
    ]) {
      await field.focus();
      await field.blur();
      await expectNoError(field);
    }
    await expect(fields.role(1)).toHaveValue('');
    await expect(fields.newWork).toBeChecked();
    await expect(fields.currentWork).toHaveCount(0);
    await fields.title.fill(named('Oluja'));
    await expect(fields.save).toBeDisabled();
    await fields.title.press('Enter');
    await fields.series.selectOption(String(seriesId));
    await expect(fields.save).toBeEnabled();
    await fields.series.selectOption('');
    await expectError(fields.series, SERIES_REQUIRED);
    await expect(fields.save).toBeDisabled();
    await fields.series.selectOption(String(seriesId));
    await fields.save.click();

    await expectStrip(page, `niz-${id}-oluja-${id}`);
    expect(await saved(page, named('Oluja'))).toMatchObject({
      number: null,
      year: null,
      pageCount: null,
      authors: [],
      work: { title: named('Oluja'), year: null, description: null },
    });
  });

  test('table of fields: wrong values are refused under their fields', async ({
    page,
  }) => {
    test.slow();
    await fillNew(page);
    const fields = comic(page);
    await fields.series.selectOption('new');
    await fields.seriesName.fill(named('Drugi niz'));
    await fields.publisher.selectOption('new');
    await fields.publisherName.fill(named('Druga kuća'));
    await fields.author(1).fill('Vesna');
    await fields.role(1).selectOption('WRITER');
    await expect(fields.save).toBeEnabled();

    const notWhole = ['12a', '-1', '1.5', '1,5', '1 2', '1e3', '+1', '٣'];
    const huge = '9'.repeat(400);
    const wrongName = [
      ['', NAME_LENGTH],
      ['  ', NAME_LENGTH],
      ['a'.repeat(101), NAME_LENGTH],
      ['Бура', LATIN_ONLY],
      ['?!', NO_LETTERS],
    ];
    const cases: [string, Locator, string[][]][] = [
      [
        'title',
        fields.title,
        [
          ['', TITLE_LENGTH],
          ['   ', TITLE_LENGTH],
          ['a'.repeat(201), TITLE_LENGTH],
          ['Олуја', LATIN_ONLY],
          ['?!', NO_LETTERS],
        ],
      ],
      ['series', fields.seriesName, wrongName],
      ['publisher', fields.publisherName, wrongName],
      [
        'number',
        fields.number,
        [...notWhole, '10000', huge].map((text) => [text, NUMBER_RANGE]),
      ],
      [
        'year',
        fields.year,
        [...notWhole, '1899', '2101', huge].map((text) => [text, YEAR_RANGE]),
      ],
      [
        'pages',
        fields.pageCount,
        [...notWhole, '0', '5001', huge].map((text) => [
          text,
          PAGE_COUNT_RANGE,
        ]),
      ],
      [
        'author',
        fields.author(1),
        [
          ['a'.repeat(101), AUTHOR_NAME_LENGTH],
          ['Весна', LATIN_ONLY],
        ],
      ],
      ['role', fields.role(1), [['', ROLE_INVALID]]],
      [
        'work title',
        fields.workTitle,
        [
          ['a'.repeat(201), TITLE_LENGTH],
          ['Олуја', LATIN_ONLY],
        ],
      ],
      [
        'work year',
        fields.workYear,
        [
          ['1899', YEAR_RANGE],
          ['2101', YEAR_RANGE],
          ['19a9', YEAR_RANGE],
        ],
      ],
      [
        'description',
        fields.description,
        [
          ['a'.repeat(2001), DESCRIPTION_LENGTH],
          ['Опис', LATIN_ONLY],
        ],
      ],
    ];
    for (const [name, field, wrong] of cases) {
      const put = (text: string) =>
        name === 'role' ? field.selectOption(text) : field.fill(text);
      for (const [text, error] of wrong) {
        await test.step(`${name}: ${text.slice(0, 30)}`, async () => {
          const right = await field.inputValue();
          await put(text);
          await expectError(field, error);
          await expect(fields.save).toBeDisabled();
          await expect(fields.next).toBeDisabled();
          await put(right);
          await expectNoError(field);
          await expect(fields.save).toBeEnabled();
        });
      }
    }
  });

  test('table of fields: the limits, spaces and leading zeros are right', async ({
    page,
  }) => {
    const longTitle = `${named('Ø')} `.padEnd(200, 'š');
    for (const [title, number, year, pageCount, values] of [
      [longTitle, '9999', '2100', '5000', [9999, 2100, 5000]],
      [named('  Dva   razmaka '), '0', '1900', '1', [0, 1900, 1]],
      [named('Nule'), ' 007 ', ' 02020 ', '0096', [7, 2020, 96]],
    ] as const) {
      await fillNew(page, title, number);
      const fields = comic(page);
      await fields.year.fill(year);
      await fields.pageCount.fill(pageCount);
      await fields.description.fill(`${'b'.repeat(2000)}  `);
      const sent = await sentBy(page, fields.save);
      expect([sent.number, sent.year, sent.pageCount]).toEqual(values);
      await expectStrip(page, `niz-${id}-${values[0]}`);
      expect(
        await saved(page, title.trim().replaceAll(/ +/g, ' ')),
      ).toMatchObject({ number: values[0], year: values[1] });
    }
  });

  test('rule 8: what is filled before the page is ready counts', async ({
    page,
  }) => {
    const release = await holdRequests(page, '**/_next/static/**/*.js');
    await page.goto(NEW_PATH, { waitUntil: 'commit' });
    const fields = comic(page);
    await fields.title.fill(named('Oluja'));
    await fields.series.selectOption('new');
    await fields.number.fill('12a');
    await fields.author(1).fill(named('Vesna'));
    await fields.existingWork.check();
    await expect(fields.save).toBeDisabled();
    release();

    await expectError(fields.number, NUMBER_RANGE);
    await expect(fields.seriesName).toBeVisible();
    await expect(fields.search).toBeVisible();
    await expectError(fields.role(1), ROLE_INVALID);
    await fields.role(1).selectOption('WRITER');
    await fields.number.fill('12');
    await fields.newWork.check();
    await fields.series.selectOption(String(seriesId));
    await fields.save.click();
    await expectStrip(page, `niz-${id}-12`);
    expect(await saved(page, named('Oluja'))).toMatchObject({
      authors: [{ name: named('Vesna'), role: 'WRITER' }],
    });
  });

  for (const button of ['save', 'next'] as const) {
    test(`rule 8: a double click on "${button}" and Enter save once, and lock everything`, async ({
      page,
    }) => {
      await fillNew(page);
      const fields = comic(page);
      const { methods, release } = await holdWrites(page, EDITIONS);
      await fields[button].dblclick();
      await expect(fields.save).toBeDisabled();
      const open = await main(page)
        .locator('form')
        .locator('input, select, textarea, button')
        .evaluateAll((elements) =>
          elements
            .filter(
              (element) =>
                !element.matches(':disabled') &&
                !(element as HTMLInputElement).readOnly,
            )
            .map((element) => element.id || element.textContent),
        );
      expect(open).toEqual([]);
      await fields.title.press('Enter');
      release();
      if (button === 'save') {
        await expectStrip(page, `niz-${id}-7`);
      } else {
        await expect(fields.saved).toHaveText('Sačuvano. Sledeći je broj 8.');
        await expect(fields.title).toBeEditable();
      }
      expect(methods).toEqual(['POST']);
    });
  }

  test('rule 8: everything written stays after a broken answer', async ({
    page,
  }) => {
    await fillNew(page);
    const fields = comic(page);
    await fields.author(1).fill(named('Vesna'));
    await fields.role(1).selectOption('ARTIST');
    await fields.workTitle.fill(named('Izvor'));
    await fields.description.fill('Opis.');
    for (const [round, answer] of [
      { status: 500 },
      { status: 400, json: { errors: [{ code: 'NEW' }] } },
      // This field is not on the page, so nobody would see its error.
      {
        status: 409,
        json: { errors: [{ field: 'series.name', code: 'NAME_TAKEN' }] },
      },
      { status: 201, body: '' },
      'abort' as const,
    ].entries()) {
      await page.route(API, (route) =>
        answer === 'abort' ? route.abort() : route.fulfill(answer),
      );
      await fields.next.click();
      await expect(fields.alert).toHaveText(BROKEN);
      await expect(fields.saved).toHaveText('');
      await expect(fields.title).toHaveValue(named('Oluja'));
      await expect(fields.series).toHaveValue(String(seriesId));
      await expect(fields.number).toHaveValue('7');
      await expect(fields.author(1)).toHaveValue(named('Vesna'));
      await expect(fields.role(1)).toHaveValue('ARTIST');
      await expect(fields.workTitle).toHaveValue(named('Izvor'));
      await expect(fields.description).toHaveValue('Opis.');
      await fields.year.fill(String(2000 + round));
      await expect(fields.alert).toHaveText('');
      await page.unrouteAll();
    }
    await fields.save.click();
    await expectStrip(page, `niz-${id}-7`);
  });

  test('rule 9: saving survives an expired session and a lost role', async ({
    page,
    context,
  }) => {
    await fillNew(page);
    const { title, author, role, save, alert } = comic(page);
    await author(1).fill(named('Vesna'));
    await role(1).selectOption('WRITER');
    await page.request.post('/api/auth/sign-out');
    await save.click();
    await expect(alert).toHaveText(SIGNED_OUT);

    const tab = await context.newPage();
    await tab.goto('/prijava');
    await fillSignIn(tab, editor);
    await form(tab).signIn.click();
    await expectSignedIn(tab, editor.shelfName);
    setRole(editor, false);
    await save.click();
    await expect(alert).toHaveText(NOT_EDITOR);
    await expect(title).toHaveValue(named('Oluja'));
    await expect(author(1)).toHaveValue(named('Vesna'));

    setRole(editor, true);
    await save.click();
    await expectStrip(page, `niz-${id}-7`);
  });

  test('rule 9: the search for a story says why it found nothing, and recovers', async ({
    page,
  }) => {
    await addEdition(page, seriesId, named('Oluja'), { number: 1 });
    await page.goto(NEW_PATH);
    const { existingWork, search, works } = comic(page);
    const type = (text: string) => search.fill(named(text));
    await existingWork.check();
    await expect(works.first()).toBeVisible();

    await page.request.post('/api/auth/sign-out');
    await type('A');
    await expect(main(page).getByText(SIGNED_OUT_DELETING)).toBeVisible();
    await page.request.post('/api/auth/sign-in', {
      data: { email: editor.email, password: editor.password },
    });
    setRole(editor, false);
    await type('B');
    await expect(main(page).getByText(NOT_EDITOR)).toBeVisible();
    setRole(editor, true);
    await page.route(WORKS_API, (route) => route.fulfill({ status: 500 }));
    await type('C');
    await expect(main(page).getByText(BROKEN)).toBeVisible();
    await page.unrouteAll();
    await type('Oluja');
    await expect(works).toHaveCount(1);
    await expect(main(page).getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 8: the search for a story says when there is no internet', async ({
    page,
    context,
  }) => {
    await page.goto(NEW_PATH);
    const { existingWork, search, works } = comic(page);
    await existingWork.check();
    await expect(works.first()).toBeVisible();
    await context.setOffline(true);
    await search.fill(named('Oluja'));
    await expect(main(page).getByText(BROKEN)).toBeVisible({ timeout: 8000 });
  });

  test('rule 9: the comic was deleted in another tab', async ({ page }) => {
    const editionId = await addEdition(page, seriesId, named('Oluja'));
    await page.goto(`/admin/stripovi/${editionId}`);
    await removeEdition(page, editionId);
    const { title, save, alert, remove, yes } = comic(page);
    await title.fill(named('Kasno'));
    await save.click();
    await expect(alert).toHaveText(GONE);
    await remove.click();
    await yes.click();
    await expect(deletion(page).getByRole('alert')).toHaveText(GONE);
    await expect(title).toHaveValue(named('Kasno'));
  });

  test('rule 11: the publisher of a series is only shown, and a new one asks for both names', async ({
    page,
  }) => {
    await page.goto(NEW_PATH);
    const fields = comic(page);
    await expect(
      fields.series.locator(`option[value="${seriesId}"]`),
    ).toHaveText(`${named('Niz')} (${named('Kuća')})`);
    await expect(fields.publisher).toHaveCount(0);
    await fields.series.selectOption(String(seriesId));
    await expect(
      main(page).getByText(`Izdavač: ${named('Kuća')}`),
    ).toBeVisible();
    await expect(fields.seriesName).toHaveCount(0);

    await fields.title.fill(named('Oluja'));
    await fields.series.selectOption({ label: '+ Novi serijal…' });
    await expect(main(page).getByText(/^Izdavač: /)).toHaveCount(0);
    await expect(fields.publisherName).toHaveCount(0);
    await fields.seriesName.fill(named('Bura'));
    await expect(fields.save).toBeDisabled();
    await fields.publisher.selectOption({ label: '+ Novi izdavač…' });
    await expect(fields.save).toBeDisabled();
    await fields.publisher.selectOption('');
    await expectError(fields.publisher, PUBLISHER_REQUIRED);
    await fields.publisher.selectOption('new');
    await fields.publisherName.fill(named('Luka'));
    await fields.save.click();
    await expectStrip(page, `bura-${id}-oluja-${id}`);
    expect(await saved(page, named('Oluja'))).toMatchObject({
      series: { name: named('Bura'), publisher: { name: named('Luka') } },
    });
  });

  test('rules 11 and 14: a taken name stays an error until the name or the choice changes', async ({
    page,
  }) => {
    await page.goto(NEW_PATH);
    const fields = comic(page);
    await fields.title.fill(named('Oluja'));
    await fields.author(1).fill(named('Vesna'));
    await fields.role(1).selectOption('WRITER');
    await fields.series.selectOption('new');
    await fields.seriesName.fill(named('NIZ'));
    await fields.publisher.selectOption(String(publisherId));
    await fields.save.click();
    await expectError(fields.seriesName, NAME_TAKEN);
    await expect(fields.save).toBeDisabled();

    // Another publisher may have a series with that name.
    await fields.publisher.selectOption('new');
    await expectNoError(fields.seriesName);
    await fields.publisherName.fill(named('KUĆA'));
    await fields.save.click();
    await expectError(fields.publisherName, NAME_TAKEN);
    await expect(fields.save).toBeDisabled();

    await fields.publisher.selectOption(String(publisherId));
    await expect(fields.publisherName).toHaveCount(0);
    await expect(fields.save).toBeEnabled();
    await fields.publisher.selectOption('new');
    await expect(fields.publisherName).toHaveValue(named('KUĆA'));
    await expectNoError(fields.publisherName);
    await fields.save.click();
    await expectError(fields.publisherName, NAME_TAKEN);

    // Nothing from the refused forms was saved.
    expect(await ownNames(page, 'series')).toEqual([named('Niz')]);
    expect(await ownNames(page, 'publishers')).toEqual([named('Kuća')]);
    expect(await ownNames(page, 'authors')).toEqual([]);

    await fields.series.selectOption(String(seriesId));
    await expect(fields.save).toBeEnabled();
    const sent = await sentBy(page, fields.save);
    expect(sent.series).toEqual({ kind: 'existing', id: seriesId });
    await expectStrip(page, `niz-${id}-oluja-${id}`);
  });

  test('rules 11 and 14: what was chosen is deleted in the meantime', async ({
    page,
  }) => {
    const gonePublisher = await addPublisher(page, named('Nestala kuća'));
    const goneSeries = await addSeries(page, named('Nestali'), publisherId);
    const goneEdition = await addEdition(page, seriesId, named('Nestalo'));
    const goneWork = await workOf(page, goneEdition);
    await fillNew(page);
    const fields = comic(page);

    await fields.series.selectOption(String(goneSeries));
    await page.request.delete(`/api/admin/series/${goneSeries}`);
    await fields.save.click();
    await expectError(fields.series, CHOICE_GONE);
    await expect(fields.save).toBeDisabled();

    await fields.series.selectOption('new');
    await expectNoError(fields.series);
    await fields.seriesName.fill(named('Novi niz'));
    await fields.publisher.selectOption(String(gonePublisher));
    await page.request.delete(`/api/admin/publishers/${gonePublisher}`);
    await fields.save.click();
    await expectError(fields.publisher, CHOICE_GONE);
    await expect(fields.save).toBeDisabled();

    // Everything is new except the story, which fails last.
    await fields.publisher.selectOption('new');
    await fields.publisherName.fill(named('Nova kuća'));
    await fields.author(1).fill(named('Vesna'));
    await fields.role(1).selectOption('WRITER');
    await fields.existingWork.check();
    await fields.search.fill(named('Nestalo'));
    await expect(fields.works).toHaveCount(1);
    await fields.works.first().check();
    await removeEdition(page, goneEdition);
    const sent = await sentBy(page, fields.save);
    expect(sent.work).toEqual({ kind: 'existing', id: goneWork.id });
    await expect(main(page).getByText(CHOICE_GONE)).toBeVisible();
    await expect(fields.save).toBeDisabled();
    expect(await ownNames(page, 'series')).toEqual([named('Niz')]);
    expect(await ownNames(page, 'publishers')).toEqual([named('Kuća')]);
    expect(await ownNames(page, 'authors')).toEqual([]);

    await fields.newWork.check();
    await fields.save.click();
    await expectStrip(page, `novi-niz-${id}-7`);
  });

  test('rule 12: authors are suggested, found in any letter case, and empty rows are skipped', async ({
    page,
  }) => {
    await addAuthor(page, named('Žarko'));
    await fillNew(page);
    const { author, role, addAuthor: add, save } = comic(page);
    const suggestions = await author(1).getAttribute('list');
    await expect(
      page.locator(`#${suggestions} option`).filter({ hasText: id }),
    ).toHaveText([named('Žarko')]);

    for (let row = 2; row <= 5; row++) {
      await add.click();
      await expect(role(row)).toHaveValue('');
    }
    await author(2).fill(named('ŽARKO').toUpperCase());
    await role(2).selectOption({ label: 'Scenario' });
    // A role without a name is an empty row too.
    await role(3).selectOption({ label: 'Boja' });
    await author(4).fill(named('žarko'));
    await role(4).selectOption({ label: 'Crtež' });
    await author(5).fill('   ');
    await save.click();
    await expectStrip(page, `niz-${id}-7`);
    const { authors } = await saved(page, named('Oluja'));
    expect(authors).toHaveLength(2);
    expect(authors).toEqual(
      expect.arrayContaining([
        { name: named('Žarko'), role: 'WRITER' },
        { name: named('Žarko'), role: 'ARTIST' },
      ]),
    );
    expect(await ownNames(page, 'authors')).toEqual([named('Žarko')]);
  });

  test('rule 12: a repeated role is an error in its own row, also after rows are removed', async ({
    page,
  }) => {
    await fillNew(page);
    const { author, role, removeAuthor, addAuthor: add, save } = comic(page);
    const people = [
      [named('Ana'), 'WRITER'],
      [named('Vesna'), 'WRITER'],
      [named('Ana'), 'ARTIST'],
      [named('VESNA').toUpperCase(), 'WRITER'],
    ];
    for (const [index, [name, job]] of people.entries()) {
      if (index > 0) {
        await add.click();
        await expect(author(index + 1)).toBeFocused();
      }
      await author(index + 1).fill(name);
      await role(index + 1).selectOption(job);
    }
    await expectError(author(4), AUTHOR_REPEATED);
    await expectNoError(author(2));
    await expect(save).toBeDisabled();

    await removeAuthor(1).click();
    await expect(author(1)).toBeFocused();
    await expect(author(1)).toHaveValue(named('Vesna'));
    await expect(author(2)).toHaveValue(named('Ana'));
    await expect(role(2)).toHaveValue('ARTIST');
    await expectError(author(3), AUTHOR_REPEATED);
    await removeAuthor(1).click();
    await expect(page.getByText(AUTHOR_REPEATED)).toHaveCount(0);
    await expect(save).toBeEnabled();

    // The server counts rows from 0.
    await page.route(
      API,
      (route) =>
        route.fulfill({
          status: 400,
          json: { errors: [{ field: 'authors.1.name', code: 'LATIN_ONLY' }] },
        }),
      { times: 1 },
    );
    await save.click();
    await expectError(author(2), LATIN_ONLY);
    await removeAuthor(1).click();
    await expectError(author(1), LATIN_ONLY);
    await expect(save).toBeDisabled();
    await author(1).fill(named('Vesna'));
    await expectNoError(author(1));
    await add.click();
    await author(2).fill(named('Zoran'));
    await role(2).selectOption('COLORIST');
    const sent = await sentBy(page, save);
    expect(sent.authors).toEqual([
      { name: named('Vesna'), role: 'WRITER' },
      { name: named('Zoran'), role: 'COLORIST' },
    ]);
    await expectStrip(page, `niz-${id}-7`);
  });

  test('table of fields: no more than 20 authors', async ({ page }) => {
    test.slow();
    await fillNew(page);
    const { author, role, removeAuthor, addAuthor: add, save } = comic(page);
    const person = (row: number) => named(`Osoba ${row + 10}`);
    for (let row = 1; row <= 21; row++) {
      if (row > 1) {
        await add.click();
      }
      await author(row).fill(person(row));
      await role(row).selectOption('ARTIST');
    }
    await expect(page.getByText(AUTHORS_COUNT)).toBeVisible();
    await expect(save).toBeDisabled();
    await removeAuthor(10).click();
    await expect(page.getByText(AUTHORS_COUNT)).toHaveCount(0);
    await expect(author(10)).toHaveValue(person(11));
    await save.click();
    await expectStrip(page, `niz-${id}-7`);
    const { authors } = await saved(page, named('Oluja'));
    expect((authors as { name: string }[]).map(({ name }) => name)).toEqual(
      Array.from({ length: 21 }, (_, i) => person(i + 1)).filter(
        (name) => name !== person(10),
      ),
    );
  });

  test('rules 13 and 29: a story is found by its title, its comics and their series', async ({
    page,
  }) => {
    const storyEdition = await addEdition(page, seriesId, named('Čuvar'), {
      number: 3,
      work: {
        kind: 'new',
        title: named('Šuma'),
        year: 1987,
        description: null,
      },
    });
    const story = await workOf(page, storyEdition);
    await fillNew(page);
    const { existingWork, search, works, save, alert } = comic(page);
    await existingWork.check();
    await expect(save).toBeDisabled();
    const result = main(page)
      .locator('label')
      .filter({ hasText: named('Šuma') });
    for (const text of ['šUMA', 'Suma', 'čuvar', 'NIZ']) {
      // Until the answer comes, the page still shows the story found before.
      const answer = page.waitForResponse(
        (response) =>
          new URL(response.url()).searchParams.get('q') === named(text),
      );
      await search.fill(named(text));
      await answer;
      await expect(works).toHaveCount(1);
      await expect(result).toHaveText(
        `${named('Šuma')}, 1987.${named('Niz')}, broj 3`,
      );
    }
    await search.fill(named('Sumar'));
    await expect(main(page).getByText(NO_WORKS)).toBeVisible();
    await expect(works).toHaveCount(0);
    await expect(main(page).getByText(WORK_REQUIRED)).toBeVisible();
    await expect(save).toBeDisabled();

    await search.fill(named('Šuma'));
    await works.first().check();
    await expect(main(page).getByText(WORK_REQUIRED)).toHaveCount(0);
    await expect(save).toBeEnabled();
    const { methods } = await holdWrites(page, EDITIONS);
    await search.press('Enter');
    // The chosen story stays, also when a new search does not find it.
    await search.fill(named('Nema'));
    await expect(main(page).getByText(NO_WORKS)).toBeVisible();
    await expect(works).toHaveCount(1);
    await expect(works.first()).toBeChecked();
    await search.press('Enter');
    await expect(alert).toHaveText('');
    expect(methods).toEqual([]);
    await page.unrouteAll({ behavior: 'ignoreErrors' });

    const sent = await sentBy(page, save);
    expect(sent.work).toEqual({ kind: 'existing', id: story.id });
    await expectStrip(page, `niz-${id}-7`);
    const edition = await saved(page, named('Oluja'));
    expect(edition.work).toMatchObject({ id: story.id, editionCount: 2 });
  });

  test('rule 13: a late answer to an old search does not replace the new one', async ({
    page,
  }) => {
    for (const title of ['Prva', 'Druga']) {
      await addEdition(page, seriesId, named(title));
    }
    await page.goto(NEW_PATH);
    const { existingWork, search, works } = comic(page);
    await existingWork.check();
    await expect(works.first()).toBeVisible();
    const searches: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/api/admin/works')) {
        searches.push(new URL(request.url()).searchParams.get('q') ?? '');
      }
    });
    const release = await holdRequests(page, '**/api/admin/works?q=Prva*');
    const asked = page.waitForRequest('**/api/admin/works?q=Prva*');
    await search.pressSequentially(named('Prva'), { delay: 10 });
    await asked;
    await search.fill(named('Druga'));
    const second = main(page).getByRole('radio', { name: named('Druga') });
    await expect(second).toBeVisible();
    await expect(works).toHaveCount(1);
    const late = page.waitForResponse('**/api/admin/works?q=Prva*');
    release();
    await late.catch(() => {});
    await expect(works).toHaveCount(1);
    await expect(second).toBeVisible();
    // Not one request for every letter.
    expect(searches.length).toBeLessThan(named('Prva').length);
  });

  test('rules 13 and 17: each kind of story keeps its own texts, and only the chosen one is sent', async ({
    page,
  }) => {
    const editionId = await addEdition(page, seriesId, named('Oluja'), {
      number: 7,
      work: {
        kind: 'new',
        title: named('Izvor'),
        year: 1990,
        description: 'Prvi red.\nDrugi red.',
      },
    });
    const otherWork = await workOf(
      page,
      await addEdition(page, seriesId, named('Druga')),
    );
    const { id: workId } = await workOf(page, editionId);
    await page.goto(`/admin/stripovi/${editionId}`);
    const fields = comic(page);
    await expect(fields.currentWork).toBeChecked();
    await expect(fields.workTitle).toHaveValue(named('Izvor'));
    await fields.workTitle.fill('');
    await expectError(fields.workTitle, TITLE_LENGTH);
    await expect(fields.save).toBeDisabled();

    // The wrong text belongs to the other kind, so it must not stand in the way.
    await fields.newWork.check();
    await expect(fields.workTitle).toHaveValue('');
    await expect(fields.workYear).toHaveValue('');
    await expect(fields.description).toHaveValue('');
    await expectNoError(fields.workTitle);
    await expect(fields.save).toBeEnabled();
    await fields.workTitle.fill(named('Novo'));
    await fields.workYear.fill('2001');

    await fields.existingWork.check();
    await expect(fields.save).toBeDisabled();
    await fields.search.fill(named('Druga'));
    await expect(fields.works).toHaveCount(1);
    await fields.works.first().check();
    await expect(fields.save).toBeEnabled();

    await fields.currentWork.check();
    await expectError(fields.workTitle, TITLE_LENGTH);
    await expect(fields.description).toHaveValue('Prvi red.\nDrugi red.');
    await fields.workTitle.fill(named('Ispravljeno'));

    await fields.existingWork.check();
    const chosen = main(page).getByRole('radio', { name: named('Druga') });
    await expect(chosen).toBeChecked();
    await fields.newWork.check();
    await expect(fields.workTitle).toHaveValue(named('Novo'));
    await expect(fields.workYear).toHaveValue('2001');

    await page.route(API, (route) => route.fulfill({ status: 500 }));
    const works = [
      [
        fields.newWork,
        {
          kind: 'new',
          title: named('Novo'),
          year: 2001,
          description: null,
        },
      ],
      [fields.existingWork, { kind: 'existing', id: otherWork.id }],
      [
        fields.currentWork,
        {
          kind: 'current',
          id: workId,
          title: named('Ispravljeno'),
          year: 1990,
          description: 'Prvi red.\nDrugi red.',
        },
      ],
    ] as const;
    for (const [kind, work] of works) {
      await kind.check();
      expect((await sentBy(page, fields.save)).work).toEqual(work);
      await expect(fields.alert).toHaveText(BROKEN);
    }
  });

  test('rule 13: an empty title is copied once, and the two titles are then independent', async ({
    page,
  }) => {
    await fillNew(page);
    await comic(page).save.click();
    await expectStrip(page, `niz-${id}-7`);
    await page.getByRole('link', { name: 'Izmeni strip' }).click();
    await expect(comic(page).workTitle).toHaveValue(named('Oluja'));
    await comic(page).title.fill(named('Bura'));
    await comic(page).save.click();
    await expectStrip(page, `niz-${id}-7`);
    expect(await saved(page, named('Bura'))).toMatchObject({
      work: { title: named('Oluja') },
    });
  });

  test('rule 15: the same comic is refused, with a link to the first one', async ({
    page,
  }) => {
    const otherSeries = await addSeries(page, named('Drugi niz'), publisherId);
    await addEdition(page, seriesId, named('Prva'), { number: 7 });
    await addEdition(page, seriesId, named('Žuta'));
    for (const [title, number, slug, newNumber] of [
      [named('Oluja'), '7', `niz-${id}-7`, '8'],
      [named('ŽUTA').toUpperCase(), '', `niz-${id}-zuta-${id}`, '9'],
    ]) {
      await fillNew(page, title, number);
      const fields = comic(page);
      await fields.save.click();
      await expect(fields.alert).toHaveText(
        `${EDITION_EXISTS} Otvori taj strip`,
      );
      const link = page.getByRole('link', { name: 'Otvori taj strip' });
      await expect(link).toHaveAttribute('href', `/strip/${slug}`);
      await fields.number.fill(newNumber);
      await expect(fields.alert).toHaveText('');
      await fields.save.click();
      await expectStrip(page, `niz-${id}-${newNumber}`);
    }
    await fillNew(page, named('Treća'));
    await comic(page).save.click();
    await page.getByRole('link', { name: 'Otvori taj strip' }).click();
    await expectStrip(page, `niz-${id}-7`);
    // In another series the number is free.
    await fillNew(page, named('Treća'));
    await comic(page).series.selectOption(String(otherSeries));
    await comic(page).save.click();
    await expectStrip(page, `drugi-niz-${id}-7`);
  });

  test('rule 16: the next issue keeps the series, the authors, the year and the pages', async ({
    page,
  }) => {
    await fillNew(page);
    const fields = comic(page);
    await fields.series.selectOption('new');
    await fields.seriesName.fill(named('Bura'));
    await fields.publisher.selectOption('new');
    await fields.publisherName.fill(named('Luka'));
    await fields.year.fill('2020');
    await fields.pageCount.fill('96');
    await fields.author(1).fill(named('Ana'));
    await fields.role(1).selectOption('WRITER');
    await fields.addAuthor.click();
    await fields.addAuthor.click();
    await fields.author(3).fill(named('Vesna'));
    await fields.role(3).selectOption('COLORIST');
    await fields.workTitle.fill(named('Izvor'));
    await fields.workYear.fill('1990');
    await fields.description.fill('Opis.');
    await fields.next.click();

    const expectNext = async (number: number) => {
      await expect(fields.saved).toHaveText(
        `Sačuvano. Sledeći je broj ${number}.`,
      );
      await expect(page).toHaveURL(NEW_PATH);
      await expect(fields.title).toBeFocused();
      for (const field of [
        fields.title,
        fields.workTitle,
        fields.workYear,
        fields.description,
      ]) {
        await expect(field).toHaveValue('');
        await expectNoError(field);
      }
      await expect(fields.newWork).toBeChecked();
      await expect(fields.number).toHaveValue(String(number));
      await expect(fields.year).toHaveValue('2020');
      await expect(fields.pageCount).toHaveValue('96');
      await expect(fields.series.locator('option:checked')).toHaveText(
        `${named('Bura')} (${named('Luka')})`,
      );
      await expect(fields.seriesName).toHaveCount(0);
      await expect(fields.author(1)).toHaveValue(named('Ana'));
      await expect(fields.role(1)).toHaveValue('WRITER');
      await expect(fields.author(2)).toHaveValue(named('Vesna'));
      await expect(fields.role(2)).toHaveValue('COLORIST');
      await expect(fields.author(3)).toHaveCount(0);
      await expect(fields.save).toBeDisabled();
      await expect(fields.next).toBeDisabled();
    };
    await expectNext(8);
    // What was made a moment ago is offered too, once.
    await fields.series.selectOption('new');
    await expect(
      fields.publisher.locator('option').filter({ hasText: named('Luka') }),
    ).toHaveCount(1);
    await expect(
      page.locator('#author-names option').filter({ hasText: id }),
    ).toHaveText([named('Ana'), named('Vesna')]);
    await fields.series.selectOption({
      label: `${named('Bura')} (${named('Luka')})`,
    });
    await expect(fields.saved).toHaveText('');

    // A mistake in between changes nothing.
    await fields.title.fill(named('Osma'));
    await fields.number.fill('7');
    await fields.next.click();
    await expect(fields.alert).toContainText(EDITION_EXISTS);
    await expect(fields.title).toHaveValue(named('Osma'));
    await fields.number.fill('8');
    await fields.existingWork.check();
    await fields.search.fill(named('Izvor'));
    await expect(fields.works).toHaveCount(1);
    await fields.works.first().check();
    await fields.next.click();
    await expectNext(9);
    await fields.title.fill(named('Deveta'));
    await fields.save.click();
    await expectStrip(page, `bura-${id}-9`);

    expect(await saved(page, named('Osma'))).toMatchObject({
      number: 8,
      year: 2020,
      pageCount: 96,
      authors: [{ name: named('Ana') }, { name: named('Vesna') }],
      work: { title: named('Izvor'), editionCount: 2 },
    });
    expect(await saved(page, named('Deveta'))).toMatchObject({
      number: 9,
      work: { title: named('Deveta'), year: null, description: null },
    });
    expect(await ownNames(page, 'series')).toHaveLength(2);
    expect(await ownNames(page, 'publishers')).toHaveLength(2);
  });

  test('rule 16: there is no next issue without a number and after 9999', async ({
    page,
  }) => {
    await fillNew(page, named('Oluja'), '');
    const { title, number, save, next, saved: message } = comic(page);
    await expect(save).toBeEnabled();
    await expect(next).toBeDisabled();
    await number.fill('9999');
    await expect(save).toBeEnabled();
    await expect(next).toBeDisabled();
    await number.fill('9998');
    await next.click();
    await expect(message).toHaveText('Sačuvano. Sledeći je broj 9999.');
    await title.fill(named('Poslednja'));
    await expect(save).toBeEnabled();
    await expect(next).toBeDisabled();
    // Enter is the main button, so it opens the page of the comic.
    await title.press('Enter');
    await expectStrip(page, `niz-${id}-9999`);

    await fillNew(page, named('Nulta'), '0');
    await next.click();
    await expect(message).toHaveText('Sačuvano. Sledeći je broj 1.');
  });

  test('rule 17: the form for changing shows everything, saves it and can be cancelled', async ({
    page,
  }) => {
    const editionId = await addEdition(page, seriesId, named('Oluja'), {
      number: 7,
      year: 2020,
      pageCount: 96,
      authors: [
        { name: named('Ana'), role: 'WRITER' },
        { name: named('Vesna'), role: 'COLORIST' },
      ],
      work: {
        kind: 'new',
        title: named('Izvor'),
        year: 1990,
        description: 'Prvi.\n\nDrugi.',
      },
    });
    const before = await read(page, EDITIONS, editionId);
    await page.goto(`/admin/stripovi/${editionId}`);
    const fields = comic(page);
    for (const [field, value] of [
      [fields.title, named('Oluja')],
      [fields.series, String(seriesId)],
      [fields.number, '7'],
      [fields.year, '2020'],
      [fields.pageCount, '96'],
      [fields.author(1), named('Ana')],
      [fields.role(1), 'WRITER'],
      [fields.author(2), named('Vesna')],
      [fields.role(2), 'COLORIST'],
      [fields.workTitle, named('Izvor')],
      [fields.workYear, '1990'],
      [fields.description, 'Prvi.\n\nDrugi.'],
    ] as const) {
      await expect(field).toHaveValue(value);
    }
    await expect(fields.next).toHaveCount(0);
    await expect(fields.save).toBeEnabled();
    await fields.save.click();
    await expectStrip(page, `niz-${id}-7`);
    expect(await read(page, EDITIONS, editionId)).toEqual(before);

    await page.goto(`/admin/stripovi/${editionId}`);
    await fields.title.fill(named('Odbačen'));
    await fields.cancel.click();
    await expect(page).toHaveURL('/admin');
    await expect(ownRow(page, named('Oluja'))).toHaveCount(1);

    await page.goto(`/admin/stripovi/${editionId}`);
    for (const field of [
      fields.number,
      fields.year,
      fields.pageCount,
      fields.workYear,
      fields.description,
    ]) {
      await field.fill('');
    }
    await fields.removeAuthor(1).click();
    await fields.removeAuthor(1).click();
    await fields.save.click();
    await expectStrip(page, `niz-${id}-7`);
    expect(await read(page, EDITIONS, editionId)).toMatchObject({
      title: named('Oluja'),
      number: null,
      year: null,
      pageCount: null,
      authors: [],
      work: { title: named('Izvor'), year: null, description: null },
    });
  });

  test('rule 17: the back button opens the form with what is saved now', async ({
    page,
  }) => {
    await fillNew(page);
    const fields = comic(page);
    await fields.role(1).selectOption('WRITER');
    await fields.save.click();
    await expectStrip(page, `niz-${id}-7`);
    await page.goBack();
    await expectTitle(page, 'Novi strip');
    await expect(fields.title).toHaveValue('');
    await expect(fields.number).toHaveValue('');
    await expect(fields.save).toBeDisabled();

    const { id: editionId } = await saved(page, named('Oluja'));
    await page.goto(`/admin/stripovi/${editionId as number}`);
    await fields.title.fill(named('Bura'));
    await fields.newWork.check();
    await fields.workTitle.fill(named('Novo'));
    await fields.description.fill('Nov opis.');
    await fields.save.click();
    await expectStrip(page, `niz-${id}-7`);
    await page.goBack();
    await expectTitle(page, named('Bura'));
    await expect(fields.title).toHaveValue(named('Bura'));
    // The browser must not bring back the choice from before saving.
    await expect(fields.newWork).not.toBeChecked();
    await expect(fields.currentWork).toBeChecked();
    await expect(fields.workTitle).toHaveValue(named('Novo'));
    await expect(fields.description).toHaveValue('Nov opis.');
  });

  test('rule 18: a change of a story with more editions is announced, and reaches them all', async ({
    page,
  }) => {
    const first = await addEdition(page, seriesId, named('Prva'));
    const { id: workId } = await workOf(page, first);
    const warning = main(page).getByText(/^Broj izdanja ove priče/);
    await page.goto(`/admin/stripovi/${first}`);
    await expect(comic(page).currentWork).toBeChecked();
    await expect(warning).toHaveCount(0);

    const second = await addEdition(page, seriesId, named('Druga'), {
      work: { kind: 'existing', id: workId },
    });
    await page.goto(`/admin/stripovi/${first}`);
    await expect(warning).toHaveText(
      'Broj izdanja ove priče: 2. Izmena naslova dela, godine ili opisa važi za sva.',
    );
    await comic(page).newWork.check();
    await expect(warning).toHaveCount(0);
    await comic(page).currentWork.check();
    await comic(page).workTitle.fill(named('Zajednička'));
    await comic(page).workYear.fill('1999');
    await comic(page).description.fill('Zajednički opis.');
    await comic(page).save.click();
    await expectStrip(page, `niz-${id}-prva-${id}`);
    expect(await workOf(page, second)).toEqual({
      id: workId,
      title: named('Zajednička'),
      year: 1999,
      description: 'Zajednički opis.',
      editionCount: 2,
    });
  });

  test('rule 19: the old story goes away with its last edition, unless it has ratings', async ({
    page,
  }) => {
    const target = await workOf(
      page,
      await addEdition(page, seriesId, named('Cilj')),
    );
    const rated = await addEdition(page, seriesId, named('Ocenjena'));
    const plain = await addEdition(page, seriesId, named('Obična'));
    rate((await workOf(page, rated)).id);
    const fields = comic(page);
    const chooseTarget = async () => {
      await fields.existingWork.check();
      await fields.search.fill(named('Cilj'));
      await expect(fields.works).toHaveCount(1);
      await fields.works.first().check();
      await fields.save.click();
    };
    await page.goto(`/admin/stripovi/${plain}`);
    await chooseTarget();
    await expectStrip(page, `niz-${id}-obicna-${id}`);
    expect((await workOf(page, plain)).id).toBe(target.id);
    expect(
      (await list<{ title: string }[]>(page, `works?q=${id}`))
        .map(({ title }) => title)
        .toSorted(),
    ).toEqual([named('Cilj'), named('Ocenjena')]);

    await page.goto(`/admin/stripovi/${rated}`);
    await chooseTarget();
    const reason = main(page).getByText(WORK_RATED);
    await expect(reason).toBeVisible();
    await expect(fields.alert).toHaveText('');
    await expect(fields.save).toBeDisabled();
    await fields.newWork.check();
    await expect(reason).toHaveCount(0);
    await fields.save.click();
    await expect(reason).toBeVisible();
    await fields.currentWork.check();
    await expect(reason).toHaveCount(0);
    await fields.save.click();
    await expectStrip(page, `niz-${id}-ocenjena-${id}`);
    expect((await workOf(page, rated)).title).toBe(named('Ocenjena'));
  });

  test('rule 20: the last save wins, but a form with another story is refused', async ({
    page,
  }) => {
    const target = await workOf(
      page,
      await addEdition(page, seriesId, named('Cilj')),
    );
    const editionId = await addEdition(page, seriesId, named('Oluja'), {
      number: 7,
    });
    const { id: workId } = await workOf(page, editionId);
    const theirs = {
      title: named('Tuđa'),
      number: 7,
      year: 2001,
      pageCount: null,
      series: { kind: 'existing', id: seriesId },
      authors: [],
    };
    await page.goto(`/admin/stripovi/${editionId}`);
    const { pageCount, title, workTitle, save, alert, newWork } = comic(page);
    await change(page, editionId, {
      ...theirs,
      work: { kind: 'current', id: workId, title: named('Tuđe'), year: 1950 },
    });
    await pageCount.fill('50');
    await save.click();
    await expectStrip(page, `niz-${id}-7`);
    expect(await read(page, EDITIONS, editionId)).toMatchObject({
      title: named('Oluja'),
      year: null,
      pageCount: 50,
      work: { title: named('Oluja'), year: null },
    });

    await page.goto(`/admin/stripovi/${editionId}`);
    await title.fill(named('Kasna'));
    await workTitle.fill(named('Pogrešno'));
    await change(page, editionId, {
      ...theirs,
      work: { kind: 'existing', id: target.id },
    });
    await save.click();
    await expect(alert).toHaveText(WORK_CHANGED);
    await expect(title).toHaveValue(named('Kasna'));
    expect((await workOf(page, editionId)).title).toBe(named('Cilj'));
    // Only correcting the old story is refused.
    await newWork.check();
    await save.click();
    await expectStrip(page, `niz-${id}-7`);
    expect((await read(page, EDITIONS, editionId)).title).toBe(named('Kasna'));
  });

  test('rules 26 and 27: a comic on a shelf or with ratings stays, and the story goes with the last one', async ({
    page,
  }) => {
    const first = await addEdition(page, seriesId, named('Prva'), {
      number: 7,
    });
    const { id: workId } = await workOf(page, first);
    const second = await addEdition(page, seriesId, named('Druga'), {
      work: { kind: 'existing', id: workId },
    });
    runSql(
      `INSERT INTO "ShelfItem" ("shelf", "userId", "editionId")
       SELECT 'OWNED', "id", ${first} FROM "User" WHERE "email" = '${editor.email}';`,
    );
    rate(workId);
    const { remove, yes } = comic(page);
    const expectRefused = async (reason: string) => {
      await remove.click();
      await expect(
        page.getByRole('group', {
          name: `Obrisati strip „${named('Prva')}“? Ovo ne može da se vrati.`,
        }),
      ).toBeFocused();
      await yes.click();
      await expect(deletion(page).getByRole('alert')).toHaveText(reason);
      await expect(remove).toBeFocused();
    };
    await page.goto(`/admin/stripovi/${first}`);
    await expectRefused(ON_SHELF);
    runSql(`DELETE FROM "ShelfItem" WHERE "editionId" = ${first};`);

    // The story still has the first edition, so the second one can go.
    await page.goto(`/admin/stripovi/${second}`);
    await remove.click();
    await yes.click();
    await expect(page).toHaveURL('/admin');

    await page.goto(`/admin/stripovi/${first}`);
    await expectRefused(WORK_RATED);
    runSql(`DELETE FROM "Rating" WHERE "workId" = ${workId};`);
    await remove.click();
    await yes.click();
    await expect(page).toHaveURL('/admin');
    await expectTitle(page, 'Stripovi');
    await expect(ownRow(page, id)).toHaveCount(0);
    expect(await list(page, `works?q=${id}`)).toEqual([]);
    await page.goBack();
    await expectTitle(page, 'Nema te stranice');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('rule 8: one long word does not widen the form', async ({ page }) => {
      const word = `${'Najnesrazmernodugackijiizmisljeninaslov'.repeat(3).slice(0, 92)}${id}`;
      const longSeries = await addSeries(
        page,
        word,
        await addPublisher(page, word),
      );
      const editionId = await addEdition(page, longSeries, word, {
        number: 7,
        authors: [{ name: word, role: 'WRITER' }],
        work: { kind: 'new', title: word, year: 1990, description: word },
      });
      const fields = comic(page);
      await page.goto(NEW_PATH);
      await fields.series.selectOption('new');
      await fields.publisher.selectOption('new');
      await fields.title.fill('?');
      await fields.seriesName.fill('?');
      await fields.author(1).fill(word);
      await expectError(fields.role(1), ROLE_INVALID);
      await expectFits(page);

      await page.goto(`/admin/stripovi/${editionId}`);
      await expectFits(page);
      await fields.existingWork.check();
      await fields.search.fill(word);
      await expect(fields.works).toHaveCount(1);
      await expectFits(page);
      await fields.newWork.check();
      await addEdition(page, longSeries, named('Osma'), { number: 8 });
      await fields.number.fill('8');
      await fields.save.click();
      await expect(fields.alert).toContainText(EDITION_EXISTS);
      await expectFits(page);
      await fields.remove.click();
      await expect(fields.yes).toBeVisible();
      await expectFits(page);

      await page.goto(`/strip/${word.toLowerCase()}-7`);
      const link = main(page).getByRole('link', { name: 'Izmeni strip' });
      expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await expectNoSidewaysScroll(page);
    });

    test('rule 8: the keyboard is enough, and the focus follows the authors', async ({
      page,
    }) => {
      // Without a space, which would open the list.
      await addSeries(page, id, publisherId);
      await addEdition(page, seriesId, named('Delo'));
      await page.goto(NEW_PATH);
      const fields = comic(page);
      const press = (key: string) => page.keyboard.press(key);
      const type = (text: string) => page.keyboard.type(text);
      await tabTo(fields.title);
      await type(named('Oluja'));
      await press('Tab');
      await expect(fields.series).toBeFocused();
      await type(id);
      await expect(fields.series.locator('option:checked')).toContainText(id);
      await press('Tab');
      await expect(fields.number).toBeFocused();
      await type('7');

      await tabTo(fields.removeAuthor(1));
      await press('Enter');
      await expect(fields.author(1)).toHaveCount(0);
      await expect(fields.addAuthor).toBeFocused();
      for (const [index, name] of ['Ana', 'Vesna', 'Zoran'].entries()) {
        await tabTo(fields.addAuthor);
        await press('Enter');
        await expect(fields.author(index + 1)).toBeFocused();
        await type(named(name));
        await press('Escape');
        await press('Tab');
        await expect(fields.role(index + 1)).toBeFocused();
        await type('S');
        await expect(fields.role(index + 1)).toHaveValue('WRITER');
      }
      await fields.removeAuthor(2).focus();
      await press('Space');
      await expect(fields.author(2)).toBeFocused();
      await expect(fields.author(2)).toHaveValue(named('Zoran'));
      await tabTo(fields.removeAuthor(2));
      await press('Enter');
      await expect(fields.author(1)).toBeFocused();

      await tabTo(fields.newWork);
      await press('ArrowRight');
      await expect(fields.existingWork).toBeChecked();
      await press('Tab');
      await expect(fields.search).toBeFocused();
      await type(named('Delo'));
      await expect(fields.works).toHaveCount(1);
      await press('Tab');
      await press('Space');
      await expect(fields.works.first()).toBeChecked();
      await tabTo(fields.next);
      await press('Enter');
      await expect(fields.title).toBeFocused();
      await type(named('Bura'));
      await press('Enter');
      await expectStrip(page, `${id}-8`);
    });
  });
});
