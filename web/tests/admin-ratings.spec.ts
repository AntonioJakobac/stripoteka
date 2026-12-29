import { expect, type Page, test } from '@playwright/test';
import {
  BROKEN,
  createAccount,
  expectError,
  expectNoSidewaysScroll,
  fillSignIn,
  form,
  holdRequests,
  tabTo,
} from './account';
import {
  deleteRecords,
  main,
  newRecordId,
  NOT_EDITOR,
  setRole,
  SIGNED_OUT,
  SIGNED_OUT_DELETING,
} from './admin';
import { runSql, TEST_EMAIL_PREFIX } from './database';

const RATE_FIRST = 'Prvo oceni strip, pa napiši utisak.';
const REVIEW_LENGTH = 'Utisak ima od 1 do 1000 znakova.';
const REMOVE_BOTH = 'Obrisati ocenu i utisak?';
const REMOVE_REVIEW = 'Obrisati utisak?';
const NONE = 'Još nema utisaka.';
const API = '**/api/me/ratings/**';

type Reader = { value: number; review?: string };

let id: string;
let comic: string;

/** A story with two editions, and with what others think of it. The last reader is the newest. */
function addStory(readers: Reader[] = []) {
  const users = readers.map(
    (_, index) =>
      `('${TEST_EMAIL_PREFIX}${id}-${index}@primer.rs', 'Čitač ${id} ${index}', 'citac-${id}-${index}', 'x')`,
  );
  const ratings = readers.map(({ value, review }, index) => {
    const text = review === undefined ? 'NULL' : `'${review}'`;
    const time =
      review === undefined
        ? 'NULL'
        : `TIMESTAMP '2026-01-01' + INTERVAL '${index} hours'`;
    return `INSERT INTO "Rating" ("value", "review", "reviewedAt", "updatedAt", "userId", "workId")
      SELECT ${value}, ${text}, ${time}, now(), u."id", w."id" FROM "User" u, "Work" w
      WHERE u."slug" = 'citac-${id}-${index}' AND w."title" = 'Priča ${id}';`;
  });
  runSql(
    [
      `INSERT INTO "Publisher" ("name", "slug") VALUES ('Kula ${id}', 'kula-${id}');`,
      `INSERT INTO "Series" ("name", "slug", "publisherId") SELECT 'Serija ${id}', 'serija-${id}', "id" FROM "Publisher" WHERE "slug" = 'kula-${id}';`,
      `INSERT INTO "Work" ("title") VALUES ('Priča ${id}');`,
      ...['meki', 'tvrdi'].map(
        (cover) =>
          `INSERT INTO "Edition" ("title", "slug", "seriesId", "workId") SELECT 'Priča ${id} ${cover}', '${cover}-${id}', s."id", w."id" FROM "Series" s, "Work" w WHERE s."slug" = 'serija-${id}' AND w."title" = 'Priča ${id}';`,
      ),
      users.length > 0
        ? `INSERT INTO "User" ("email", "shelfName", "slug", "passwordHash") VALUES ${users.join(', ')};`
        : '',
      ...ratings,
    ].join('\n'),
  );
}

test.beforeEach(() => {
  id = newRecordId();
  comic = `/strip/meki-${id}`;
});

test.afterEach(() => {
  runSql(
    `DELETE FROM "Rating" WHERE "workId" IN (SELECT "id" FROM "Work" WHERE "title" LIKE '%${id}');`,
  );
  deleteRecords(id);
});

const star = (page: Page, value: number) =>
  page.getByRole('button', { name: `Ocena ${value} od 5` });
const average = (page: Page) => page.getByTestId('average');
const field = (page: Page) =>
  page.getByRole('textbox', { name: 'Tvoj utisak' });
const own = (page: Page) => page.getByRole('region', { name: 'Tvoj utisak' });
const reviews = (page: Page) =>
  page.getByRole('region', { name: 'Utisci čitalaca' });
const button = (page: Page, name: string) =>
  main(page).getByRole('button', { name, exact: true });

async function expectRated(page: Page, value: number | null, word = '') {
  for (const number of [1, 2, 3, 4, 5]) {
    await expect(star(page, number)).toHaveAttribute(
      'aria-pressed',
      String(number === value),
    );
  }
  await expect(
    page.getByRole('region', { name: 'Koliko je prasnulo?' }),
  ).toContainText(word);
}

async function publish(page: Page, text: string) {
  await field(page).fill(text);
  await button(page, 'Objavi utisak').click();
  await expect(own(page)).toContainText(text);
  await expect(field(page)).toHaveCount(0);
}

/** What the same user does in another tab. */
async function changeElsewhere(
  page: Page,
  method: 'PUT' | 'DELETE',
  path = '',
  data?: object,
) {
  const slug = comic.split('/')[2];
  const edition = await (
    await page.request.get(`/api/editions/${slug}`)
  ).json();
  const response = await page.request.fetch(
    `/api/me/ratings/${edition.id}${path}`,
    { method, data },
  );
  expect(response.ok()).toBe(true);
}

test('rules 4, 7, 10, 14 and 18: a visitor sees what others think', async ({
  page,
}) => {
  addStory([
    { value: 5, review: '<b>Sjajno</b> https://primer.rs\n\nDrugi red' },
    { value: 4 },
    { value: 4, review: 'Dobar crtež' },
  ]);
  await page.goto(comic);

  await expect(average(page)).toHaveText('4,3');
  await expect(main(page)).toContainText('4,3 od 5, ocenila 3 čitaoca');
  const items = reviews(page).getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText(`Čitač ${id} 2 daje 4 od 5`);
  await expect(items.last()).toContainText(
    '<b>Sjajno</b> https://primer.rs\n\nDrugi red',
    { useInnerText: true },
  );
  await expect(items.last().getByRole('link')).toHaveCount(1);
  await expect(items.last().getByRole('link')).toHaveAttribute(
    'href',
    `/korisnik/citac-${id}-0`,
  );
  await expect(star(page, 1)).toHaveCount(0);
  await expect(field(page)).toHaveCount(0);
  await expect(reviews(page)).toContainText(
    'Utiske pišu čitaoci sa nalogom. Prijavi se i dodaj svoj.',
  );
  await expect(
    reviews(page).getByRole('link', { name: 'Prijavi se' }),
  ).toHaveAttribute('href', `/prijava?nazad=${encodeURIComponent(comic)}`);
});

test('rules 10, 11, 12 and 26: a click rates, changes and takes the rating away', async ({
  page,
  browser,
}) => {
  addStory([{ value: 5 }]);
  await createAccount(page.request);
  await page.goto(comic);
  await expectRated(page, null);
  await expect(own(page)).toHaveText(RATE_FIRST);

  await star(page, 2).click();
  await expectRated(page, 2, 'Hm…');
  await expect(average(page)).toHaveText('3,5');
  await expect(main(page)).toContainText('3,5 od 5, ocenila 2 čitaoca');

  await star(page, 5).click();
  await expectRated(page, 5, 'BUM!');
  await expect(average(page)).toHaveText('5,0');

  const context = await browser.newContext({
    javaScriptEnabled: false,
    storageState: await page.context().storageState(),
  });
  const plain = await context.newPage();
  await plain.goto(comic);
  await expectRated(plain, 5, 'BUM!');
  await expect(plain.getByText('5,0 od 5')).toBeVisible();
  await context.close();

  await star(page, 5).click();
  await expectRated(page, null);
  await expect(main(page)).toContainText('5,0 od 5, ocenio 1 čitalac');
  await page.reload();
  await expectRated(page, null);
});

test('rule 10: without ratings there is no average', async ({ page }) => {
  addStory();
  await page.goto(comic);
  await expect(reviews(page)).toContainText(NONE);
  await expect(reviews(page)).not.toContainText('Budi prvi.');
  await expect(average(page)).toHaveCount(0);
  await expect(main(page)).not.toContainText('od 5');
});

test('rules 8, 15, 16 and 19: writes, changes and deletes a review', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await expect(reviews(page)).toContainText(`${NONE} Budi prvi.`);
  await star(page, 4).click();
  await expect(button(page, 'Objavi utisak')).toBeDisabled();

  await publish(page, 'Crtež nosi priču.');
  await expect(own(page)).toBeFocused();
  await expect(reviews(page)).not.toContainText(NONE);
  await expect(reviews(page).getByRole('listitem')).toHaveCount(0);
  await page.reload();
  await expect(own(page)).toContainText('Crtež nosi priču.');
  await expect(reviews(page)).not.toContainText(NONE);

  await button(page, 'Izmeni').click();
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('Crtež nosi priču.');
  await field(page).fill('Nešto drugo');
  await button(page, 'Odustani').click();
  await expect(own(page)).toContainText('Crtež nosi priču.');
  await button(page, 'Izmeni').click();
  await field(page).fill('Ipak ne.');
  await button(page, 'Sačuvaj utisak').click();
  await expect(own(page)).toContainText('Ipak ne.');

  await button(page, 'Obriši').click();
  await expect(page.getByRole('group', { name: REMOVE_REVIEW })).toBeFocused();
  await button(page, 'Ne briši').click();
  await expect(own(page)).toContainText('Ipak ne.');
  await button(page, 'Obriši').click();
  await button(page, 'Da, obriši').click();
  await expect(field(page)).toHaveValue('');
  await expectRated(page, 4, 'Tras!');
  await expect(reviews(page)).toContainText(NONE);
});

test('rule 12: asks before a review goes away with the rating', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await star(page, 3).click();
  await publish(page, 'Može i bolje.');

  await star(page, 3).click();
  await expect(page.getByRole('group', { name: REMOVE_BOTH })).toBeFocused();
  await button(page, 'Ne briši').click();
  await expect(star(page, 3)).toBeFocused();
  await expectRated(page, 3, 'Može!');

  await star(page, 3).click();
  await button(page, 'Da, obriši').click();
  await expectRated(page, null);
  await expect(own(page)).toHaveText(RATE_FIRST);
  await expect(average(page)).toHaveCount(0);
});

test('rule 9: asks about a review that was written in another tab', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await star(page, 3).click();
  await expectRated(page, 3);
  await field(page).fill('Još pišem');
  await changeElsewhere(page, 'PUT', '/review', { review: 'Iz druge' });

  await star(page, 3).click();
  await expect(page.getByRole('group', { name: REMOVE_BOTH })).toBeVisible();
  await expect(page.getByText(BROKEN)).toHaveCount(0);
  await expect(field(page)).toHaveValue('Još pišem');
  await button(page, 'Da, obriši').click();
  await expectRated(page, null);
  await expect(field(page)).toHaveValue('Još pišem');
});

test('rules 5, 16 and 17: the text stays when the rating is gone', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await star(page, 3).click();
  await field(page).fill('Prvi deo');
  await star(page, 3).click();
  await expectRated(page, null);
  await expect(field(page)).toHaveValue('Prvi deo');
  await expect(own(page)).toContainText(RATE_FIRST);
  await expect(button(page, 'Objavi utisak')).toBeDisabled();

  await star(page, 4).click();
  await expectRated(page, 4);
  await changeElsewhere(page, 'DELETE');
  await button(page, 'Objavi utisak').click();
  await expect(own(page).getByText(RATE_FIRST)).toBeVisible();
  await expectRated(page, null);
  await expect(field(page)).toHaveValue('Prvi deo');

  await star(page, 4).click();
  await expect(own(page)).not.toContainText(RATE_FIRST);
  await button(page, 'Objavi utisak').click();
  await expect(own(page).getByRole('paragraph')).toHaveText('Prvi deo');
});

test('rules 6 and 17: says what is wrong with the length', async ({ page }) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await star(page, 3).click();
  await field(page).fill('😀'.repeat(1000));
  await expect(button(page, 'Objavi utisak')).toBeEnabled();
  await field(page).fill('😀'.repeat(1001));
  await expectError(field(page), REVIEW_LENGTH);
  await expect(button(page, 'Objavi utisak')).toBeDisabled();
  await field(page).fill('  \n ');
  await expectError(field(page), REVIEW_LENGTH);
});

test('rules 13 and 17: nothing is lost when the server does not save', async ({
  page,
}) => {
  addStory();
  const account = await createAccount(page.request);
  await page.goto(comic);
  await page.route(API, (route) => route.fulfill({ status: 500 }));
  await star(page, 3).click();
  await expect(main(page).getByRole('alert').first()).toHaveText(`${BROKEN}.`);
  await expectRated(page, null);
  await page.unroute(API);
  await star(page, 3).click();
  await expectRated(page, 3);
  await expect(page.getByText(BROKEN)).toHaveCount(0);

  await field(page).fill('Važan tekst');
  await page.route(API, (route) => route.fulfill({ status: 500 }));
  await button(page, 'Objavi utisak').click();
  await expect(own(page).getByRole('alert')).toHaveText(BROKEN);
  await page.unroute(API);

  await page.context().clearCookies();
  await button(page, 'Objavi utisak').click();
  await expect(own(page).getByRole('alert')).toHaveText(SIGNED_OUT);
  await expect(field(page)).toHaveValue('Važan tekst');

  await star(page, 1).click();
  await page.getByRole('link', { name: 'Prijavi se ponovo' }).click();
  await fillSignIn(page, account);
  await form(page).signIn.click();
  await expect(page).toHaveURL(comic);
  await expectRated(page, 3, 'Može!');
});

test('rule 13: notices that it was saved when the answer is lost', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await page.route(API, async (route) => {
    if (route.request().method() === 'GET') {
      await route.fallback();
    } else {
      await route.fetch();
      await route.abort();
    }
  });
  await star(page, 5).click();
  await expectRated(page, 5, 'BUM!');
  await publish(page, 'Stiglo je.');
  await button(page, 'Obriši').click();
  await button(page, 'Da, obriši').click();
  await expect(field(page)).toBeVisible();
  await star(page, 5).click();
  await expectRated(page, null);
  await expect(page.getByText(BROKEN)).toHaveCount(0);
});

test('rule 13: the buttons and the form wait for each other', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await star(page, 3).click();
  await field(page).fill('Tekst');
  const sent: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/me/ratings/')) {
      sent.push(request.method());
    }
  });
  const release = await holdRequests(page, API);
  await star(page, 4).dblclick();
  await expect(star(page, 1)).toBeDisabled();
  await expect(button(page, 'Objavi utisak')).toBeDisabled();
  release();
  await expectRated(page, 4, 'Tras!');
  expect(sent).toEqual(['PUT']);
  await expect(button(page, 'Objavi utisak')).toBeEnabled();
});

test('rules 14 and 15: 20 on a page, without my own', async ({ page }) => {
  addStory(
    Array.from({ length: 21 }, (_, index) => ({
      value: 4,
      review: `Utisak broj ${index + 1}.`,
    })),
  );
  await createAccount(page.request);
  await changeElsewhere(page, 'PUT', '', { value: 1 });
  await changeElsewhere(page, 'PUT', '/review', { review: 'Moj utisak' });
  await page.goto(comic);
  const items = reviews(page).getByRole('listitem');
  await expect(items).toHaveCount(20);
  await expect(items.first()).toContainText('Utisak broj 21.');
  await expect(items.filter({ hasText: 'Moj utisak' })).toHaveCount(0);
  await expect(own(page)).toContainText('Moj utisak');

  await reviews(page).getByRole('link', { name: 'Sledeća' }).click();
  await expect(page).toHaveURL(`${comic}?utisci=2#utisci`);
  await expect(items).toHaveCount(1);
  await expect(reviews(page)).toBeInViewport();

  await page.goto(`${comic}?utisci=999`);
  await expect(items).toHaveCount(1);
  await page.goto(`${comic}?utisci=x`);
  await expect(items).toHaveCount(20);
});

test('rules 1 and 26: another edition and the back button show the new state', async ({
  page,
}) => {
  addStory();
  await createAccount(page.request);
  await page.goto(comic);
  await page.getByRole('link', { name: `Priča ${id} tvrdi` }).click();
  await expect(page).toHaveURL(`/strip/tvrdi-${id}`);
  await star(page, 4).click();
  await publish(page, 'Isti utisak');

  await page.goBack();
  await expect(page).toHaveURL(comic);
  await expectRated(page, 4, 'Tras!');
  await expect(own(page)).toContainText('Isti utisak');
  await expect(average(page)).toHaveText('4,0');
});

test.describe('what is open or said does not outlive its reason', () => {
  const question = (page: Page, name: string) =>
    page.getByRole('group', { name });
  const fail = (page: Page) =>
    page.route(API, (route) => route.fulfill({ status: 500 }));
  const moveTo = (story: string) =>
    runSql(
      `UPDATE "Edition" SET "workId" = (SELECT "id" FROM "Work" WHERE "title" = '${story} ${id}') WHERE "slug" = 'meki-${id}';`,
    );

  /** Another story, which the same user has rated and reviewed. */
  async function addReviewedStory(page: Page) {
    runSql(`INSERT INTO "Work" ("title") VALUES ('Nova ${id}');`);
    moveTo('Nova');
    await changeElsewhere(page, 'PUT', '', { value: 5 });
    await changeElsewhere(page, 'PUT', '/review', { review: 'O novoj' });
    moveTo('Priča');
  }

  test.beforeEach(async ({ page }) => {
    addStory();
    await createAccount(page.request);
    await page.goto(comic);
    await star(page, 3).click();
    await expectRated(page, 3);
  });

  test('rules 8 and 12: a question does not come back with a new review', async ({
    page,
  }) => {
    await publish(page, 'Prvi');
    await button(page, 'Obriši').click();
    await star(page, 3).click();
    await question(page, REMOVE_BOTH)
      .getByRole('button', { name: 'Da, obriši' })
      .click();
    await expectRated(page, null);
    await star(page, 3).click();
    await publish(page, 'Drugi');
    await expect(page.getByRole('group')).toHaveCount(0);

    await star(page, 3).click();
    await expect(question(page, REMOVE_BOTH)).toBeVisible();
    await button(page, 'Obriši').click();
    await question(page, REMOVE_REVIEW)
      .getByRole('button', { name: 'Da, obriši' })
      .click();
    await publish(page, 'Treći');
    await expect(page.getByRole('group')).toHaveCount(0);
  });

  test('rule 9: a refusal that became a question is not an error later', async ({
    page,
  }) => {
    await changeElsewhere(page, 'PUT', '/review', { review: 'Iz druge' });
    await star(page, 3).click();
    await expect(question(page, REMOVE_BOTH)).toBeVisible();
    await button(page, 'Ne briši').click();
    await button(page, 'Obriši').click();
    await button(page, 'Da, obriši').click();
    await expect(field(page)).toBeVisible();
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 17: an error goes away with the change that caused it', async ({
    page,
  }) => {
    await publish(page, 'Stari');
    await fail(page);
    await button(page, 'Izmeni').click();
    await field(page).fill('Novi');
    await button(page, 'Sačuvaj utisak').click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await button(page, 'Odustani').click();
    await expect(own(page)).toContainText('Stari');
    await expect(page.getByText(BROKEN)).toHaveCount(0);

    await button(page, 'Obriši').click();
    await button(page, 'Da, obriši').click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await page.unroute(API);
    await button(page, 'Izmeni').click();
    await field(page).fill('Novi');
    await button(page, 'Sačuvaj utisak').click();
    await expect(own(page)).toContainText('Novi');
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 17: an error of a deletion does not come back under a new review', async ({
    page,
  }) => {
    await publish(page, 'Stari');
    await fail(page);
    await button(page, 'Obriši').click();
    await button(page, 'Da, obriši').click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await button(page, 'Obriši').click();
    await expect(page.getByText(BROKEN)).toHaveCount(0);
    await button(page, 'Da, obriši').click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await page.unroute(API);

    await star(page, 3).click();
    await button(page, 'Da, obriši').click();
    await expectRated(page, null);
    await star(page, 3).click();
    await publish(page, 'Novi');
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 9: says so when the review that stopped the change is gone', async ({
    page,
  }) => {
    await changeElsewhere(page, 'PUT', '/review', { review: 'Iz druge' });
    await page.route(API, async (route) => {
      const response = await route.fetch();
      if (response.status() === 409) {
        await changeElsewhere(page, 'DELETE', '/review');
      }
      await route.fulfill({ response });
    });
    await star(page, 3).click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await publish(page, 'Tekst');
    await expect(page.getByRole('group')).toHaveCount(0);
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 12: an error of the rating goes away when the question opens', async ({
    page,
  }) => {
    await publish(page, 'Tekst');
    await fail(page);
    await star(page, 4).click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await star(page, 3).click();
    await expect(question(page, REMOVE_BOTH)).toBeVisible();
    await expect(page.getByText(BROKEN)).toHaveCount(0);
    await button(page, 'Ne briši').click();
    await expect(page.getByText(BROKEN)).toHaveCount(0);
    await star(page, 4).click();
    await expect(page.getByText(BROKEN)).toBeVisible();
  });

  test('rule 9: a rating that is already gone is not an error', async ({
    page,
  }) => {
    await changeElsewhere(page, 'PUT', '/review', { review: 'Iz druge' });
    await page.route(API, async (route) => {
      const response = await route.fetch();
      if (response.status() === 409) {
        await changeElsewhere(page, 'DELETE', '?withReview=true');
      }
      await route.fulfill({ response });
    });
    await star(page, 3).click();
    await expectRated(page, null);
    await expect(button(page, 'Objavi utisak')).toHaveCount(0);
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  test('rule 12: does not ask about the review of another story', async ({
    page,
  }) => {
    await addReviewedStory(page);
    moveTo('Nova');
    await star(page, 3).click();
    await expect(own(page)).toContainText('O novoj');
    await expectRated(page, 5);
    await expect(page.getByRole('group')).toHaveCount(0);
  });

  test('rule 8: an open question does not move to another story', async ({
    page,
  }) => {
    await publish(page, 'O staroj');
    await addReviewedStory(page);
    await button(page, 'Obriši').click();
    await expect(question(page, REMOVE_REVIEW)).toBeVisible();
    moveTo('Nova');
    await star(page, 4).click();
    await expect(own(page)).toContainText('O novoj');
    await expectRated(page, 4);
    await expect(page.getByRole('group')).toHaveCount(0);
  });

  test('rule 13: a question waits while something is being saved', async ({
    page,
  }) => {
    await publish(page, 'Tekst');
    await button(page, 'Obriši').click();
    let release = await holdRequests(page, API);
    await star(page, 4).click();
    await expect(button(page, 'Da, obriši')).toBeDisabled();
    release();
    await expectRated(page, 4);
    await button(page, 'Ne briši').click();
    await page.unroute(API);

    await button(page, 'Izmeni').click();
    await star(page, 4).click();
    await field(page).fill('Drugi tekst');
    release = await holdRequests(page, API);
    await button(page, 'Sačuvaj utisak').click();
    await expect(button(page, 'Da, obriši')).toBeDisabled();
    release();
    await expect(button(page, 'Da, obriši')).toBeEnabled();
  });

  test('rule 17: says what to do when the comic moved to another story', async ({
    page,
  }) => {
    await field(page).fill('Važan tekst');
    runSql(
      `INSERT INTO "Work" ("title") VALUES ('Nova ${id}');
       UPDATE "Edition" SET "workId" = (SELECT "id" FROM "Work" WHERE "title" = 'Nova ${id}') WHERE "slug" = 'meki-${id}';`,
    );
    await button(page, 'Objavi utisak').click();
    await expect(own(page).getByText(RATE_FIRST)).toBeVisible();
    await expectRated(page, null);
    await expect(field(page)).toHaveValue('Važan tekst');
    await star(page, 5).click();
    await button(page, 'Objavi utisak').click();
    await expect(own(page).getByRole('paragraph')).toHaveText('Važan tekst');
  });

  test('rule 16: a text typed before the page was ready stays too', async ({
    page,
  }) => {
    const release = await holdRequests(page, '**/_next/static/**/*.js*');
    await page.reload({ waitUntil: 'commit' });
    await field(page).fill('Brzi prsti');
    await expect(star(page, 3)).toBeDisabled();
    release();
    await star(page, 3).click();
    await expectRated(page, null);
    await expect(field(page)).toHaveValue('Brzi prsti');
  });
});

test.describe('last ratings on the profile', () => {
  const last = (page: Page) =>
    page.getByRole('region', { name: 'Poslednje ocene' });

  test('rules 21, 22 and 26: shows what the user thinks, and keeps up with it', async ({
    page,
  }) => {
    addStory();
    runSql(`UPDATE "Edition" SET "year" = 1990 WHERE "slug" = 'tvrdi-${id}';`);
    await createAccount(page.request);
    const { slug } = await (await page.request.get('/api/me')).json();
    await page.goto(`/korisnik/${slug}`);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(last(page)).toHaveCount(0);

    await page.goto(comic);
    await star(page, 4).click();
    await expectRated(page, 4);
    await page.getByRole('link', { name: 'Moje police' }).click();
    const row = last(page).getByRole('listitem');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(`Serija ${id}`);
    await expect(row).toContainText('Ocena 4 od 5');
    await expect(row).not.toContainText('„');

    // The oldest edition of the story, not the one that was rated.
    await row.click({ position: { x: 5, y: 5 } });
    await expect(page).toHaveURL(`/strip/tvrdi-${id}`);
    await publish(page, `Red.\n${'Dugačak utisak. '.repeat(60)}`.trim());
    await page.goBack();
    await expect(row).toContainText('„Red.');
    const lines = await row
      .getByRole('paragraph')
      .evaluate(
        (text) =>
          text.clientHeight / parseFloat(getComputedStyle(text).lineHeight),
      );
    expect(Math.round(lines)).toBe(3);

    await page.goForward();
    await star(page, 4).click();
    await button(page, 'Da, obriši').click();
    await expectRated(page, null);
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Moje police',
    );
    await expect(last(page)).toHaveCount(0);
  });

  test('rule 21: others see it too', async ({ page }) => {
    addStory([{ value: 5, review: '<b>Sjajno</b>' }]);
    await page.goto(`/korisnik/citac-${id}-0`);
    await expect(last(page).getByRole('listitem')).toContainText(
      '„<b>Sjajno</b>“',
    );
  });
});

test('rule 23: a search result has the average', async ({ page }) => {
  addStory();
  runSql(
    `UPDATE "Edition" SET "searchText" = ' ${id} ' WHERE "slug" LIKE '%${id}';`,
  );
  const results = main(page)
    .getByRole('listitem')
    .filter({ hasText: `Priča ${id}` });
  const search = `/pretraga?q=${id}`;
  await page.goto(search);
  await expect(results).toHaveCount(2);
  await expect(results.getByText('Prosečna ocena')).toHaveCount(0);

  await createAccount(page.request);
  await changeElsewhere(page, 'PUT', '', { value: 5 });
  await page.goto(search);
  await expect(results.getByText('Prosečna ocena 5,0 od 5')).toHaveCount(2);
});

test.describe('an editor deletes a review', () => {
  const REMOVE = 'Obriši utisak';
  const items = (page: Page) => reviews(page).getByRole('listitem');

  async function openAsEditor(page: Page) {
    addStory([
      { value: 5, review: 'Prvi utisak' },
      { value: 4, review: 'Ružan utisak' },
    ]);
    const account = await createAccount(page.request);
    setRole(account, true);
    await page.goto(comic);
    return account;
  }

  test('rule 24: only the text goes away, and does not come back', async ({
    page,
  }) => {
    const account = await openAsEditor(page);
    await star(page, 3).click();
    await publish(page, 'Moj utisak');
    await expect(button(page, REMOVE)).toHaveCount(2);

    const ugly = items(page).filter({ hasText: 'Ružan utisak' });
    const remove = ugly.getByRole('button', { name: REMOVE });
    await remove.click();
    const question = page.getByRole('group', {
      name: `Obrisati utisak korisnika Čitač ${id} 1?`,
    });
    await expect(question).toBeFocused();
    await button(page, 'Ne briši').click();
    await expect(remove).toBeFocused();
    await remove.click();
    await button(page, 'Da, obriši').click();
    await expect(items(page)).toHaveCount(1);
    await expect(items(page)).toContainText('Prvi utisak');
    await expect(main(page)).toContainText('4,0 od 5, ocenila 3 čitaoca');

    await items(page).getByRole('link').click();
    await expect(page).toHaveURL(`/korisnik/citac-${id}-0`);
    await expect(button(page, REMOVE)).toHaveCount(0);
    await page.goBack();
    await expect(items(page)).toHaveCount(1);
    await expect(items(page)).toContainText('Prvi utisak');

    setRole(account, false);
    await page.reload();
    await expect(items(page)).toHaveCount(1);
    await expect(button(page, REMOVE)).toHaveCount(0);
  });

  test('rule 17: warns before the reload takes an unsaved text', async ({
    page,
  }) => {
    await openAsEditor(page);
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.type());
      await dialog.dismiss();
    });
    await star(page, 3).click();
    await field(page).fill('Još pišem');
    await button(page, REMOVE).first().click();
    await button(page, 'Da, obriši').click();
    await expect.poll(() => dialogs).toEqual(['beforeunload']);
    await expect(field(page)).toHaveValue('Još pišem');

    await publish(page, 'Još pišem');
    await page.reload();
    await expect(items(page)).toHaveCount(1);
    await expect(own(page)).toContainText('Još pišem');
    expect(dialogs).toHaveLength(1);
  });

  test('rule 25: does not delete a text that the editor has not seen', async ({
    page,
  }) => {
    await openAsEditor(page);
    const change = (text: string, review: string) =>
      runSql(
        `UPDATE "Rating" SET "review" = ${review} WHERE "review" = '${text}' AND "workId" IN (SELECT "id" FROM "Work" WHERE "title" = 'Priča ${id}');`,
      );
    change('Ružan utisak', "'Lep utisak'");
    await button(page, REMOVE).first().click();
    await button(page, 'Da, obriši').click();
    await expect(
      items(page)
        .first()
        .getByText(
          'Utisak je u međuvremenu promenjen. Učitaj stranicu ponovo.',
        ),
    ).toBeVisible();
    await page.reload();
    await expect(items(page).first()).toContainText('Lep utisak');

    change('Lep utisak', 'NULL');
    await button(page, REMOVE).first().click();
    await button(page, 'Da, obriši').click();
    await expect(items(page)).toHaveCount(1);
    await expect(items(page)).toContainText('Prvi utisak');
  });

  test('rule 24: says why it was not deleted', async ({ page }) => {
    const account = await openAsEditor(page);
    const tryRemoving = async (text: string) => {
      await button(page, REMOVE).first().click();
      await button(page, 'Da, obriši').click();
      await expect(items(page).first().getByRole('alert')).toHaveText(text);
      await expect(items(page)).toHaveCount(2);
    };
    setRole(account, false);
    await tryRemoving(NOT_EDITOR);
    await page.context().clearCookies();
    await tryRemoving(SIGNED_OUT_DELETING);
  });

  test('rule 27: fits on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openAsEditor(page);
    await button(page, REMOVE).first().click();
    await expect(button(page, 'Da, obriši')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});

test.describe('rule 27: on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('everything fits and works with the keyboard only', async ({ page }) => {
    const word = 'Najnesrazmernodugačkijiizmišljeniutisak'.repeat(5);
    addStory([{ value: 5, review: word }]);
    await createAccount(page.request);
    await page.goto(comic);
    await tabTo(star(page, 5));
    await page.keyboard.press('Enter');
    await expectRated(page, 5, 'BUM!');
    await expect(star(page, 5)).toBeFocused();
    // The word stands next to the buttons, so the page does not move when it appears.
    const last = (await star(page, 5).boundingBox())!;
    const word5 = (await page.getByText('BUM!').boundingBox())!;
    expect(word5.y).toBeLessThan(last.y + last.height);
    await expectNoSidewaysScroll(page);

    await tabTo(field(page));
    await page.keyboard.type(word);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expect(own(page).getByRole('paragraph')).toHaveText(word);
    await expectNoSidewaysScroll(page);
    await page.keyboard.press('Tab');
    await expect(button(page, 'Izmeni')).toBeFocused();
    for (const name of ['Izmeni', 'Obriši', 'Ocena 5 od 5']) {
      const box = await button(page, name).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });
});

// The numbers of the rules are from docs/specs/pocetna.md.
test.describe('home page', () => {
  const best = (page: Page) =>
    main(page).getByRole('region', { name: 'Najjači prasak' });
  const latest = (page: Page) =>
    main(page).getByRole('region', { name: 'Šta kažu čitaoci' });

  test('rules 12, 16, 17 and 24: shows the best and the newest, also after an editor deletes a review', async ({
    page,
  }) => {
    addStory([
      ...Array.from({ length: 7 }, () => ({ value: 5 })),
      { value: 5, review: 'Najnoviji utisak' },
    ]);
    // Newer than what other tests write in the meantime.
    runSql(
      `UPDATE "Rating" SET "reviewedAt" = TIMESTAMP '2999-01-01' WHERE "review" IS NOT NULL AND "workId" IN (SELECT "id" FROM "Work" WHERE "title" = 'Priča ${id}');`,
    );
    setRole(await createAccount(page.request), true);
    await page.goto('/');

    const row = best(page).getByRole('listitem').filter({ hasText: id });
    await expect(row).toContainText('8 ocena');
    await expect(row).toContainText('Prosečna ocena 5,0 od 5');
    const bubble = latest(page).getByRole('listitem').filter({ hasText: id });
    await expect(bubble).toContainText('Najnoviji utisak');
    await expect(bubble).toContainText(
      `o stripu Serija ${id}, Priča ${id} meki`,
    );
    await expect(
      bubble.getByRole('link', { name: `Čitač ${id} 7` }),
    ).toHaveAttribute('href', `/korisnik/citac-${id}-7`);
    await expect(latest(page).getByRole('button')).toHaveCount(0);

    await bubble.getByRole('link', { name: `Priča ${id} meki` }).click();
    await expect(page).toHaveURL(comic);
    await button(page, 'Obriši utisak').click();
    await page.getByRole('button', { name: 'Da, obriši' }).click();
    await expect(reviews(page)).toContainText(NONE);
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(row).toContainText('8 ocena');
    await expect(main(page)).not.toContainText('Najnoviji utisak');

    await row.getByRole('link').click();
    await star(page, 1).click();
    await expect(average(page)).toContainText('4,6');
    await page.goBack();
    await expect(row).toContainText('9 ocena');
  });
});
