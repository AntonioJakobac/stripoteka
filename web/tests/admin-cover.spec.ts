import { expect, type Page, test } from '@playwright/test';
import {
  BROKEN,
  createEditor,
  expectError,
  expectNoError,
  holdRequests,
  type NewAccount,
  tabTo,
} from './account';
import {
  addEdition,
  addPublisher,
  addSeries,
  deleteRecords,
  deletion,
  expectFits,
  expectTitle,
  formAlert,
  GONE,
  LATIN_ONLY,
  main,
  newRecordId,
  NOT_EDITOR,
  read,
  setRole,
  SIGNED_OUT,
} from './admin';

const IMAGE_INVALID = 'Slika mora da bude ispravan JPG, PNG ili WebP.';
const IMAGE_TOO_BIG = 'Slika sme da ima najviše 10 MB.';
const IMAGE_SIZE =
  'Slika mora da bude visoka bar 1000 px, sa stranama do 8000 px, a jedna strana najviše tri puta duža od druge.';
const SOURCE_LENGTH = 'Izvor ima od 1 do 200 znakova.';
const COVER_CHANGED =
  'Korica je u međuvremenu promenjena. Otvori formu ponovo.';
const NOT_SAVED = 'Korica nije sačuvana. Sačuvaj je ili poništi izmene.';
const NOT_SHOWN = 'Posetioci ne vide ovu koricu, jer nema dozvole.';
const SAVED = 'Korica je sačuvana.';
const REMOVED = 'Korica je uklonjena.';
const SENDING = 'Šaljem sliku…';

const COVER_API = '**/api/admin/editions/*/cover';
const EDITIONS = { api: 'editions' };

let editor: NewAccount;
let id: string;
let title: string;
let edition: number;
let seriesId: number;

test.beforeEach(async ({ page }) => {
  editor = await createEditor(page.request);
  id = newRecordId();
  title = `Magla ${id}`;
  const publisherId = await addPublisher(page, `Plavi vagon ${id}`);
  seriesId = await addSeries(page, `Kapetan Bura ${id}`, publisherId);
  edition = await addEdition(page, seriesId, title);
});

test.afterEach(() => deleteRecords(id));

const cover = (page: Page) => {
  const part = page.getByRole('group', { name: 'Naslovna strana' });
  return {
    part,
    image: part.locator('input[type=file]'),
    picture: part.getByRole('img'),
    source: part.getByLabel('Izvor (obavezno)'),
    permission: part.getByRole('checkbox', {
      name: 'Izdavač je dao dozvolu da koristimo sliku',
    }),
    save: part.getByRole('button', { name: 'Sačuvaj koricu' }),
    cancel: part.getByRole('button', { name: 'Poništi izmene' }),
    remove: part.getByRole('button', { name: 'Ukloni koricu' }),
    alert: part.getByRole('alert'),
  };
};
const saveComic = (page: Page) =>
  page.getByRole('button', { name: 'Sačuvaj strip' });
const deleteComic = (page: Page) =>
  deletion(page).getByRole('button', { name: 'Obriši strip' });

type Look = { width?: number; height?: number; type?: string; color?: string };

/** An image of one color, drawn by the browser so that tests need no real covers. */
async function drawn(
  page: Page,
  { width = 700, height = 1000, type = 'image/jpeg', color = 'red' }: Look = {},
) {
  const base64 = await page.evaluate(
    (look) => {
      const canvas = document.createElement('canvas');
      canvas.width = look.width;
      canvas.height = look.height;
      const context = canvas.getContext('2d')!;
      context.fillStyle = look.color;
      context.fillRect(0, 0, look.width, look.height);
      return canvas.toDataURL(look.type).split(',')[1];
    },
    { width, height, type, color },
  );
  return {
    name: `korica.${type.split('/')[1]}`,
    mimeType: type,
    buffer: Buffer.from(base64, 'base64'),
  };
}

async function open(page: Page) {
  await page.goto(`/admin/stripovi/${edition}`);
  await expectTitle(page, title);
}

async function addCover(
  page: Page,
  {
    allowed = true,
    source = 'Plavi vagon',
    to = edition,
    ...look
  }: Look & {
    allowed?: boolean;
    source?: string;
    to?: number;
  } = {},
) {
  const response = await page.request.put(`/api/admin/editions/${to}/cover`, {
    multipart: {
      image: await drawn(page, look),
      source,
      allowed: String(allowed),
    },
  });
  expect(response.status(), await response.text()).toBe(200);
  return ((await response.json()) as { name: string }).name;
}

const savedCover = async (page: Page) =>
  (await read(page, EDITIONS, edition)).cover;

const publicPath = async (page: Page) =>
  `/strip/${String((await read(page, EDITIONS, edition)).slug)}`;

/** Drops files the way the browser does, on what `target` finds. */
async function drop(
  page: Page,
  target: string,
  files: Awaited<ReturnType<typeof drawn>>[],
) {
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

test.describe('the edit page', () => {
  test('rules 2, 5, 16, 19 and 21: adds a cover, and touches nothing else', async ({
    page,
  }) => {
    await open(page);
    const { image, picture, source, permission, save, part } = cover(page);
    await expect(part).toContainText('Prevuci sliku ovde');
    await expect(permission).not.toBeChecked();
    await expect(save).toBeDisabled();
    await page.getByLabel('Broj strana').fill('48');

    await image.setInputFiles(await drawn(page));
    await expect(picture).toHaveAttribute('src', /^blob:/);
    await expect(part).toContainText('korica.jpeg');
    await expect(save).toBeDisabled();
    await source.fill('Plavi vagon');
    await save.click();

    await expect(part.getByText(SAVED)).toBeFocused();
    await expect(part).toContainText(NOT_SHOWN);
    await expect(picture).toHaveAttribute('src', /^\/api\/admin\/editions/);
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBe(480);
    await expect(page.getByLabel('Broj strana')).toHaveValue('48');
    expect(await read(page, EDITIONS, edition)).toMatchObject({
      pageCount: null,
      cover: { source: 'Plavi vagon', allowed: false },
    });

    // The rest can still be saved after it.
    await saveComic(page).click();
    await expect(page).toHaveURL(/\/strip\//);
    expect(await read(page, EDITIONS, edition)).toMatchObject({
      pageCount: 48,
      cover: { source: 'Plavi vagon', allowed: false },
    });
  });

  test('rule 2: other buttons wait while a cover is sent', async ({ page }) => {
    await open(page);
    const { image, source, save, part, cancel, permission } = cover(page);
    await image.setInputFiles(await drawn(page));
    await source.fill('Plavi vagon');
    const release = await holdRequests(page, COVER_API);
    let requests = 0;
    page.on('request', (request) => {
      requests += request.method() === 'PUT' ? 1 : 0;
    });
    await save.dblclick();

    await expect(part.getByText(SENDING)).toBeVisible();
    for (const control of [
      save,
      cancel,
      image,
      permission,
      saveComic(page),
      deleteComic(page),
    ]) {
      await expect(control).toBeDisabled();
    }
    release();
    await expect(part.getByText(SAVED)).toBeVisible();
    await expect(saveComic(page)).toBeEnabled();
    await expect(deleteComic(page)).toBeEnabled();
    expect(requests).toBe(1);
  });

  test('rule 2: the comic is not saved while a chosen image is not', async ({
    page,
  }) => {
    await open(page);
    const { image, cancel, picture, part } = cover(page);
    const writes: string[] = [];
    page.on('request', (request) => {
      if (request.method() === 'PUT') {
        writes.push(request.url());
      }
    });
    await image.setInputFiles(await drawn(page));
    await expect(picture).toBeVisible();
    await saveComic(page).click();
    await expect(formAlert(page)).toHaveText(NOT_SAVED);
    expect(writes).toEqual([]);

    await cancel.click();
    await expect(image).toBeFocused();
    await expect(formAlert(page)).toHaveCount(0);
    await expect(part).toContainText('Prevuci sliku ovde');
    await saveComic(page).click();
    await expect(page).toHaveURL(/\/strip\//);
  });

  test('rule 2: the comic is not saved while the source or permission is not', async ({
    page,
  }) => {
    await addCover(page, { allowed: false });
    await open(page);
    const { source, permission, cancel, save, part } = cover(page);
    await expect(cancel).toHaveCount(0);
    for (const change of [
      () => permission.check(),
      () => source.fill('Vesna Murat'),
    ]) {
      await change();
      await expect(formAlert(page)).toHaveCount(0);
      await saveComic(page).click();
      await expect(formAlert(page)).toHaveText(NOT_SAVED);
      await cancel.click();
      await expect(cancel).toHaveCount(0);
      await expect(source).toHaveValue('Plavi vagon');
      await expect(permission).not.toBeChecked();
    }
    await permission.check();
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await saveComic(page).click();
    await expect(page).toHaveURL(/\/strip\//);
  });

  test('rule 2: a cover waits while the comic is saved or deleted', async ({
    page,
  }) => {
    await addCover(page);
    await open(page);
    const { image, source, permission, save, remove } = cover(page);
    const url = `**/api/admin/editions/${edition}`;
    const expectLocked = async () => {
      for (const control of [image, permission, save, remove]) {
        await expect(control).toBeDisabled();
      }
      await expect(source).not.toBeEditable();
    };
    // Both fail in the end, so that the page stays open.
    await page.route(url, (route) => route.abort());
    let release = await holdRequests(page, url);
    await saveComic(page).click();
    await expectLocked();
    release();
    await expect(image).toBeEnabled();

    release = await holdRequests(page, url);
    await deleteComic(page).click();
    await page.getByRole('button', { name: 'Da, obriši' }).click();
    await expectLocked();
    release();
    await expect(image).toBeEnabled();
    await expect(save).toBeEnabled();
  });

  const damaged = (text: string) => () => ({
    name: 'korica.jpg',
    mimeType: 'image/jpeg',
    buffer: Buffer.from(text),
  });
  for (const [name, error, files] of [
    [
      'a file that is not an image',
      IMAGE_INVALID,
      [
        damaged('nije slika'),
        damaged(''),
        damaged(
          '<svg xmlns="http://www.w3.org/2000/svg" width="700" height="1000"/>',
        ),
        async (page: Page) => {
          const right = await drawn(page);
          return { ...right, buffer: right.buffer.subarray(0, 100) };
        },
      ],
    ],
    [
      'a file over 10 MB',
      IMAGE_TOO_BIG,
      [
        async (page: Page) => {
          const right = await drawn(page);
          return {
            ...right,
            buffer: Buffer.concat([right.buffer], 10 * 1024 * 1024 + 1),
          };
        },
      ],
    ],
    [
      'wrong dimensions',
      IMAGE_SIZE,
      [
        (page: Page) => drawn(page, { height: 999 }),
        (page: Page) => drawn(page, { height: 8001, width: 3000 }),
        (page: Page) => drawn(page, { height: 1000, width: 333 }),
        (page: Page) => drawn(page, { height: 1000, width: 3001 }),
      ],
    ],
  ] as const) {
    test(`rule 3: notices ${name} before it is sent`, async ({ page }) => {
      await open(page);
      const { image, source, save, picture } = cover(page);
      await source.fill('Plavi vagon');
      const right = await drawn(page);
      for (const file of files) {
        await image.setInputFiles(await file(page));
        await expectError(image, error);
        await expect(save).toBeDisabled();
        await expect(picture).toHaveCount(0);
        // A right one between them, so that every wrong one has to be noticed.
        await image.setInputFiles(right);
        await expectNoError(image);
        await expect(save).toBeEnabled();
      }
    });
  }

  for (const type of ['image/png', 'image/webp']) {
    test(`rule 3: takes ${type}, also with a wrong name`, async ({ page }) => {
      await open(page);
      const { image, source, save, part } = cover(page);
      await image.setInputFiles({
        ...(await drawn(page, { type, width: 334 })),
        name: 'korica.jpg',
      });
      await source.fill('Plavi vagon');
      await save.click();
      await expect(part.getByText(SAVED)).toBeVisible();
    });
  }

  test('rule 3: an image of exactly 10 MB goes through the site', async ({
    page,
  }) => {
    await open(page);
    const { image, source, save, part } = cover(page);
    const right = await drawn(page);
    await image.setInputFiles({
      ...right,
      buffer: Buffer.concat([right.buffer], 10 * 1024 * 1024),
    });
    await source.fill('Plavi vagon');
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
  });

  test('rule 4: the source is checked while it is typed', async ({ page }) => {
    await open(page);
    const { source, image, save } = cover(page);
    await image.setInputFiles(await drawn(page));
    for (const [text, error] of [
      ['   ', SOURCE_LENGTH],
      ['a'.repeat(201), SOURCE_LENGTH],
      ['Плави вагон', LATIN_ONLY],
    ]) {
      await source.fill(text);
      await expectError(source, error);
      await expect(save).toBeDisabled();
    }
    await source.fill('a'.repeat(200));
    await expectNoError(source);
    await expect(save).toBeEnabled();
  });

  test('rule 6: the source and the permission change without a new image', async ({
    page,
  }) => {
    const name = await addCover(page, { allowed: false });
    await open(page);
    const { source, permission, save, part, image } = cover(page);
    await expect(source).toHaveValue('Plavi vagon');
    await expect(part).toContainText(NOT_SHOWN);
    await expect(image).toHaveAccessibleName('Izaberi drugu sliku');

    await source.fill('Vesna Murat');
    await permission.check();
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await expect(part).not.toContainText(NOT_SHOWN);
    await expect(permission).toBeChecked();
    expect(await savedCover(page)).toEqual({
      name,
      source: 'Vesna Murat',
      allowed: true,
    });
  });

  test('rule 6: a new image needs a new permission', async ({ page }) => {
    const oldName = await addCover(page);
    await open(page);
    const { source, permission, save, part, image, cancel, picture } =
      cover(page);
    await expect(permission).toBeChecked();
    const oldSrc = await picture.getAttribute('src');

    await image.setInputFiles(await drawn(page, { color: 'blue' }));
    await expect(permission).not.toBeChecked();
    await expect(source).toHaveValue('Plavi vagon');
    await cancel.click();
    await expect(permission).toBeChecked();
    await expect(picture).toHaveAttribute('src', oldSrc!);

    await image.setInputFiles(await drawn(page, { color: 'blue' }));
    await permission.check();
    // The permission was for the image before this one.
    await image.setInputFiles(await drawn(page, { color: 'green' }));
    await expect(permission).not.toBeChecked();
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await expect(picture).not.toHaveAttribute('src', oldSrc!);
    const saved = await savedCover(page);
    expect(saved).toMatchObject({ source: 'Plavi vagon', allowed: false });
    expect(saved).not.toMatchObject({ name: oldName });
  });

  test('rule 6: a cover that someone has replaced is not touched', async ({
    page,
  }) => {
    await addCover(page, { allowed: false });
    await open(page);
    const name = await addCover(page, { allowed: false, color: 'blue' });
    const { permission, save, alert } = cover(page);
    await permission.check();
    await save.click();
    await expect(alert.filter({ hasText: COVER_CHANGED })).toBeVisible();
    await expect(permission).toBeChecked();
    expect(await savedCover(page)).toMatchObject({ name, allowed: false });
  });

  test('rules 7 and 21: removes a cover after a question', async ({ page }) => {
    await addCover(page);
    await open(page);
    const { remove, part, source, permission } = cover(page);
    await remove.click();
    await expect(part).toContainText(
      'Ukloniti koricu? Ovo ne može da se vrati.',
    );
    await part.getByRole('button', { name: 'Ne uklanjaj' }).click();
    await expect(remove).toBeFocused();
    expect(await savedCover(page)).not.toBeNull();

    await remove.click();
    const release = await holdRequests(page, COVER_API);
    await part.getByRole('button', { name: 'Da, ukloni' }).click();
    await expect(saveComic(page)).toBeDisabled();
    await expect(cover(page).save).toBeDisabled();
    release();
    await expect(part.getByText(REMOVED)).toBeFocused();
    await expect(part).toContainText('Prevuci sliku ovde');
    await expect(source).toHaveValue('');
    await expect(permission).not.toBeChecked();
    await expect(remove).toHaveCount(0);
    expect(await savedCover(page)).toBeNull();
  });

  test('rule 21: the message about saving does not stay next to an error', async ({
    page,
  }) => {
    await open(page);
    const { image, source, permission, save, part, alert, remove } =
      cover(page);
    await image.setInputFiles(await drawn(page));
    await source.fill('Plavi vagon');
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await page.route(COVER_API, (route) => route.abort());
    await permission.check();
    await save.click();
    await expect(alert.filter({ hasText: BROKEN })).toBeVisible();
    await expect(part.getByText(SAVED)).toHaveCount(0);

    await page.unroute(COVER_API);
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await page.route(COVER_API, (route) => route.abort());
    await remove.click();
    await part.getByRole('button', { name: 'Da, ukloni' }).click();
    await expect(alert.filter({ hasText: BROKEN })).toBeVisible();
    await expect(part.getByText(SAVED)).toHaveCount(0);
  });

  test('rule 21: the back button shows what was saved last', async ({
    page,
  }) => {
    await addCover(page, { allowed: false });
    await open(page);
    const { image, source, save, part, permission, remove } = cover(page);
    await image.setInputFiles(await drawn(page, { color: 'blue' }));
    await source.fill('Vesna Murat');
    await page.getByLabel('Broj strana').fill('48');
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();
    await expect(page.getByLabel('Broj strana')).toHaveValue('48');

    await page.getByRole('link', { name: 'Odustani' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    await page.goBack();
    await expect(source).toHaveValue('Vesna Murat');
    await permission.check();
    await save.click();
    await expect(part.getByText(SAVED)).toBeVisible();

    await remove.click();
    await part.getByRole('button', { name: 'Da, ukloni' }).click();
    await expect(part.getByText(REMOVED)).toBeVisible();
    await page.getByRole('link', { name: 'Odustani' }).click();
    await expect(page).toHaveURL(/\/admin$/);
    // What someone else saves in the meantime shows when the page is loaded again.
    await page.goBack();
    await expect(part).toContainText('Prevuci sliku ovde');
    await addCover(page, { source: 'Damir Lukin' });
    await page.reload();
    await expect(source).toHaveValue('Damir Lukin');
  });

  test('rule 19: takes the first of the dropped files', async ({ page }) => {
    await open(page);
    const { part, picture } = cover(page);
    const first = { ...(await drawn(page)), name: 'prva.jpg' };
    const second = { ...(await drawn(page)), name: 'druga.jpg' };
    expect(
      await drop(page, 'text=Prevuci sliku ovde', [first, second]),
    ).toEqual([true, true]);
    await expect(part).toContainText('prva.jpg');
    await expect(part).not.toContainText('druga.jpg');
    await expect(picture).toBeVisible();
  });

  test('rule 19: a file dropped beside the frame does nothing', async ({
    page,
  }) => {
    await open(page);
    const { part } = cover(page);
    await expect(cover(page).image).toBeEnabled();
    expect(await drop(page, 'h1', [await drawn(page)])).toEqual([true, true]);
    await expect(part).toContainText('Prevuci sliku ovde');
  });

  test('rule 20: works with the keyboard alone', async ({ page }) => {
    await open(page);
    const { image, source, permission, save, part } = cover(page);
    await tabTo(image);
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await (await chooser).setFiles(await drawn(page));
    await tabTo(source);
    await page.keyboard.type('Plavi vagon');
    await tabTo(permission);
    await page.keyboard.press('Space');
    await tabTo(save);
    await page.keyboard.press('Enter');
    await expect(part.getByText(SAVED)).toBeVisible();
    expect(await savedCover(page)).toMatchObject({ allowed: true });
  });

  for (const [name, spoil, text] of [
    ['signed out', (page: Page) => page.context().clearCookies(), SIGNED_OUT],
    ['no longer an editor', () => setRole(editor, false), NOT_EDITOR],
    ['the comic is gone', () => deleteRecords(id), GONE],
    [
      'the server is down',
      (page: Page) => page.route(COVER_API, (route) => route.abort()),
      BROKEN,
    ],
  ] as const) {
    test(`rule 20: ${name}, and nothing is lost`, async ({ page }) => {
      await open(page);
      const { image, source, save, part, alert, permission, picture } =
        cover(page);
      await image.setInputFiles(await drawn(page));
      await source.fill('Plavi vagon');
      await permission.check();
      await spoil(page);
      await save.click();

      await expect(alert).toHaveText(text);
      await expect(part).toContainText('korica.jpeg');
      await expect(picture).toBeVisible();
      await expect(source).toHaveValue('Plavi vagon');
      await expect(permission).toBeChecked();
      await expect(save).toBeEnabled();
      await saveComic(page).click();
      await expect(formAlert(page)).toHaveText(NOT_SAVED);
    });
  }

  test('rule 20: shows what only the server has noticed', async ({ page }) => {
    await open(page);
    const { image, source, save } = cover(page);
    await image.setInputFiles(await drawn(page));
    await source.fill('Plavi vagon');
    await page.route(COVER_API, (route) =>
      route.fulfill({
        status: 400,
        json: { errors: [{ field: 'image', code: 'IMAGE_INVALID' }] },
      }),
    );
    await save.click();
    await expectError(image, IMAGE_INVALID);
    await expect(save).toBeDisabled();
    await page.unroute(COVER_API);
    await image.setInputFiles(await drawn(page));
    await expectNoError(image);
    await expect(save).toBeEnabled();
  });

  test('rule 20: a wrong image is cancelled back to an empty frame', async ({
    page,
  }) => {
    await open(page);
    const { image, cancel, save } = cover(page);
    await image.setInputFiles(await drawn(page, { height: 10 }));
    await expectError(image, IMAGE_SIZE);
    await cancel.click();
    await expectNoError(image);
    await expect(save).toBeDisabled();
  });

  test('rule 20: fits a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await addCover(page, { allowed: false, source: 'a'.repeat(200) });
    await open(page);
    await expectFits(page);
    await cover(page).image.setInputFiles({
      ...(await drawn(page)),
      name: `${'a'.repeat(120)}.jpg`,
    });
    await expect(cover(page).cancel).toBeVisible();
    await expectFits(page);
  });
});

test.describe('what visitors see', () => {
  test('rules 13, 15 and 18: the whole cover, with its source', async ({
    page,
  }) => {
    await addCover(page, { width: 1500, height: 1000 });
    await page.goto(await publicPath(page));
    const picture = main(page).getByRole('img', {
      name: `Korica stripa ${title}`,
    });
    await expect(picture).toBeVisible();
    await expect(main(page)).toContainText('Izvor: Plavi vagon');
    const { width, height } = (await picture.boundingBox())!;
    expect(width / height).toBeCloseTo(1.5, 1);
    await expect
      .poll(() => picture.evaluate((img: HTMLImageElement) => img.complete))
      .toBe(true);
    expect(
      await picture.evaluate((img: HTMLImageElement) => img.currentSrc),
    ).toMatch(/\/api\/covers\/.+-480\.webp$/);
  });

  test('rules 13 and 18: covers of other editions have one shape', async ({
    page,
  }) => {
    const { work } = (await read(page, EDITIONS, edition)) as {
      work: { id: number };
    };
    const other = await addEdition(page, seriesId, `Druga magla ${id}`, {
      number: 2,
      work: { kind: 'existing', id: work.id },
    });
    await addCover(page, { to: other, width: 1500, height: 1000 });
    await page.goto(await publicPath(page));
    const picture = main(page).locator('li img');
    await expect(picture).toHaveAttribute('alt', '');
    const { width, height } = (await picture.boundingBox())!;
    expect(width / height).toBeCloseTo(5 / 7, 1);
  });

  test('rules 14 and 17: a cover without permission is not shown', async ({
    page,
  }) => {
    const name = await addCover(page, { allowed: false });
    await page.goto(await publicPath(page));
    await expect(page.getByTestId('cover')).toHaveText(title);
    await expect(main(page).locator('img')).toHaveCount(0);
    await expect(main(page)).not.toContainText('Izvor');
    expect(await page.content()).not.toContain(name);
  });

  test('rule 14: a cover that does not load leaves the title', async ({
    page,
  }) => {
    await addCover(page);
    await page.route('**/api/covers/**', (route) => route.abort());
    await page.goto(await publicPath(page));
    await expect(page.getByTestId('cover')).toHaveText(title);
    await expect(main(page).locator('img')).toHaveCount(0);
    await expect(main(page)).not.toContainText('Izvor');
  });
});
