import { expect, type Page, test } from '@playwright/test';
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
  deleteRecords,
  expectTitle,
  main,
  newRecordId,
  rowNames,
} from './admin';
import { runSql } from './database';

const NAME_LENGTH = 'Naziv ima od 1 do 100 znakova.';
const AUTHOR_NAME_LENGTH = 'Ime ima od 1 do 100 znakova.';
const NAME_TAKEN = 'To već postoji u katalogu.';
const NO_LETTERS = 'Upiši bar jedno slovo ili cifru.';
const LATIN_ONLY = 'Koristi latinicu.';
const PUBLISHER_REQUIRED = 'Izaberi izdavača.';
const ALT_NAMES = 'Najviše 10 naziva, svaki do 100 znakova.';
const DESCRIPTION_LENGTH = 'Opis ima najviše 2000 znakova.';
const WEBSITE_INVALID = 'Upiši celu adresu, npr. https://primer.rs';
const CHOICE_GONE = 'To je u međuvremenu obrisano. Izaberi drugo.';
const SIGNED_OUT =
  'Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.';
const SIGNED_OUT_DELETING =
  'Prijava je istekla. Prijavi se u novoj kartici, pa probaj ponovo.';
const NOT_EDITOR = 'Više nemaš pravo da menjaš katalog.';
const GONE = 'Ovo je u međuvremenu obrisano.';

const SERIES = {
  api: 'series',
  path: '/admin/serijali',
  list: 'Serijali',
  newOne: 'Novi serijal',
  one: 'serijal',
  editTitle: 'Izmena serijala',
};
type Kind = typeof SERIES;
const PUBLISHERS: Kind = {
  api: 'publishers',
  path: '/admin/izdavaci',
  list: 'Izdavači',
  newOne: 'Novi izdavač',
  one: 'izdavača',
  editTitle: 'Izmena izdavača',
};
const AUTHORS: Kind = {
  api: 'authors',
  path: '/admin/autori',
  list: 'Autori',
  newOne: 'Novi autor',
  one: 'autora',
  editTitle: 'Izmena autora',
};
const KINDS = [SERIES, PUBLISHERS, AUTHORS];

const record = (page: Page) => ({
  name: page.getByLabel(/^(Naziv|Ime)/),
  publisher: page.getByLabel(/^Izdavač/),
  finished: page.getByLabel('Serijal je završen'),
  altNames: page.getByLabel('Drugi nazivi'),
  website: page.getByLabel('Sajt'),
  description: page.getByLabel('Opis'),
  save: page.getByRole('button', { name: /^Sačuvaj/ }),
  cancel: page.getByRole('link', { name: 'Odustani' }),
  remove: page.getByRole('button', { name: /^Obriši/ }),
  yes: page.getByRole('button', { name: 'Da, obriši' }),
  no: page.getByRole('button', { name: 'Ne briši' }),
});

const deletion = (page: Page) => page.getByRole('region', { name: 'Brisanje' });
const formAlert = (page: Page) => page.locator('form').getByRole('alert');
const ownRow = (page: Page, name: string) =>
  rowNames(page).filter({ hasText: name });

async function expectSaved(page: Page, { path, list }: Kind, name: string) {
  await expect(page).toHaveURL(path);
  await expectTitle(page, list);
  await expect(ownRow(page, name)).toHaveText([name]);
  // Rule 17: the list says nothing about saving.
  await expect(main(page).getByRole('alert')).toHaveCount(0);
}

async function read(page: Page, { api }: Kind, id: number) {
  const response = await page.request.get(`/api/admin/${api}/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Record<string, unknown>;
}

const setRole = ({ email }: NewAccount, isEditor: boolean) =>
  runSql(
    `UPDATE "User" SET "isEditor" = ${isEditor} WHERE "email" = '${email}';`,
  );

/** Remembers the method of every write, and keeps them waiting for `release`. */
async function holdWrites(page: Page, { api }: Kind) {
  const methods: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes(`/api/admin/${api}`)) {
      methods.push(request.method());
    }
  });
  const release = await holdRequests(page, `**/api/admin/${api}**`);
  return { methods, release };
}

test('rule 4: a visitor on a form signs in and returns to it', async ({
  page,
  request,
}) => {
  const editor = await createEditor(request);
  for (const { path } of KINDS) {
    for (const end of ['1', 'nema', 'novi']) {
      await page.goto(`${path}/${end}`);
      await expect(page).toHaveURL(
        `/prijava?nazad=${encodeURIComponent(`${path}/${end}`)}`,
      );
    }
  }
  await fillSignIn(page, editor);
  await form(page).signIn.click();

  await expect(page).toHaveURL('/admin/autori/novi');
  await expectTitle(page, 'Novi autor');
});

test('rule 4: an ordinary user goes from every form to the home page', async ({
  page,
}) => {
  const { shelfName } = await createAccount(page.request);
  for (const { path } of KINDS) {
    for (const end of ['novi', '1', '999999999', 'nema']) {
      await page.goto(`${path}/${end}`);
      await expect(page, `${path}/${end}`).toHaveURL('/');
      await expectSignedIn(page, shelfName);
    }
  }
});

test('rule 4: an id that is missing or broken has no page', async ({
  page,
}) => {
  test.slow();
  await createEditor(page.request);
  for (const { path } of KINDS) {
    for (const id of [
      '999999999',
      '0',
      '-1',
      '1.5',
      '01',
      '1e3',
      '+1',
      '%201',
      'nema',
      '2147483648',
      '9'.repeat(400),
      '1%00',
      '1%2F..',
      '%D9%A1',
      '100%',
      "1'",
      'novi/1',
    ]) {
      await test.step(`${path}/${id.slice(0, 20)}`, async () => {
        const response = await page.goto(`${path}/${id}`);
        expect(response?.status()).toBe(404);
        await expectTitle(page, 'Nema te stranice');
        await expect(page).toHaveTitle('Nema te stranice | Stripoteka');
      });
    }
  }
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('rule 8: a form sends nothing', async ({ page }) => {
    await createEditor(page.request);
    for (const { path } of KINDS) {
      await page.goto(`${path}/novi`);
      const { name, save } = record(page);
      await name.fill('Oluja');
      await expect(save).toBeDisabled();
      await name.press('Enter');
      await expect(page).toHaveURL(`${path}/novi`);
      await expect(name).toHaveValue('Oluja');
    }
  });
});

test.describe('with records', () => {
  let id: string;
  let editor: NewAccount;
  const named = (word: string) => `${word} ${id}`;

  test.beforeEach(async ({ page }) => {
    id = newRecordId();
    editor = await createEditor(page.request);
  });
  test.afterEach(() => deleteRecords(id));

  /** A series gets a publisher too. */
  async function addOne(page: Page, kind: Kind, name = named('Zapis')) {
    if (kind === PUBLISHERS) {
      return addPublisher(page, name);
    }
    if (kind === AUTHORS) {
      return addAuthor(page, name);
    }
    return addSeries(page, name, await addPublisher(page, named('Vlasnik')));
  }

  /** Opens the form for a new record and makes it ready to save. */
  async function fillNew(page: Page, kind: Kind, name = named('Zapis')) {
    if (kind === SERIES) {
      await addPublisher(page, named('Vlasnik'));
    }
    await page.goto(`${kind.path}/novi`);
    await record(page).name.fill(name);
    if (kind === SERIES) {
      await record(page).publisher.selectOption(named('Vlasnik'));
    }
  }

  test('rule 5: an editor sees "Izmeni" next to the title, and it opens the right form', async ({
    page,
  }) => {
    const publisherId = await addPublisher(page, named('Kuća'));
    const seriesId = await addSeries(page, named('Niz'), publisherId);
    for (const [path, label, name, target] of [
      [
        `/izdavac/kuca-${id}`,
        'Izmeni izdavača',
        named('Kuća'),
        `/admin/izdavaci/${publisherId}`,
      ],
      [
        `/serijal/niz-${id}`,
        'Izmeni serijal',
        named('Niz'),
        `/admin/serijali/${seriesId}`,
      ],
    ]) {
      await page.goto(path);
      const link = main(page).getByRole('link', { name: label });
      await expect(link).toHaveText('Izmeni');
      const linkBox = (await link.boundingBox())!;
      const titleBox = (await main(page)
        .getByRole('heading', { level: 1 })
        .boundingBox())!;
      expect(linkBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
      expect(linkBox.y).toBeLessThan(titleBox.y + titleBox.height);

      await link.click();
      await expect(page).toHaveURL(target);
      await expectTitle(page, name);
      await expect(record(page).name).toHaveValue(name);
    }
  });

  test('rule 5: a visitor and an ordinary user do not see "Izmeni"', async ({
    page,
  }) => {
    await addSeries(
      page,
      named('Niz'),
      await addPublisher(page, named('Kuća')),
    );
    const expectNoLinks = async () => {
      for (const [path, name] of [
        [`/izdavac/kuca-${id}`, named('Kuća')],
        [`/serijal/niz-${id}`, named('Niz')],
      ]) {
        await page.goto(path);
        await expectTitle(page, name);
        await expect(page.getByText('Izmeni')).toHaveCount(0);
      }
    };
    await page.request.post('/api/auth/sign-out');
    await expectNoLinks();
    await createAccount(page.request);
    await expectNoLinks();
  });

  for (const kind of KINDS) {
    const { path, list, newOne, one } = kind;

    test(`rules 17 and 21: adds, changes and cancels ${one}`, async ({
      page,
    }) => {
      const robots = page.locator('meta[name="robots"]');
      await page.goto(path);
      await page.getByRole('link', { name: newOne }).click();
      await expect(page).toHaveURL(`${path}/novi`);
      await expectTitle(page, newOne);
      await expect(page).toHaveTitle(`${newOne}, urednički panel | Stripoteka`);
      await expect(robots).toHaveAttribute('content', /noindex/);
      await expect(record(page).remove).toHaveCount(0);

      const name = named('Prvi');
      await fillNew(page, kind, name);
      await expect(record(page).save).toHaveText(`Sačuvaj ${one}`);
      await record(page).save.click();
      await expectSaved(page, kind, name);

      await page.getByRole('link', { name, exact: true }).click();
      await expectTitle(page, name);
      await expect(page).toHaveTitle(
        `${kind.editTitle}, urednički panel | Stripoteka`,
      );
      await expect(robots).toHaveAttribute('content', /noindex/);
      await expect(main(page)).not.toContainText(/sledeći/i);
      await expect(record(page).save).toBeEnabled();
      await record(page).name.fill(named('Odbačen'));
      await record(page).cancel.click();
      await expectSaved(page, kind, name);

      await page.getByRole('link', { name, exact: true }).click();
      await expect(record(page).name).toHaveValue(name);
      // Only the letter case changes, so the record must not clash with itself.
      await record(page).name.fill(name.toUpperCase());
      await record(page).name.press('Enter');
      await expectSaved(page, kind, name.toUpperCase());
    });

    test(`rule 17: the back button after saving and deleting ${one}`, async ({
      page,
    }) => {
      await fillNew(page, kind);
      await record(page).save.click();
      await expectSaved(page, kind, named('Zapis'));
      await page.goBack();
      await expectTitle(page, newOne);
      await expect(record(page).name).toHaveValue('');
      await expect(record(page).save).toBeDisabled();

      await page.goto(path);
      await page.getByRole('link', { name: named('Zapis') }).click();
      await record(page).name.fill(named('Nov'));
      await record(page).save.click();
      await expectSaved(page, kind, named('Nov'));
      await page.goBack();
      await expectTitle(page, named('Nov'));
      await expect(record(page).name).toHaveValue(named('Nov'));

      await record(page).remove.click();
      await record(page).yes.click();
      await expect(page).toHaveURL(path);
      await expectTitle(page, list);
      await expect(ownRow(page, named('Nov'))).toHaveCount(0);
      await page.goBack();
      await expectTitle(page, 'Nema te stranice');
    });

    test(`rule 8: a double click and Enter save ${one} once`, async ({
      page,
    }) => {
      await fillNew(page, kind);
      const { name, save } = record(page);
      const { methods, release } = await holdWrites(page, kind);
      await save.dblclick();
      await expect(save).toBeDisabled();
      await name.press('Enter');
      await name.press('x');
      await expect(name).toHaveValue(named('Zapis'));
      release();

      await expectSaved(page, kind, named('Zapis'));
      expect(methods).toEqual(['POST']);
    });

    test(`rule 9: saving ${one} survives an expired session and a lost role`, async ({
      page,
      context,
    }) => {
      await fillNew(page, kind);
      const { name, save } = record(page);
      await page.request.post('/api/auth/sign-out');
      await save.click();
      await expect(formAlert(page)).toHaveText(SIGNED_OUT);
      await expect(name).toHaveValue(named('Zapis'));

      const tab = await context.newPage();
      await tab.goto('/prijava');
      await fillSignIn(tab, editor);
      await form(tab).signIn.click();
      await expectSignedIn(tab, editor.shelfName);

      setRole(editor, false);
      await save.click();
      await expect(formAlert(page)).toHaveText(NOT_EDITOR);
      await expect(name).toHaveValue(named('Zapis'));

      setRole(editor, true);
      await save.click();
      await expectSaved(page, kind, named('Zapis'));
    });

    test(`rule 9: ${one} was deleted in another tab`, async ({ page }) => {
      const recordId = await addOne(page, kind);
      await page.goto(`${path}/${recordId}`);
      const deleted = await page.request.delete(
        `/api/admin/${kind.api}/${recordId}`,
      );
      expect(deleted.status()).toBe(204);
      const { name, save, remove, yes } = record(page);
      await name.fill(named('Kasno'));
      await save.click();
      await expect(formAlert(page)).toHaveText(GONE);
      await expect(name).toHaveValue(named('Kasno'));

      await remove.click();
      await yes.click();
      await expect(deletion(page).getByRole('alert')).toHaveText(GONE);
      await expect(remove).toBeFocused();
      await expect(name).toHaveValue(named('Kasno'));
    });

    test(`rule 26: deletes ${one} with the keyboard only`, async ({ page }) => {
      const recordId = await addOne(page, kind);
      await page.goto(`${path}/${recordId}`);
      const { remove, yes, no } = record(page);
      await expect(remove).toHaveText(`Obriši ${one}`);
      await tabTo(remove);
      await page.keyboard.press('Enter');
      const question = page.getByRole('group', {
        name: `Obrisati ${one} „${named('Zapis')}“? Ovo ne može da se vrati.`,
      });
      await expect(question).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(yes).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(no).toBeFocused();
      await page.keyboard.press('Space');
      await expect(question).toHaveCount(0);
      await expect(remove).toBeFocused();
      await read(page, kind, recordId);

      await page.keyboard.press('Enter');
      await expect(question).toBeFocused();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(path);
      await expectTitle(page, list);
      await expect(ownRow(page, named('Zapis'))).toHaveCount(0);
      await expect(main(page).getByRole('alert')).toHaveCount(0);
    });
  }

  test('rule 26: what is in use is not deleted, and the form says why', async ({
    page,
  }) => {
    const publisherId = await addPublisher(page, named('Kuća'));
    const seriesId = await addSeries(page, named('Niz'), publisherId);
    const authorId = await addAuthor(page, named('Pisac'));
    await addEdition(page, seriesId, named('Sveska'), {
      authors: [{ name: named('Pisac'), role: 'WRITER' }],
    });
    for (const [kind, recordId, reason] of [
      [PUBLISHERS, publisherId, 'Ne može da se obriše dok ima serijale.'],
      [SERIES, seriesId, 'Ne može da se obriše dok ima stripove.'],
      [AUTHORS, authorId, 'Ne može da se obriše dok ima stripove.'],
    ] as const) {
      await test.step(kind.one, async () => {
        await page.goto(`${kind.path}/${recordId}`);
        const { name, remove, yes, no } = record(page);
        await name.fill(named('Nesačuvano'));
        await remove.click();
        await yes.click();
        await expect(deletion(page).getByRole('alert')).toHaveText(reason);
        await expect(remove).toBeFocused();
        await expect(name).toHaveValue(named('Nesačuvano'));
        await remove.click();
        await expect(page.getByText(reason)).toHaveCount(0);
        await no.click();
        await expect(page.getByText(reason)).toHaveCount(0);
        await read(page, kind, recordId);
      });
    }
  });

  test('rules 9 and 26: a deletion that fails says why and can be repeated', async ({
    page,
  }) => {
    const recordId = await addOne(page, AUTHORS);
    await page.goto(`/admin/autori/${recordId}`);
    const { remove, yes } = record(page);
    const expectRefused = async (text: string) => {
      await remove.click();
      await yes.click();
      await expect(deletion(page).getByRole('alert')).toHaveText(text);
      await expect(remove).toBeFocused();
    };
    await page.request.post('/api/auth/sign-out');
    await expectRefused(SIGNED_OUT_DELETING);
    await page.request.post('/api/auth/sign-in', {
      data: { email: editor.email, password: editor.password },
    });
    setRole(editor, false);
    await expectRefused(NOT_EDITOR);
    setRole(editor, true);
    await page.route('**/api/admin/authors/*', (route) =>
      route.fulfill({ status: 500 }),
    );
    await expectRefused(BROKEN);
    await page.unrouteAll();

    await remove.click();
    await yes.click();
    await expect(page).toHaveURL('/admin/autori');
    await expect(ownRow(page, named('Zapis'))).toHaveCount(0);
  });

  test('rule 8: nothing in a series can be changed while it is being saved', async ({
    page,
  }) => {
    await addPublisher(page, named('Druga'));
    await fillNew(page, SERIES);
    const { name, publisher, finished, altNames, description, save } =
      record(page);
    await page.route(
      '**/api/admin/series',
      (route) => route.fulfill({ status: 500 }),
      { times: 1 },
    );
    const release = await holdRequests(page, '**/api/admin/series');
    await save.click();
    for (const field of [name, altNames, description]) {
      await expect(field).not.toBeEditable();
    }
    await expect(publisher).toBeDisabled();
    await expect(finished).toBeDisabled();
    release();

    await expect(formAlert(page)).toHaveText(BROKEN);
    await publisher.selectOption(named('Druga'));
    await finished.check();
    await save.click();
    await expectSaved(page, SERIES, named('Zapis'));
    await expect(
      main(page)
        .getByRole('row')
        .filter({ hasText: named('Zapis') })
        .getByRole('cell'),
    ).toHaveText(named('Druga'));
  });

  test('rules 8 and 17: a page that the browser kept for the back button loads again', async ({
    page,
  }) => {
    // Playwright turns that memory off, so the page stays open and gets the same event.
    await fillNew(page, AUTHORS);
    await page.route('**/admin/autori', (route) =>
      route.fulfill({ status: 204 }),
    );
    const { name, save } = record(page);
    const left = page.waitForResponse((response) => response.status() === 204);
    await save.click();
    await left;
    await expect(save).toBeDisabled();
    await page.evaluate(() =>
      window.dispatchEvent(
        new PageTransitionEvent('pageshow', { persisted: true }),
      ),
    );

    await expect(name).toBeEditable();
    await name.fill(named('Novi'));
    await expect(save).toBeEnabled();
  });

  test('rules 8 and 26: a double click deletes once', async ({ page }) => {
    const recordId = await addOne(page, AUTHORS);
    await page.goto(`/admin/autori/${recordId}`);
    const { remove, yes, no } = record(page);
    const { methods, release } = await holdWrites(page, AUTHORS);
    await remove.click();
    await yes.dblclick();
    await expect(yes).toBeDisabled();
    await expect(no).toBeDisabled();
    release();
    await expect(page).toHaveURL('/admin/autori');
    expect(methods).toEqual(['DELETE']);
  });

  test('rules 6 and 17: everything in a series is saved, shown and can be erased', async ({
    page,
  }) => {
    await addPublisher(page, named('Kuća'));
    await page.goto('/admin/serijali/novi');
    const { name, publisher, finished, altNames, description, save } =
      record(page);
    await name.fill(`  Veliki \t  šešir   ${id} `);
    await publisher.selectOption(named('Kuća'));
    await finished.check();
    await altNames.fill('\n  Crni   šešir \n\n   \nŠešir & kiša\n');
    await description.fill('\n Prvi   red.\n\nTreći \t red.\nČetvrti.  \n');
    await save.click();
    const cleanName = `Veliki šešir ${id}`;
    await expectSaved(page, SERIES, cleanName);

    await page.getByRole('link', { name: cleanName }).click();
    const text = 'Prvi red.\n\nTreći red.\nČetvrti.';
    await expect(name).toHaveValue(cleanName);
    await expect(publisher.locator('option:checked')).toHaveText(named('Kuća'));
    await expect(finished).toBeChecked();
    await expect(altNames).toHaveValue('Crni šešir\nŠešir & kiša');
    await expect(description).toHaveValue(text);

    const recordId = Number(page.url().split('/').at(-1));
    const before = await read(page, SERIES, recordId);
    await save.click();
    await expectSaved(page, SERIES, cleanName);
    expect(await read(page, SERIES, recordId)).toEqual(before);

    await page.goto(`/serijal/veliki-sesir-${id}`);
    expect(await main(page).getByText('Prvi red.').innerText()).toBe(text);

    await page.goto(`/admin/serijali/${recordId}`);
    await finished.uncheck();
    await altNames.fill(' \n ');
    await description.fill('');
    await save.click();
    await expectSaved(page, SERIES, cleanName);
    expect(await read(page, SERIES, recordId)).toMatchObject({
      name: cleanName,
      finished: false,
      altNames: [],
      description: null,
    });
  });

  test('rules 6 and 22: the website and description of a publisher are shown, and can be erased', async ({
    page,
  }) => {
    await fillNew(page, PUBLISHERS, named('Kuća'));
    const { website, description, save } = record(page);
    const address = 'https://primer.rs/knjige?red=1#a';
    const text = 'Prvi red.\nDrugi red.';
    await website.fill(`  ${address}  `);
    await description.fill(text);
    await save.click();
    await expectSaved(page, PUBLISHERS, named('Kuća'));

    await page.goto(`/izdavac/kuca-${id}`);
    const shown = main(page).getByText('Prvi red.');
    expect(await shown.innerText()).toBe(text);
    const site = main(page).locator(`a[href="${address}"]`);
    await expect(site).toBeVisible();

    await page.getByRole('link', { name: 'Izmeni izdavača' }).click();
    await expect(website).toHaveValue(address);
    await expect(description).toHaveValue(text);
    await website.fill('');
    await description.fill('  \n ');
    await save.click();
    await expectSaved(page, PUBLISHERS, named('Kuća'));
    await page.goto(`/izdavac/kuca-${id}`);
    await expectTitle(page, named('Kuća'));
    await expect(shown).toHaveCount(0);
    await expect(site).toHaveCount(0);
  });

  test('rule 6: the description of a comic keeps its lines', async ({
    page,
  }) => {
    const seriesId = await addOne(page, SERIES, named('Niz'));
    const description = 'Prvi red.\n\nTreći red.';
    await addEdition(page, seriesId, named('Sveska'), {
      number: 1,
      work: { kind: 'new', title: null, year: null, description },
    });
    await page.goto(`/strip/niz-${id}-1`);
    const shown = main(page).getByText('Prvi red.');
    expect(await shown.innerText()).toBe(description);
  });

  const tooLong = 'š'.repeat(101);
  const tooMany = Array.from({ length: 11 }, (_, i) => `N${i}`).join('\n');
  type TextField = 'name' | 'website' | 'altNames' | 'description';
  const wrongTexts: [Kind, [TextField, text: string, error: string][]][] = [
    [
      AUTHORS,
      [
        ['name', '', AUTHOR_NAME_LENGTH],
        ['name', '   ', AUTHOR_NAME_LENGTH],
        ['name', tooLong, AUTHOR_NAME_LENGTH],
        ['name', 'Весна', LATIN_ONLY],
        ['name', 'Vesna Μ', LATIN_ONLY],
      ],
    ],
    [
      PUBLISHERS,
      [
        ['name', '', NAME_LENGTH],
        ['name', tooLong, NAME_LENGTH],
        ['name', 'Кула', LATIN_ONLY],
        ['name', '!!! – „“', NO_LETTERS],
        ['website', 'http://', WEBSITE_INVALID],
        ['website', 'https://', WEBSITE_INVALID],
        ['website', 'javascript:alert(1)', WEBSITE_INVALID],
        ['website', 'ftp://primer.rs', WEBSITE_INVALID],
        ['website', 'primer.rs', WEBSITE_INVALID],
        ['website', 'https://a b.rs', WEBSITE_INVALID],
        ['website', `https://primer.rs/${'a'.repeat(283)}`, WEBSITE_INVALID],
        ['description', 'a'.repeat(2001), DESCRIPTION_LENGTH],
        ['description', 'Опис', LATIN_ONLY],
      ],
    ],
    [
      SERIES,
      [
        ['name', ' ', NAME_LENGTH],
        ['name', tooLong, NAME_LENGTH],
        ['name', 'Олуја', LATIN_ONLY],
        ['name', '???', NO_LETTERS],
        ['altNames', tooMany, ALT_NAMES],
        ['altNames', `Kratak\n${tooLong}`, ALT_NAMES],
        ['altNames', 'Oluja\nОлуја', LATIN_ONLY],
        ['description', 'a'.repeat(2001), DESCRIPTION_LENGTH],
        ['description', 'Opis\nОпис', LATIN_ONLY],
      ],
    ],
  ];

  for (const [kind, cases] of wrongTexts) {
    test(`rules 7, 8, 22 and 24: wrong texts in the form for ${kind.one}`, async ({
      page,
    }) => {
      await fillNew(page, kind);
      const fields = record(page);
      await expect(fields.save).toBeEnabled();
      for (const [field, text, error] of cases) {
        await test.step(`${field}: ${text.slice(0, 30)}`, async () => {
          const input = fields[field];
          const right = await input.inputValue();
          await input.fill(text);
          await expectError(input, error);
          await expect(fields.save).toBeDisabled();
          await input.fill(right);
          await expectNoError(input);
          await expect(page.getByText(error)).toHaveCount(0);
          await expect(fields.save).toBeEnabled();
        });
      }
    });
  }

  test('rule 8: an untouched form has no errors, and the publisher is required', async ({
    page,
  }) => {
    await addPublisher(page, named('Kuća'));
    await page.goto('/admin/serijali/novi');
    const { name, publisher, altNames, description, save } = record(page);
    for (const field of [name, publisher, altNames, description]) {
      await field.focus();
      await field.blur();
      await expectNoError(field);
    }
    await expect(save).toBeDisabled();
    await name.fill(named('Niz'));
    await expect(save).toBeDisabled();
    await name.press('Enter');
    await publisher.selectOption(named('Kuća'));
    await expect(save).toBeEnabled();
    await publisher.selectOption('');
    await expectError(publisher, PUBLISHER_REQUIRED);
    await expect(save).toBeDisabled();
    await expect(page).toHaveURL('/admin/serijali/novi');
  });

  test('rules 6 and 7: the longest texts and foreign letters are saved', async ({
    page,
  }) => {
    const name = `Émile Ørsted ß ñ 7! ${id} `.padEnd(100, 'š');
    const spaced = `  ${name.replaceAll(' ', '   ')}  `;
    await fillNew(page, AUTHORS, spaced);
    await record(page).save.click();
    await expectSaved(page, AUTHORS, name);

    // Authors have no page of their own, so rule 24 does not apply to them.
    await fillNew(page, AUTHORS, '!!!');
    await expectNoError(record(page).name);
    await expect(record(page).save).toBeEnabled();

    await fillNew(page, PUBLISHERS, spaced);
    await record(page).website.fill(`https://primer.rs/${'a'.repeat(282)}`);
    await record(page).description.fill(`${'b'.repeat(2000)}   `);
    await record(page).save.click();
    await expectSaved(page, PUBLISHERS, name);

    const names = Array.from({ length: 10 }, (_, i) => `${i}`.repeat(100));
    await fillNew(page, SERIES, spaced);
    await record(page).altNames.fill(`\n${names.join('\n\n')}\n \n`);
    await record(page).save.click();
    await expectSaved(page, SERIES, name);
    await page.getByRole('link', { name }).click();
    await expect(record(page).altNames).toHaveValue(names.join('\n'));
  });

  test('rules 7 and 26: HTML and quotes in a name are only text', async ({
    page,
  }) => {
    const name = `<b>„Oluja“</b> "x" & 'y' &amp; \\ ${id}`;
    await fillNew(page, PUBLISHERS, name);
    await record(page).save.click();
    await expectSaved(page, PUBLISHERS, name);
    await page.goto('/admin/serijali/novi');
    await record(page).name.fill(name);
    await record(page).publisher.selectOption({ label: name });
    await record(page).altNames.fill(name);
    await record(page).save.click();
    await expectSaved(page, SERIES, name);
    await ownRow(page, name).getByRole('link').click();
    await expectTitle(page, name);
    await expect(record(page).name).toHaveValue(name);
    await expect(record(page).altNames).toHaveValue(name);
    await record(page).remove.click();
    await expect(
      page.getByText(`Obrisati serijal „${name}“?`, { exact: true }),
    ).toBeVisible();
  });

  test('rule 21: a name is taken in any letter case', async ({ page }) => {
    for (const kind of [PUBLISHERS, AUTHORS]) {
      await addOne(page, kind, named('Žuti šešir'));
      await fillNew(page, kind, named('ŽUTI  ŠEŠIR').toUpperCase());
      const { name, save } = record(page);
      await save.click();
      await expectError(name, NAME_TAKEN);
      await expect(save).toBeDisabled();
      await name.fill(named('Plavi šešir'));
      await expectNoError(name);
      await save.click();
      await expectSaved(page, kind, named('Plavi šešir'));

      await page.getByRole('link', { name: named('Plavi šešir') }).click();
      await name.fill(named('žuti šešir'));
      await save.click();
      await expectError(name, NAME_TAKEN);
    }
  });

  test.describe('with a series and two publishers', () => {
    test.beforeEach(async ({ page }) => {
      const first = await addPublisher(page, named('Prva kuća'));
      await addPublisher(page, named('Druga kuća'));
      await addSeries(page, named('Oluja'), first);
      await page.goto('/admin/serijali/novi');
    });

    test('rule 21: series of different publishers may share a name, also after a move', async ({
      page,
    }) => {
      const { name, publisher, save } = record(page);
      await name.fill(named('OLUJA'));
      await publisher.selectOption(named('Druga kuća'));
      await save.click();
      await expect(page).toHaveURL('/admin/serijali');
      await expect(ownRow(page, named('Oluja'))).toHaveCount(2);

      await page
        .getByRole('link', { name: named('OLUJA'), exact: true })
        .click();
      await publisher.selectOption(named('Prva kuća'));
      await save.click();
      await expectError(name, NAME_TAKEN);
      await name.fill(named('Bura'));
      await save.click();
      await expectSaved(page, SERIES, named('Bura'));
      await expect(
        main(page)
          .getByRole('row')
          .filter({ hasText: named('Bura') })
          .getByRole('cell'),
      ).toHaveText(named('Prva kuća'));
    });

    test('rules 8 and 21: a taken name is right again once another publisher is chosen', async ({
      page,
    }) => {
      const { name, publisher, description, save } = record(page);
      await name.fill(named('Oluja'));
      await publisher.selectOption(named('Prva kuća'));
      await description.fill('Opis.');
      await save.click();
      await expectError(name, NAME_TAKEN);
      await expect(description).toHaveValue('Opis.');

      await publisher.selectOption(named('Druga kuća'));
      await expect(save).toBeEnabled();
      await save.click();
      await expect(page).toHaveURL('/admin/serijali');
      await expect(ownRow(page, named('Oluja'))).toHaveCount(2);
    });
  });

  test('rule 21: the chosen publisher was deleted in the meantime', async ({
    page,
  }) => {
    const gone = await addPublisher(page, named('Nestala kuća'));
    await addPublisher(page, named('Kuća'));
    await page.goto('/admin/serijali/novi');
    const { name, publisher, save } = record(page);
    await name.fill(named('Niz'));
    await publisher.selectOption(named('Nestala kuća'));
    await page.request.delete(`/api/admin/publishers/${gone}`);
    await save.click();
    await expectError(publisher, CHOICE_GONE);
    await expect(name).toHaveValue(named('Niz'));
    await expect(save).toBeDisabled();

    await publisher.selectOption(named('Kuća'));
    await expectNoError(publisher);
    await save.click();
    await expectSaved(page, SERIES, named('Niz'));
  });

  test('rule 20: the last save wins, also from a form opened earlier', async ({
    page,
    context,
  }) => {
    const recordId = await addPublisher(page, named('Kuća'));
    const tab = await context.newPage();
    await page.goto(`/admin/izdavaci/${recordId}`);
    await tab.goto(`/admin/izdavaci/${recordId}`);
    await record(tab).name.fill(named('Tuđa'));
    await record(tab).description.fill('Tuđi opis.');
    await record(tab).save.click();
    await expectSaved(tab, PUBLISHERS, named('Tuđa'));

    await record(page).website.fill('https://primer.rs');
    await record(page).save.click();
    await expectSaved(page, PUBLISHERS, named('Kuća'));
    expect(await read(page, PUBLISHERS, recordId)).toMatchObject({
      name: named('Kuća'),
      website: 'https://primer.rs',
      description: null,
    });
  });

  test('rule 8: a form survives a broken answer, and the message goes away', async ({
    page,
  }) => {
    await fillNew(page, SERIES);
    const { name, publisher, finished, altNames, description, save } =
      record(page);
    await finished.check();
    await altNames.fill('Jedan\nDva');
    await description.fill('Opis.');
    for (const answer of [
      { status: 500 },
      { status: 400, json: { errors: [{ code: 'NEW' }] } },
      { status: 409, json: { errors: [{ field: 'x', code: 'NAME_TAKEN' }] } },
      { status: 201, body: '<h1>Proxy</h1>' },
      { status: 201, body: '' },
    ]) {
      await page.route('**/api/admin/series', (route) => route.fulfill(answer));
      await save.click();
      await expect(formAlert(page)).toHaveText(BROKEN);
      await expect(name).toHaveValue(named('Zapis'));
      await expect(publisher.locator('option:checked')).toHaveText(
        named('Vlasnik'),
      );
      await expect(finished).toBeChecked();
      await expect(altNames).toHaveValue('Jedan\nDva');
      await expect(description).toHaveValue('Opis.');
      await expect(save).toBeEnabled();
      await description.fill('');
      await expect(page.getByText(BROKEN)).toHaveCount(0);
      await description.fill('Opis.');
      await page.unrouteAll();
    }
    await save.click();
    await expectSaved(page, SERIES, named('Zapis'));
  });

  test('rule 8: gives up after 10 seconds of silence', async ({ page }) => {
    await fillNew(page, AUTHORS);
    const { name, save } = record(page);
    await holdWrites(page, AUTHORS);
    const start = Date.now();
    await save.click();
    await expect(formAlert(page)).toHaveText(BROKEN, { timeout: 15_000 });
    expect(Date.now() - start).toBeGreaterThan(9_500);
    await expect(name).toHaveValue(named('Zapis'));
    await expect(save).toBeEnabled();
  });

  test('rule 8: what is filled before the page is ready counts', async ({
    page,
  }) => {
    await addPublisher(page, named('Kuća'));
    const release = await holdRequests(page, '**/_next/static/**/*.js');
    await page.goto('/admin/serijali/novi', { waitUntil: 'commit' });
    const { name, publisher, finished, altNames, save } = record(page);
    await name.fill(named('Niz'));
    await publisher.selectOption(named('Kuća'));
    await finished.check();
    await altNames.fill(tooMany);
    await expect(save).toBeDisabled();
    release();
    await expectError(altNames, ALT_NAMES);
    await altNames.fill('Drugi');
    await save.click();
    await expectSaved(page, SERIES, named('Niz'));
    await page.getByRole('link', { name: named('Niz') }).click();
    await expect(finished).toBeChecked();
    await expect(altNames).toHaveValue('Drugi');
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    async function expectFits(page: Page) {
      await expectNoSidewaysScroll(page);
      const controls = main(page).locator(
        'form a, button, select, textarea, input:not([type=checkbox]), label:has(input)',
      );
      for (const control of await controls.all()) {
        const box = (await control.boundingBox())!;
        expect.soft(box.height).toBeGreaterThanOrEqual(44);
        expect.soft(box.x + box.width).toBeLessThanOrEqual(390);
      }
    }

    test('rule 8: one long word does not widen the forms, the lists or the public pages', async ({
      page,
    }) => {
      const word = `${'Najnesrazmernodugackijiizmisljeninaslov'.repeat(3).slice(0, 92)}${id}`;
      const publisherId = await addPublisher(page, word, {
        description: word.repeat(5),
      });
      const seriesId = await addSeries(page, word, publisherId, {
        altNames: [word],
      });
      const authorId = await addAuthor(page, word);
      for (const [kind, recordId] of [
        [SERIES, seriesId],
        [PUBLISHERS, publisherId],
        [AUTHORS, authorId],
      ] as const) {
        await test.step(kind.one, async () => {
          await page.goto(kind.path);
          await expect(ownRow(page, word)).toBeVisible();
          await expectNoSidewaysScroll(page);
          const newLink = page.getByRole('link', { name: kind.newOne });
          const { height } = (await newLink.boundingBox())!;
          expect(height).toBeGreaterThanOrEqual(44);

          await page.goto(`${kind.path}/novi`);
          await expectFits(page);
          await page.goto(`${kind.path}/${recordId}`);
          await expectFits(page);
          const { name, remove, yes } = record(page);
          await name.fill('');
          await expectError(
            name,
            kind === AUTHORS ? AUTHOR_NAME_LENGTH : NAME_LENGTH,
          );
          await remove.click();
          await expect(yes).toBeVisible();
          await expectFits(page);
        });
      }
      for (const path of ['serijal', 'izdavac']) {
        await page.goto(`/${path}/${word.toLowerCase()}`);
        const link = main(page).getByRole('link', { name: /^Izmeni/ });
        const { height } = (await link.boundingBox())!;
        expect(height).toBeGreaterThanOrEqual(44);
        await expectNoSidewaysScroll(page);
      }
    });

    test('rule 8: the keyboard is enough to add a series', async ({ page }) => {
      // Without a space, which would open the list of publishers.
      await addPublisher(page, id);
      await page.goto('/admin/serijali');
      await tabTo(page.getByRole('link', { name: 'Novi serijal' }));
      await page.keyboard.press('Enter');
      await expectTitle(page, 'Novi serijal');
      const { name, publisher, finished, altNames, description, save } =
        record(page);
      await tabTo(name);
      await page.keyboard.type(named('Niz'));
      await page.keyboard.press('Tab');
      await expect(publisher).toBeFocused();
      await page.keyboard.type(id);
      await expect(publisher.locator('option:checked')).toHaveText(id);
      await page.keyboard.press('Tab');
      await expect(finished).toBeFocused();
      await page.keyboard.press('Space');
      await page.keyboard.press('Tab');
      await expect(altNames).toBeFocused();
      await page.keyboard.type('Jedan');
      await page.keyboard.press('Enter');
      await page.keyboard.type('Dva');
      await page.keyboard.press('Tab');
      await expect(description).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(save).toBeFocused();
      await page.keyboard.press('Enter');
      await expectSaved(page, SERIES, named('Niz'));
      await page.getByRole('link', { name: named('Niz') }).click();
      await expect(finished).toBeChecked();
      await expect(altNames).toHaveValue('Jedan\nDva');
    });
  });
});
