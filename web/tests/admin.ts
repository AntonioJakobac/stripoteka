import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
import {
  expectNoSidewaysScroll,
  holdRequests,
  type NewAccount,
} from './account';
import { runSql } from './database';

export const main = (page: Page) => page.getByRole('main');
export const rowNames = (page: Page) => main(page).getByRole('rowheader');

export const expectTitle = (page: Page, title: string) =>
  expect(main(page).getByRole('heading', { level: 1 })).toHaveText(title);

/** Every record a test adds has this in its name, so `deleteRecords` can find it. */
export const newRecordId = () => randomUUID().slice(0, 8);

export function deleteRecords(id: string) {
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
          `DELETE FROM "${table}" WHERE "${column}" ILIKE '%${id}%';`,
      )
      .join('\n'),
  );
}

async function add(page: Page, kind: string, data: object) {
  const response = await page.request.post(`/api/admin/${kind}`, { data });
  expect(response.status(), await response.text()).toBe(201);
  return ((await response.json()) as { id: number }).id;
}

export const addPublisher = (page: Page, name: string, more: object = {}) =>
  add(page, 'publishers', { name, website: null, description: null, ...more });

export const addSeries = (
  page: Page,
  name: string,
  publisherId: number,
  more: object = {},
) =>
  add(page, 'series', {
    name,
    altNames: [],
    description: null,
    finished: false,
    publisherId,
    ...more,
  });

export const addAuthor = (page: Page, name: string) =>
  add(page, 'authors', { name });

export const addEdition = (
  page: Page,
  seriesId: number,
  title: string,
  more: object = {},
) =>
  add(page, 'editions', {
    title,
    number: null,
    year: null,
    pageCount: null,
    series: { kind: 'existing', id: seriesId },
    authors: [],
    work: { kind: 'new', title: null, year: null, description: null },
    ...more,
  });

export const NAME_LENGTH = 'Naziv ima od 1 do 100 znakova.';
export const AUTHOR_NAME_LENGTH = 'Ime ima od 1 do 100 znakova.';
export const NAME_TAKEN = 'To već postoji u katalogu.';
export const NO_LETTERS = 'Upiši bar jedno slovo ili cifru.';
export const LATIN_ONLY = 'Koristi latinicu.';
export const PUBLISHER_REQUIRED = 'Izaberi izdavača.';
export const ALT_NAMES = 'Najviše 10 naziva, svaki do 100 znakova.';
export const DESCRIPTION_LENGTH = 'Opis ima najviše 2000 znakova.';
export const WEBSITE_INVALID = 'Upiši celu adresu, npr. https://primer.rs';
export const CHOICE_GONE = 'To je u međuvremenu obrisano. Izaberi drugo.';
export const SIGNED_OUT =
  'Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.';
export const SIGNED_OUT_DELETING =
  'Prijava je istekla. Prijavi se u novoj kartici, pa probaj ponovo.';
export const NOT_EDITOR = 'Više nemaš pravo da menjaš katalog.';
export const GONE = 'Ovo je u međuvremenu obrisano.';

/** What is not the id of any record. */
export const MISSING_IDS = [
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
];

export const deletion = (page: Page) =>
  page.getByRole('region', { name: 'Brisanje' });
export const formAlert = (page: Page) =>
  main(page).locator('form').first().getByRole('alert');
export const ownRow = (page: Page, name: string) =>
  rowNames(page).filter({ hasText: name });

export async function read(page: Page, { api }: { api: string }, id: number) {
  const response = await page.request.get(`/api/admin/${api}/${id}`);
  expect(response.status()).toBe(200);
  return (await response.json()) as Record<string, unknown>;
}

export const setRole = ({ email }: NewAccount, isEditor: boolean) =>
  runSql(
    `UPDATE "User" SET "isEditor" = ${isEditor} WHERE "email" = '${email}';`,
  );

/** Remembers the method of every write, and keeps them waiting for `release`. */
export async function holdWrites(page: Page, { api }: { api: string }) {
  const methods: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes(`/api/admin/${api}`)) {
      methods.push(request.method());
    }
  });
  const release = await holdRequests(page, `**/api/admin/${api}**`);
  return { methods, release };
}

/** Nothing sticks out of a narrow page, and everything is big enough for a finger. */
export async function expectFits(page: Page) {
  await expectNoSidewaysScroll(page);
  const controls = main(page).locator(
    'form a, button, select, textarea, input:not([type=checkbox], [type=radio], [type=file]), label:has(input)',
  );
  for (const control of await controls.all()) {
    const box = (await control.boundingBox())!;
    expect.soft(box.height).toBeGreaterThanOrEqual(44);
    expect.soft(box.x + box.width).toBeLessThanOrEqual(390);
  }
}

export type TestFile = { name: string; mimeType: string; buffer: Buffer };

/** Drops files the way the browser does, on what `target` finds. */
export async function drop(page: Page, target: string, files: TestFile[]) {
  const transfer = await page.evaluateHandle(
    (items) => {
      const data = new DataTransfer();
      for (const { name, mimeType, base64 } of items) {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
        data.items.add(new File([bytes], name, { type: mimeType }));
      }
      return data;
    },
    files.map(({ buffer, ...file }) => ({
      ...file,
      base64: buffer.toString('base64'),
    })),
  );
  const isStopped = (type: string) =>
    page.locator(target).evaluate(
      (element, { name, dataTransfer }) =>
        !element.dispatchEvent(
          new DragEvent(name, {
            bubbles: true,
            cancelable: true,
            dataTransfer,
          }),
        ),
      { name: type, dataTransfer: transfer },
    );
  return [await isStopped('dragover'), await isStopped('drop')];
}
