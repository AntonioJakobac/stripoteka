import { readFile, writeFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import {
  BROKEN,
  createAccount,
  createEditor,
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
  drop,
  expectFits,
  expectTitle,
  main,
  newRecordId,
  NOT_EDITOR,
  ownRow,
  setRole,
  SIGNED_OUT_DELETING,
} from './admin';

const PATH = '/admin/uvoz';
const PREVIEW_API = '**/api/admin/import/preview';
const SAVE_API = '**/api/admin/import';
const CHANGED = 'Katalog je u međuvremenu promenjen. Proveri fajl ponovo.';
const UNKNOWN = 'Ne znamo da li je uvoz uspeo. Proveri fajl ponovo.';
const FILE_TYPE = 'Fajl mora da bude CSV ili JSON.';
const FILE_TOO_BIG = 'Fajl sme da ima najviše 2 MB.';
const NOTHING = 'Sve iz ovog fajla je već u katalogu.';
const HEADER = 'izdavac;serijal;broj;naslov;godina;strana;autori;delo';

let editor: NewAccount;
let id: string;
let publisher: string;
let series: string;

test.beforeEach(async ({ page }) => {
  editor = await createEditor(page.request);
  id = newRecordId();
  publisher = `Plavi vagon ${id}`;
  series = `Kapetan Bura ${id}`;
});

test.afterEach(() => deleteRecords(id));

type Row = {
  number?: number | string;
  title: string;
  year?: number | string;
  pages?: number;
  authors?: string;
  work?: string;
};

const csv = (rows: Row[], name = 'stripovi.csv') => ({
  name,
  mimeType: 'text/csv',
  buffer: Buffer.from(
    [
      HEADER,
      ...rows.map(({ number, title, year, pages, authors, work }) =>
        [publisher, series, number, title, year, pages, authors, work].join(
          ';',
        ),
      ),
    ].join('\n'),
  ),
});
const raw = (text: string, name = 'stripovi.csv') => ({
  name,
  mimeType: 'text/plain',
  buffer: Buffer.from(text),
});

const parts = (page: Page) => ({
  input: page.locator('input[type=file]'),
  confirm: page.getByRole('button', { name: 'Uvezi' }),
  retry: page.getByRole('button', { name: 'Proveri ponovo' }),
  more: page.getByRole('button', { name: 'Prikaži još' }),
  preview: page.getByRole('region', { name: 'Pregled pre uvoza' }),
  news: page.getByRole('region', { name: 'Novo u katalogu' }),
  works: page.getByRole('region', { name: 'Delo', exact: true }),
  changed: page.getByRole('region', { name: 'Izmenjeni stripovi' }),
  added: page.getByRole('region', { name: 'Novi stripovi' }),
  problems: page.getByRole('region', { name: 'Greške u fajlu' }),
  done: page.getByRole('region', { name: 'Uvoz je gotov.' }),
});

async function open(page: Page) {
  await page.goto(PATH);
  await expectTitle(page, 'Masovni uvoz');
  await expect(parts(page).input).toBeEnabled();
}

async function found(page: Page) {
  const response = await page.request.get(`/api/admin/editions?q=${id}`);
  return ((await response.json()) as { total: number }).total;
}

const comics = (count: number, from = 1): Row[] =>
  Array.from({ length: count }, (_, index) => ({
    number: from + index,
    title: `Magla ${from + index} ${id}`,
  }));

test.describe('who can import', () => {
  test('rules 1 and 23: the button on the list opens the page', async ({
    page,
  }) => {
    await page.goto('/admin');
    await main(page).getByRole('link', { name: 'Masovni uvoz' }).click();
    await expect(page).toHaveURL(PATH);
    await expectTitle(page, 'Masovni uvoz');
    await expect(page).toHaveTitle(
      'Masovni uvoz, urednički panel | Stripoteka',
    );
  });

  test('rule 1: others are sent away', async ({ page, browser }) => {
    setRole(editor, false);
    await page.goto(PATH);
    await expect(page).toHaveURL('/');

    const guest = await browser.newPage();
    await guest.goto(PATH);
    await expect(guest).toHaveURL('/prijava?nazad=%2Fadmin%2Fuvoz');
    await createAccount(guest.request);
    await guest.close();
  });
});

test.describe('a good file', () => {
  test('rules 2, 20 and 25: shows a preview, then imports once', async ({
    page,
  }) => {
    await open(page);
    const { input, confirm, preview, news, added, done } = parts(page);
    await input.setInputFiles(
      csv([
        {
          number: 12,
          title: `Svetionik ${id}`,
          year: 2024,
          pages: 96,
          authors: `Vesna ${id}:scenario|Damir ${id}:crtež`,
        },
        { number: 13, title: `Brod ${id}` },
      ]),
    );

    await expect(
      preview.getByRole('heading', { name: 'Pregled pre uvoza' }),
    ).toBeFocused();
    await expect(preview).toContainText('Fajl: stripovi.csv');
    await expect(preview.getByRole('definition')).toHaveText(['2', '0', '0']);
    await expect(news).toContainText(publisher);
    await expect(news).toContainText(series);
    await expect(news).toContainText(`Vesna ${id}`);
    await expect(added.getByRole('listitem')).toHaveText([
      `Red 2${series} 12, Svetionik ${id}${publisher} · 2024 · 96 strana · Vesna ${id}:scenario|Damir ${id}:crtež`,
      `Red 3${series} 13, Brod ${id}${publisher}`,
    ]);
    expect(await found(page)).toBe(0);

    await confirm.click();
    await expect(done).toBeFocused();
    await expect(done).toContainText('Novi stripovi: 2. Izmenjeni: 0.');
    await expect(preview).toHaveCount(0);
    expect(await found(page)).toBe(2);

    await done.getByRole('link', { name: 'Spisak stripova' }).click();
    await expect(page).toHaveURL('/admin');
    await expect(ownRow(page, id)).toHaveCount(2);
    await page.goBack();
    await expectTitle(page, 'Masovni uvoz');
    await page.reload();
    await expect(done).toHaveCount(0);
    expect(await found(page)).toBe(2);
  });

  for (const answer of ['arrives', 'is lost'])
    test(`rules 25 and 26: going back shows the new comics when the answer ${answer}`, async ({
      page,
    }) => {
      await page.goto('/admin');
      await expect(ownRow(page, id)).toHaveCount(0);
      await main(page).getByRole('link', { name: 'Masovni uvoz' }).click();
      await expectTitle(page, 'Masovni uvoz');
      const { input, confirm, done } = parts(page);
      if (answer === 'is lost') {
        await page.route(SAVE_API, async (route) => {
          await route.fetch();
          await route.abort();
        });
      }
      await input.setInputFiles(csv(comics(1)));
      await confirm.click();
      await expect(
        answer === 'is lost' ? page.getByText(UNKNOWN) : done,
      ).toBeVisible();

      await page.goBack();
      await expect(page).toHaveURL('/admin');
      await expect(ownRow(page, id)).toHaveCount(1);
    });

  test('rule 25: the list shows the new comics when the editor leaves too early', async ({
    page,
  }) => {
    await page.goto('/admin');
    await main(page).getByRole('link', { name: 'Masovni uvoz' }).click();
    await expectTitle(page, 'Masovni uvoz');
    const { input, confirm } = parts(page);
    const release = await holdRequests(page, SAVE_API);
    await input.setInputFiles(csv(comics(1)));
    await confirm.click();
    await expect(page.getByText('Uvozim stripove…')).toBeVisible();

    const refreshed = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/admin',
    );
    await page.goBack();
    await expectTitle(page, 'Stripovi');
    await (await refreshed).finished();
    await expect(ownRow(page, id)).toHaveCount(0);
    release();
    await expect(ownRow(page, id)).toHaveCount(1);
  });

  test('rules 18, 19 and 20: shows changes, stories and similar names', async ({
    page,
  }) => {
    const publisherId = await addPublisher(page, publisher);
    const seriesId = await addSeries(page, series, publisherId);
    await addAuthor(page, `Sara Lindić ${id}`);
    await addEdition(page, seriesId, `Svetionik ${id}`, {
      number: 12,
      year: 2024,
    });
    await open(page);
    const { input, news, works, changed, added } = parts(page);
    const line = (name: string, ...cells: (string | number)[]) =>
      [publisher, name, ...cells].join(';');
    await input.setInputFiles(
      raw(
        [
          HEADER,
          line(series, 12, `Svetionik ${id}`, 2025, 96, '', `Druga ${id}`),
          line(`${series}!`, 1, `Tvrdi ${id}`, '', '', '', `Svetionik ${id}`),
          line(
            `${series}!`,
            2,
            `Prvi ${id}`,
            '',
            '',
            `Sara Lindic ${id}:boja`,
            `Priča ${id}`,
          ),
          line(`${series}!`, 3, `Drugi ${id}`, '', '', '', `Priča ${id}`),
        ].join('\n'),
      ),
    );

    await expect(changed.getByRole('term')).toHaveText([
      'Godina',
      'Broj strana',
    ]);
    await expect(changed.getByRole('definition')).toHaveText([
      /staro: 2024.*novo: 2025/,
      /staro: prazno.*novo: 96/,
    ]);
    await expect(works.getByRole('listitem')).toHaveText([
      new RegExp(
        `^Red 2.*Ostaje kod svog dela: Svetionik ${id}\\. Vezu menja samo forma\\.$`,
      ),
      new RegExp(`^Red 3.*Ista priča kao: ${series} 12, Svetionik ${id}$`),
      new RegExp(`^Red 4.*Novo delo: Priča ${id}$`),
      new RegExp(`^Red 5.*Ista priča kao red 4$`),
    ]);
    await expect(news).toContainText(`Liči na: ${series}, ${publisher}`);
    await expect(news).toContainText(`Liči na: Sara Lindić ${id}`);
    await expect(news.getByRole('heading', { name: 'Izdavači' })).toHaveCount(
      0,
    );
    await expect(added.getByRole('listitem')).toHaveCount(3);
  });

  test('rule 22: says when there is nothing to import', async ({ page }) => {
    await open(page);
    const { input, confirm, done } = parts(page);
    const file = csv(comics(1));
    await input.setInputFiles(file);
    await confirm.click();
    await expect(done).toBeVisible();

    await input.setInputFiles(file);
    await expect(page.getByRole('heading', { name: NOTHING })).toBeFocused();
    await expect(confirm).toHaveCount(0);
    await expect(done).toHaveCount(0);
  });

  test('rule 20: shows 100 comics at a time', async ({ page }) => {
    await open(page);
    const { input, added, more } = parts(page);
    await input.setInputFiles(csv(comics(201)));
    const items = added.getByRole('listitem');
    await expect(items).toHaveCount(100);
    await more.click();
    await expect(items).toHaveCount(200);
    await expect(items.nth(100)).toBeFocused();
    await more.click();
    await expect(items).toHaveCount(201);
    await expect(more).toHaveCount(0);
  });

  test('rule 2: imports what was checked, though the file changed', async ({
    page,
  }, testInfo) => {
    const path = testInfo.outputPath('stripovi.csv');
    await writeFile(path, csv(comics(1)).buffer);
    await open(page);
    const { input, confirm, done } = parts(page);
    await input.setInputFiles(path);
    await expect(confirm).toBeEnabled();
    await writeFile(path, csv(comics(3)).buffer);
    await confirm.click();
    await expect(done).toContainText('Novi stripovi: 1.');
    expect(await found(page)).toBe(1);
  });
});

test.describe('a file with errors', () => {
  test('rule 21: shows the row, the column and the text', async ({ page }) => {
    await open(page);
    const { input, problems, confirm, preview } = parts(page);
    await input.setInputFiles(
      csv([
        { number: 1, title: `Magla ${id}`, year: 1800 },
        { number: 1, title: `Magla ${id}` },
        { number: 2, title: `Brod ${id}`, authors: 'Vesna Murat' },
        { title: `Magla ${id}` },
      ]),
    );
    await expect(
      problems.getByRole('heading', { name: 'Greške u fajlu' }),
    ).toBeFocused();
    await expect(problems).toContainText('Grešaka: 5.');
    await expect(problems.getByRole('listitem')).toHaveText([
      'Red 2kolona godinaGodina je od 1900 do 2100.',
      `Red 2kolona brojU serijalu već postoji „Magla ${id}“ u redu 5. Proveri broj ili unesi strip kroz formu.`,
      'Red 3Ovaj strip je već u redu 2.',
      'Red 4kolona autoriAutor se piše kao „Vesna Murat:scenario“, a uloge su scenario, crtež i boja.',
      `Red 5kolona brojU serijalu već postoji „Magla ${id}“ u redu 2. Proveri broj ili unesi strip kroz formu.`,
    ]);
    await expect(confirm).toHaveCount(0);
    await expect(preview).toHaveCount(0);
  });

  test('rule 12: names the comic from the catalog', async ({ page }) => {
    const publisherId = await addPublisher(page, publisher);
    const seriesId = await addSeries(page, series, publisherId);
    await addEdition(page, seriesId, `Magla ${id}`, { number: 12 });
    await addEdition(page, seriesId, `Brod ${id}`);
    await open(page);
    const { input, problems } = parts(page);
    await input.setInputFiles(
      csv([{ title: `Magla ${id}` }, { number: 3, title: `Brod ${id}` }]),
    );
    await expect(problems).toContainText(`„Magla ${id}“ sa brojem 12.`);
    await expect(problems).toContainText(`„Brod ${id}“ bez broja.`);
  });

  test('rule 21: shows the first 100 errors', async ({ page }) => {
    await open(page);
    const { input, problems } = parts(page);
    await input.setInputFiles(
      csv(comics(137).map((comic) => ({ ...comic, year: 'x' }))),
    );
    await expect(problems).toContainText('Grešaka: 137. Ovde je prvih 100.');
    await expect(problems.getByRole('listitem')).toHaveCount(100);
  });

  test('rules 8 and 21: wrong columns are shown together', async ({ page }) => {
    await open(page);
    const { input, problems } = parts(page);
    await input.setInputFiles(
      raw('izdavac;serijal;broj;broj;naziv\na;b;1;2;c'),
    );
    await expect(problems).toBeFocused();
    await expect(problems.getByRole('listitem')).toHaveText([
      'Kolona „broj“ postoji dva puta.',
      'Nepoznata kolona „naziv“.',
      'Fali kolona „naslov“.',
    ]);
    await expect(problems).toContainText('Ispravi fajl i izaberi ga ponovo.');
  });

  for (const { what, file, text } of [
    {
      what: 'a broken row',
      file: raw(`${HEADER}\na;b;1;c;;;;;višak`),
      text: 'Red 2: Fajl ne može da se pročita.',
    },
    { what: 'broken JSON', file: raw('{', 'a.json'), text: 'Fajl ne može' },
    {
      what: 'no comics',
      file: raw(HEADER),
      text: 'U fajlu nema nijednog stripa.',
    },
    {
      what: 'another encoding',
      file: { ...raw(''), buffer: Buffer.from([0xe8, 0x3b]) },
      text: 'Fajl nije u UTF-8 zapisu. U Excelu izaberi „CSV UTF-8“.',
    },
  ]) {
    test(`rule 21: says that the file has ${what}`, async ({ page }) => {
      await open(page);
      const { input, problems } = parts(page);
      await input.setInputFiles(file);
      await expect(problems.getByRole('listitem')).toContainText(text);
    });
  }

  test('rules 8 and 9: a JSON file has items and fields', async ({ page }) => {
    await open(page);
    const { input, problems } = parts(page);
    const comic = {
      izdavac: publisher,
      serijal: series,
      broj: 1,
      naslov: `Magla ${id}`,
    };
    await input.setInputFiles(
      raw(JSON.stringify([comic, { ...comic, naziv: 'x' }]), 'stripovi.JSON'),
    );
    await expect(problems.getByRole('listitem')).toHaveText([
      'Stavka 2kolona nazivNepoznato polje „naziv“.',
    ]);
    await input.setInputFiles(
      raw(JSON.stringify([comic, comic]), 'stripovi.json'),
    );
    await expect(problems.getByRole('listitem')).toHaveText([
      'Stavka 2Ovaj strip je već u stavci 1.',
    ]);
  });
});

test.describe('choosing a file', () => {
  test('rule 23: a wrong type or size is not sent', async ({ page }) => {
    let sent = 0;
    await page.route(PREVIEW_API, (route) => {
      sent += 1;
      return route.continue();
    });
    await open(page);
    const { input, preview } = parts(page);
    await input.setInputFiles(csv(comics(1)));
    await expect(preview).toBeVisible();

    await input.setInputFiles(raw('x', 'stripovi.xlsx'));
    await expect(page.getByText(FILE_TYPE)).toBeVisible();
    await expect(input).toHaveAccessibleDescription(FILE_TYPE);
    await expect(preview).toHaveCount(0);
    await input.setInputFiles({
      ...raw(''),
      buffer: Buffer.alloc(2 * 1024 * 1024 + 1, 'a'),
    });
    await expect(page.getByText(FILE_TOO_BIG)).toBeVisible();
    await expect(page.getByText(FILE_TYPE)).toHaveCount(0);
    expect(sent).toBe(1);
  });

  test('rule 5: a file of exactly 2 MB is sent', async ({ page }) => {
    await open(page);
    const { input, preview } = parts(page);
    const { buffer } = csv(comics(1));
    await input.setInputFiles({
      ...raw(''),
      buffer: Buffer.concat([
        buffer,
        Buffer.alloc(2 * 1024 * 1024 - buffer.length, ' '),
      ]),
    });
    await expect(preview).toBeVisible();
  });

  test('rule 23: takes the first dropped file, and only in the frame', async ({
    page,
  }) => {
    await open(page);
    const { preview } = parts(page);
    const first = csv(comics(1), 'prvi.csv');
    expect(await drop(page, 'h1', [first])).toEqual([true, true]);
    await expect(preview).toHaveCount(0);
    expect(
      await drop(page, 'text=Prevuci CSV ili JSON fajl ovde', [
        first,
        csv(comics(2), 'drugi.csv'),
      ]),
    ).toEqual([true, true]);
    await expect(preview).toContainText('Fajl: prvi.csv');
  });

  test('rule 23: nothing can be pressed twice', async ({ page }) => {
    await open(page);
    const { input, confirm, preview, done } = parts(page);
    const releaseCheck = await holdRequests(page, PREVIEW_API);
    await input.setInputFiles(csv(comics(1)));
    await expect(page.getByText('Proveravam fajl…')).toBeVisible();
    await expect(input).toBeDisabled();
    releaseCheck();
    await expect(preview).toBeVisible();

    let saves = 0;
    page.on('request', (request) => {
      saves += request.url().endsWith('/admin/import') ? 1 : 0;
    });
    const releaseSave = await holdRequests(page, SAVE_API);
    await confirm.dblclick();
    await expect(page.getByText('Uvozim stripove…')).toBeVisible();
    await expect(confirm).toBeDisabled();
    await expect(input).toBeDisabled();
    releaseSave();
    await expect(done).toBeVisible();
    expect(saves).toBe(1);
  });

  test('rule 24: the same file can be chosen after it is fixed', async ({
    page,
  }, testInfo) => {
    const path = testInfo.outputPath('stripovi.csv');
    await writeFile(path, csv([{ title: `Magla ${id}`, year: 1 }]).buffer);
    await open(page);
    const { input, problems, preview } = parts(page);
    await input.setInputFiles(path);
    await expect(problems).toBeVisible();
    await writeFile(path, csv([{ title: `Magla ${id}` }]).buffer);
    await input.setInputFiles(path);
    await expect(preview).toBeVisible();
    await expect(problems).toHaveCount(0);
  });
});

test.describe('when it fails', () => {
  test('rule 3: the catalog changed after the check', async ({ page }) => {
    await open(page);
    const { input, confirm, retry, preview, done } = parts(page);
    await input.setInputFiles(csv(comics(1)));
    await expect(confirm).toBeEnabled();
    await addPublisher(page, publisher);
    await confirm.click();
    await expect(page.getByText(CHANGED)).toBeFocused();
    await expect(preview).toHaveCount(0);
    expect(await found(page)).toBe(0);

    await retry.click();
    await expect(preview).toBeVisible();
    await expect(page.getByText(CHANGED)).toHaveCount(0);
    await confirm.click();
    await expect(done).toBeVisible();
  });

  for (const answer of ['nothing', '500'] as const) {
    test(`rule 26: ${answer} instead of an answer to the import`, async ({
      page,
    }) => {
      await open(page);
      const { input, confirm, retry, preview } = parts(page);
      await input.setInputFiles(csv(comics(1)));
      await page.route(SAVE_API, async (route) => {
        // It is saved, only the answer gets lost.
        await route.fetch();
        await (answer === '500'
          ? route.fulfill({ status: 500 })
          : route.abort());
      });
      await confirm.click();
      await expect(page.getByText(UNKNOWN)).toBeFocused();
      await expect(preview).toHaveCount(0);
      await retry.click();
      await expect(page.getByRole('heading', { name: NOTHING })).toBeVisible();
    });
  }

  test('rule 26: the check fails, and works again', async ({ page }) => {
    await open(page);
    const { input, retry, preview } = parts(page);
    await page.route(PREVIEW_API, (route) => route.abort(), { times: 1 });
    await input.setInputFiles(csv(comics(1)));
    await expect(page.getByText(BROKEN)).toBeFocused();
    await retry.click();
    await expect(preview).toBeVisible();
  });

  test('rule 26: the preview stays when the editor may not import', async ({
    page,
  }) => {
    await open(page);
    const { input, confirm, preview, done, retry } = parts(page);
    await input.setInputFiles(csv(comics(1)));
    await expect(confirm).toBeEnabled();
    setRole(editor, false);
    await confirm.click();
    await expect(page.getByText(NOT_EDITOR)).toBeFocused();
    await expect(preview).toBeVisible();
    await expect(retry).toHaveCount(0);

    setRole(editor, true);
    const cookies = await page.context().cookies();
    await page.context().clearCookies();
    await confirm.click();
    await expect(page.getByText(SIGNED_OUT_DELETING)).toBeFocused();
    await expect(preview).toBeVisible();

    await page.context().addCookies(cookies);
    await confirm.click();
    await expect(done).toBeVisible();
  });
});

test('rule 27: both examples are the same and have no errors', async ({
  page,
}) => {
  await open(page);
  const { input, preview, added } = parts(page);
  const lists: string[][] = [];
  for (const type of ['CSV', 'JSON']) {
    if (type === 'JSON') {
      // The help closes itself once a file is chosen.
      await page.getByText('Kako izgleda fajl').click();
    }
    const downloading = page.waitForEvent('download');
    await page.getByRole('link', { name: `Primer ${type}` }).click();
    const download = await downloading;
    const name = `stripoteka-primer.${type.toLowerCase()}`;
    expect(download.suggestedFilename()).toBe(name);
    const buffer = await readFile(await download.path());
    if (type === 'CSV') {
      expect(buffer.subarray(0, 3).toString('hex')).toBe('efbbbf');
      expect(buffer.toString()).toContain('izdavac;serijal');
    }
    await input.setInputFiles({ name, mimeType: 'text/plain', buffer });
    await expect(preview).toContainText(name);
    lists.push(
      await added.getByRole('listitem').getByRole('paragraph').allInnerTexts(),
    );
  }
  const withoutPlaces = lists.map((texts) =>
    texts.map((text) => text.replace(/^(Red|Stavka) \d+\s*/, '')),
  );
  expect(withoutPlaces[0]).toHaveLength(6);
  expect(withoutPlaces[1]).toEqual(withoutPlaces[0]);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('rule 28: everything fits', async ({ page }) => {
    await open(page);
    const { input, added, problems } = parts(page);
    await expectFits(page);
    const long = `${'Predugačkareč'.repeat(9)} ${id}`;
    await input.setInputFiles(
      csv(
        [{ number: 1, title: long, authors: `${long.slice(0, 90)}:scenario` }],
        `${'dugačko-ime'.repeat(12)}.csv`,
      ),
    );
    await expect(added).toBeVisible();
    await expectFits(page);
    await input.setInputFiles(
      raw(JSON.stringify([{ ['naziv'.repeat(30)]: 'x' }]), 'stripovi.json'),
    );
    await expect(problems).toBeVisible();
    await expectFits(page);
  });

  test('rule 28: works with the keyboard only', async ({ page }) => {
    await open(page);
    const { input, confirm, done } = parts(page);
    await tabTo(input);
    const choosing = page.waitForEvent('filechooser');
    await page.keyboard.press('Space');
    await (await choosing).setFiles(csv(comics(1)));
    await expect(confirm).toBeEnabled();
    await tabTo(confirm);
    await page.keyboard.press('Enter');
    await expect(done).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/admin');
  });
});
