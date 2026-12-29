import { expect, type Page, test } from '@playwright/test';
import { expectNoSidewaysScroll } from './account';

const main = (page: Page) => page.getByRole('main');

/** The facts on a page as "label: value". */
async function facts(page: Page) {
  const items = await main(page).locator('dl > div').all();
  return Promise.all(
    items.map(async (item) => {
      const label = await item.locator('dt').innerText();
      return `${label}: ${await item.locator('dd').innerText()}`;
    }),
  );
}

test.describe('comic page', () => {
  test('rules 1 and 2: shows the comic and its authors by role', async ({
    page,
  }) => {
    await page.goto('/strip/kapetan-bura-12');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Svetionik koji ne spava',
    );
    await expect(main(page)).toContainText('Svetionik na ostrvu Galeb');
    expect(await facts(page)).toEqual([
      'Scenario: Vesna Murat',
      'Crtež: Damir Lukin',
      'Izdavač: Plavi vagon',
      'Godina: 2024.',
      'Strana: 96',
    ]);
  });

  test('rule 1: links to the series and the publisher', async ({ page }) => {
    await page.goto('/strip/kapetan-bura-12');
    await main(page).getByRole('link', { name: 'Plavi vagon' }).click();
    await expect(page).toHaveURL('/izdavac/plavi-vagon');

    await page.goBack();
    await page.getByRole('link', { name: 'Kapetan Bura, broj 12' }).click();
    await expect(page).toHaveURL('/serijal/kapetan-bura');
  });

  test('rule 2: shows the colorist', async ({ page }) => {
    await page.goto('/strip/orbita-9-6');

    expect(await facts(page)).toContain('Boja: Sara Lindić');
  });

  test('rule 3: leaves out what is not known', async ({ page }) => {
    await page.goto('/strip/crni-potok-14');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Most od pepela',
    );
    expect(await facts(page)).toEqual(['Izdavač: Kula izdanja']);
    await expect(main(page)).not.toContainText(/null|undefined|nepoznat/i);
  });

  test('rule 3: a comic without a number shows only its series', async ({
    page,
  }) => {
    await page.goto('/strip/kapetan-bura-specijal');

    await expect(
      page.getByRole('link', { name: 'Kapetan Bura', exact: true }),
    ).toBeVisible();
  });

  test('rule 4: lists other editions of the same story', async ({ page }) => {
    await page.goto('/strip/kapetan-bura-12');

    const others = main(page).getByRole('listitem');
    await expect(others).toHaveCount(1);
    await expect(others).toContainText('Plavi vagon, 2025.');
    await others.getByRole('link').click();
    await expect(page).toHaveURL('/strip/kapetan-bura-specijal');
  });

  test('rule 4: has no such list when there are no others', async ({
    page,
  }) => {
    await page.goto('/strip/orbita-9-6');

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('Ista priča')).toHaveCount(0);
  });
});

test.describe('series page', () => {
  test('rule 5: shows the series', async ({ page }) => {
    await page.goto('/serijal/kapetan-bura');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Kapetan Bura',
    );
    await expect(main(page)).toContainText('Pomorska avantura');
    await expect(main(page)).toContainText('4 izdanja u katalogu');
    expect(await facts(page)).toEqual([
      'Izdavač: Plavi vagon',
      'Izlaženje: Serijal je završen',
    ]);
    await main(page).getByRole('link', { name: 'Plavi vagon' }).click();
    await expect(page).toHaveURL('/izdavac/plavi-vagon');
  });

  test('rules 6 and 7: orders editions by number and opens them', async ({
    page,
  }) => {
    await page.goto('/serijal/kapetan-bura');

    const editions = main(page).getByRole('listitem');
    await expect(editions).toContainText([
      'Prva plima',
      'Ostrvo bez imena',
      'Svetionik koji ne spava',
      'Svetionik koji ne spava, tvrdi povez',
    ]);
    await editions.nth(1).click();
    await expect(page).toHaveURL('/strip/kapetan-bura-11');
  });
});

test.describe('publisher page', () => {
  test('rule 8: shows the publisher', async ({ page }) => {
    await page.goto('/izdavac/plavi-vagon');

    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Plavi vagon',
    );
    await expect(main(page)).toContainText('Mala kuća koja objavljuje');
    await expect(
      page.getByRole('link', { name: 'Sajt izdavača' }),
    ).toHaveAttribute('href', 'https://plavi-vagon.example');
    expect(await facts(page)).toEqual(['serijala: 3', 'izdanja: 7']);
  });

  test('rule 9: lists its series in alphabetical order', async ({ page }) => {
    await page.goto('/izdavac/plavi-vagon');

    const series = main(page).getByRole('listitem');
    await expect(series).toContainText([
      'Dvojka ne staje',
      'Kapetan Bura',
      'Orbita 9',
    ]);
    await expect(series.nth(0)).toContainText('Izlazi');
    await expect(series.nth(0)).toContainText('1 izdanje');
    await expect(series.nth(1)).toContainText('Završen');
    await expect(series.nth(1)).toContainText('4 izdanja');
  });
});

test('rule 10: the home page lists all series with their publishers', async ({
  page,
}) => {
  await page.goto('/');

  const series = main(page)
    .getByRole('region', { name: 'Svi serijali' })
    .getByRole('listitem');
  await expect(series.getByRole('heading')).toHaveText([
    'Crni Potok',
    'Dvojka ne staje',
    'Kapetan Bura',
    'Orbita 9',
    'Ponoćna smena',
    'Tranzistor',
    'Vuk sa Rtnja',
  ]);
  await expect(series.nth(0)).toContainText('Kula izdanja');
  await series.nth(2).click();
  await expect(page).toHaveURL('/serijal/kapetan-bura');
});

test('the button on a series card opens the series', async ({ page }) => {
  await page.goto('/');

  const button = page.getByText('Otvori serijal').first();
  await button.scrollIntoViewIfNeeded();
  const box = (await button.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await expect(page).toHaveURL('/serijal/crni-potok');
});

for (const path of [
  '/strip/nema-ga',
  '/serijal/nema-ga',
  '/izdavac/nema-ga',
  '/strip/Čudo%20100%25',
  '/strip/100%',
  '/serijal/a%ZZ',
  '/izdavac/%E0%A4%A',
  '/nema-je',
]) {
  test(`rule 12: ${path} is not found`, async ({ page }) => {
    const response = await page.goto(path);

    expect(response?.status()).toBe(404);
    await expect(page).toHaveTitle('Nema te stranice | Stripoteka');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Nema te stranice',
    );
    await page.getByRole('link', { name: 'Idi na početnu' }).click();
    await expect(page).toHaveURL('/');
  });
}

test('rule 14: an empty series and an empty publisher say so', async ({
  page,
}) => {
  await page.goto('/serijal/tranzistor');
  await expect(main(page)).toContainText(
    'U katalogu još nema izdanja ovog serijala.',
  );

  await page.goto('/izdavac/prazna-tabla');
  await expect(main(page)).toContainText(
    'U katalogu još nema serijala ovog izdavača.',
  );
});

test('rule 15: the cover is blank and carries the title', async ({ page }) => {
  await page.goto('/strip/kapetan-bura-11');

  await expect(page.getByTestId('cover')).toHaveText('Ostrvo bez imena');
  await expect(main(page).locator('img')).toHaveCount(0);
});

for (const [path, title, description] of [
  [
    '/strip/kapetan-bura-12',
    'Svetionik koji ne spava, Kapetan Bura 12 | Stripoteka',
    /^Svetionik na ostrvu Galeb/,
  ],
  [
    '/strip/crni-potok-14',
    'Most od pepela, Crni Potok 14 | Stripoteka',
    'Most od pepela, Crni Potok 14. Izdavač: Kula izdanja.',
  ],
  [
    '/serijal/vuk-sa-rtnja',
    'Vuk sa Rtnja | Stripoteka',
    'Vuk sa Rtnja, 2 izdanja u katalogu. Izdavač: Kula izdanja.',
  ],
  [
    '/izdavac/kula-izdanja',
    'Kula izdanja | Stripoteka',
    'Kula izdanja, izdavač stripova. 3 serijala u katalogu.',
  ],
  ['/', 'Stripoteka', /ljubitelji stripa/],
] as const) {
  test(`rule 16: ${path} has its own title and description`, async ({
    page,
  }) => {
    await page.goto(path);

    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      description,
    );
  });
}

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of [
    '/',
    '/strip/kapetan-bura-12',
    '/strip/ponocna-smena-10',
    '/serijal/kapetan-bura',
    '/izdavac/plavi-vagon',
    '/nema-je',
  ]) {
    test(`rule 17: ${path} does not scroll sideways`, async ({ page }) => {
      await page.goto(path);

      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoSidewaysScroll(page);
    });
  }
});
