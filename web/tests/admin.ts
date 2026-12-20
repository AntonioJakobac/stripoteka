import { randomUUID } from 'node:crypto';
import { expect, type Page } from '@playwright/test';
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
