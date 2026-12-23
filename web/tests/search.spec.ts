import { expect, type Page, test } from '@playwright/test';
import {
  COMIC,
  createAccount,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  form,
  header,
  tabTo,
} from './account';

const main = (page: Page) => page.getByRole('main');
const field = (page: Page) =>
  main(page).getByLabel('Naslov, serijal, autor ili izdavač');
const headerField = (page: Page) => header(page).getByLabel('Pretraži katalog');
const result = (page: Page) => main(page).getByRole('heading', { level: 2 });
const comics = (page: Page) => main(page).getByRole('listitem');

const pathOf = (search: string) => `/pretraga?q=${encodeURIComponent(search)}`;

async function expectSearched(page: Page, search: string, title: string) {
  await expect(result(page).first()).toHaveText(title);
  await expect(field(page)).toHaveValue(search);
}

test('rules 11 and 16: a mistake in a letter is a guess, and nothing is nothing', async ({
  page,
}) => {
  await page.goto(pathOf('orbtia'));
  await expectSearched(
    page,
    'orbtia',
    'Nema stripa za „orbtia“. Možda tražiš nešto od ovoga:',
  );
  await expect(comics(page)).toHaveCount(2);

  await page.goto(pathOf('nemaovoga'));
  await expectSearched(page, 'nemaovoga', '0 stripova za „nemaovoga“');
  await expect(main(page)).toContainText('Hm… ništa.');
  await expect(main(page)).toContainText('Probaj kraće ime ili drugo slovo.');
  await expect(comics(page)).toHaveCount(0);
});

test('rule 12: shows the comics, without what is not known', async ({
  page,
}) => {
  await page.goto(pathOf('Лукин bura'));
  await expectSearched(page, 'Лукин bura', '4 stripa za „Лукин bura“');
  await expect(comics(page)).toContainText([
    'Prva plima',
    'Ostrvo bez imena',
    'Svetionik koji ne spava',
    'tvrdi povez',
  ]);
  const text = (index: number) => comics(page).nth(index).getByRole('link');
  await expect(text(0)).toContainText('Kapetan Bura, broj 1');
  await expect(text(0)).toContainText('Plavi vagon, 2022.');
  await expect(text(0)).toContainText('Damir Lukin, Vesna Murat');
  await expect(text(3)).not.toContainText('broj');

  await comics(page)
    .nth(2)
    .click({ position: { x: 5, y: 5 } });
  await expect(page).toHaveURL(COMIC);

  await page.goto(pathOf('most pepela'));
  await expect(comics(page).getByRole('link')).toHaveText(/Kula izdanja$/);
  await page.goto(pathOf('ognjen'));
  await expect(comics(page).getByRole('link')).toHaveText(/2024\.Ognjen Pap$/);
});

test('rule 15: without words the whole catalog is there', async ({ page }) => {
  for (const [query, typed] of [
    ['', ''],
    ['?q=', ''],
    ['?q=%20%00', ''],
    ['?q=bura&q=orbita', ''],
    ['?q=!%25', '!%'],
    ['?q=%E2%80%93', '–'],
  ]) {
    await page.goto(`/pretraga${query}`);
    await expect(result(page), query).toHaveText(/^\d+ strip\S* u katalogu$/);
    await expect(field(page), query).toHaveValue(typed);
    await expect(page, query).toHaveTitle('Pretraga | Stripoteka');
    expect(await comics(page).count(), query).toBeGreaterThan(10);
  }
});

test('rule 14: a wrong page number opens the first page', async ({ page }) => {
  for (const wrong of ['0', '-1', 'x', '999', '1&strana=2']) {
    await page.goto(`${pathOf('bura')}&strana=${wrong}`);
    await expect(comics(page), wrong).toHaveCount(4);
  }
});

test('rule 17: spaces are tidied and 100 characters are searched', async ({
  page,
}) => {
  await page.goto(pathOf('  kapetan \t  bura  '));
  await expectSearched(page, 'kapetan bura', '4 stripa za „kapetan bura“');

  const longest = `bura${'!'.repeat(96)}`;
  await page.goto(pathOf(`${longest} nema`));
  await expectSearched(page, longest, `4 stripa za „${longest}“`);

  await expect(field(page)).toHaveAttribute('maxlength', '100');
  await page.goto('/');
  await expect(headerField(page)).toHaveAttribute('maxlength', '100');
});

test('rule 18: a result has its address, and going back brings it back', async ({
  page,
}) => {
  await page.goto('/pretraga');
  await field(page).fill('Lukin & bura');
  await field(page).press('Enter');
  await expect(page).toHaveURL('/pretraga?q=Lukin+%26+bura');
  await expectSearched(page, 'Lukin & bura', '4 stripa za „Lukin & bura“');

  await field(page).fill('orbita');
  await main(page).getByRole('button', { name: 'Traži' }).click();
  await expectSearched(page, 'orbita', '2 stripa za „orbita“');
  await comics(page).first().click();
  await expect(page).toHaveURL(/\/strip\//);

  await page.goBack();
  await expectSearched(page, 'orbita', '2 stripa za „orbita“');
  await page.goBack();
  await expectSearched(page, 'Lukin & bura', '4 stripa za „Lukin & bura“');
  await page.reload();
  await expectSearched(page, 'Lukin & bura', '4 stripa za „Lukin & bura“');

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    'content',
    /noindex/,
  );
});

test('rule 18: signing in returns to the same search', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await page.goto(pathOf('Šuma & more'));
  await header(page).getByRole('link', { name: 'Prijavi se' }).click();
  await fillSignIn(page, account);
  await form(page).signIn.click();

  await expect(field(page)).toHaveValue('Šuma & more');
  await expectSignedIn(page, account.shelfName);
});

test('rule 19: the title of the tab says what was searched', async ({
  page,
}) => {
  await page.goto(pathOf(' Lukin '));
  await expect(page).toHaveTitle('Pretraga: Lukin | Stripoteka');
});

test('rule 21: every page has the field, except the one for searching', async ({
  page,
}) => {
  for (const path of ['/', '/prijava', COMIC, '/nema-je', '/nema/je']) {
    await page.goto(path);
    await expect(headerField(page), path).toBeVisible();
  }
  await expect(headerField(page)).toHaveAttribute(
    'placeholder',
    'Strip, serijal, autor ili izdavač',
  );

  await headerField(page).fill('orbita');
  await headerField(page).press('Enter');
  await expect(page).toHaveURL('/pretraga?q=orbita');
  await expectSearched(page, 'orbita', '2 stripa za „orbita“');
  await expect(headerField(page)).toHaveCount(0);

  await page.goto(COMIC);
  await headerField(page).fill('setac');
  await header(page).getByRole('button', { name: 'Traži u katalogu' }).click();
  await expect(page).toHaveURL('/pretraga?q=setac');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('rule 21: the field in the header still searches', async ({ page }) => {
    await page.goto('/');
    await headerField(page).fill('orbita');
    await headerField(page).press('Enter');
    await expectSearched(page, 'orbita', '2 stripa za „orbita“');
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('rule 22: the field is in its own row, under the menu', async ({
    page,
  }) => {
    await page.goto('/');
    const box = (await headerField(page).boundingBox())!;
    const menu = (await header(page).getByRole('navigation').boundingBox())!;
    const signIn = (await header(page)
      .getByRole('link', { name: 'Prijavi se' })
      .boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(menu.y + menu.height);
    expect(box.y).toBeGreaterThanOrEqual(signIn.y + signIn.height);
    expect(box.width).toBeGreaterThan(250);
  });

  test('rule 22: works with the keyboard and never scrolls sideways', async ({
    page,
  }) => {
    await page.goto('/');
    await expectNoSidewaysScroll(page);
    await tabTo(headerField(page));
    await page.keyboard.type('sat kazaljki');
    await tabTo(header(page).getByRole('button', { name: 'Traži u katalogu' }));
    await page.keyboard.press('Enter');
    await expect(comics(page)).toHaveCount(1);
    await expectNoSidewaysScroll(page);
    await tabTo(comics(page).getByRole('link'));
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/strip/ponocna-smena-10');

    await page.goto(pathOf('W'.repeat(100)));
    await expect(main(page)).toContainText('Hm… ništa.');
    await expectNoSidewaysScroll(page);
  });
});
