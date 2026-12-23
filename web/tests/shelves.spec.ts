import { expect, type Page, type Route, test } from '@playwright/test';
import {
  BROKEN,
  COMIC,
  createAccount,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  form,
  holdRequests,
  INVITATION,
  tabTo,
} from './account';

const SERIES = '/serijal/kapetan-bura';
const SAVING = '**/api/me/shelves/**';

const stampButton = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true });
const stamps = (page: Page) => page.getByTestId('stamps').locator('span');
const ownButton = (page: Page, title: string) =>
  page.getByRole('button', { name: `Imam ga: ${title}`, exact: true });

async function expectPressed(page: Page, pressed: string[]) {
  for (const name of ['Imam', 'Pročitano', 'Želim']) {
    await expect(stampButton(page, name)).toHaveAttribute(
      'aria-pressed',
      String(pressed.includes(name)),
    );
  }
  await expect(stamps(page)).toHaveText(pressed);
}

test.describe('comic page', () => {
  test('rules 2, 3 and 6: a click stamps the cover, and another one takes the stamp away', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    await expect(
      page.getByRole('heading', { name: 'Udari pečat' }),
    ).toBeVisible();
    await expect(page.getByText(INVITATION)).toHaveCount(0);
    await expectPressed(page, []);

    await stampButton(page, 'Želim').click();
    await expectPressed(page, ['Želim']);
    await stampButton(page, 'Pročitano').click();
    await expectPressed(page, ['Pročitano', 'Želim']);
    await stampButton(page, 'Imam').click();
    await expectPressed(page, ['Imam', 'Pročitano']);
    await stampButton(page, 'Pročitano').click();
    await expectPressed(page, ['Imam']);

    await page.reload();
    await expectPressed(page, ['Imam']);
  });

  test('rule 7: waits for the server, so a double click counts once', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    const sent: string[] = [];
    page.on('request', (request) => {
      if (request.url().includes('/me/shelves/')) {
        sent.push(request.method());
      }
    });
    const release = await holdRequests(page, SAVING);

    await stampButton(page, 'Imam').dblclick();
    for (const name of ['Imam', 'Pročitano', 'Želim']) {
      await expect(stampButton(page, name)).toBeDisabled();
    }
    await stampButton(page, 'Želim').click({ force: true });
    await expectPressed(page, []);

    release();
    await expectPressed(page, ['Imam']);
    expect(sent).toEqual(['PUT']);
  });

  test('rule 7: changes nothing when the server does not save', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    await page.route(SAVING, (route) => route.fulfill({ status: 500 }));

    await stampButton(page, 'Imam').click();
    const alert = page.getByRole('main').getByRole('alert');
    await expect(alert).toHaveText(`${BROKEN}.`);
    await expectPressed(page, []);

    await page.unroute(SAVING);
    await stampButton(page, 'Imam').click();
    await expectPressed(page, ['Imam']);
    await expect(page.getByText(BROKEN)).toHaveCount(0);
  });

  const lostAnswers: Record<string, (route: Route) => Promise<void>> = {
    'never arrives': (route) => route.abort(),
    'is empty': (route) => route.fulfill({ status: 200, body: '' }),
  };

  for (const [name, lose] of Object.entries(lostAnswers)) {
    test(`rule 7: notices that the change was saved when the answer ${name}`, async ({
      page,
    }) => {
      await createAccount(page.request);
      await page.goto(COMIC);
      await stampButton(page, 'Imam').click();
      await expectPressed(page, ['Imam']);
      await page.route('**/api/me/shelves/wanted/*', async (route) => {
        await route.fetch();
        await lose(route);
      });

      await stampButton(page, 'Želim').click();
      await expectPressed(page, ['Želim']);
      await expect(page.getByText(BROKEN)).toHaveCount(0);
    });
  }

  test('rule 7: an expired session leads to signing in and back', async ({
    page,
  }) => {
    const account = await createAccount(page.request);
    await page.goto(COMIC);
    await page.context().clearCookies();

    await stampButton(page, 'Imam').click();
    await expect(page.getByText('Prijava je istekla.')).toBeVisible();
    await expectPressed(page, []);
    await page.getByRole('link', { name: 'Prijavi se ponovo' }).click();
    await fillSignIn(page, account);
    await form(page).signIn.click();

    await expect(page).toHaveURL(COMIC);
    await expectSignedIn(page, account.shelfName);
    await expectPressed(page, []);
  });

  test('rule 8: a visitor sees the invitation and no buttons', async ({
    page,
  }) => {
    await page.goto(COMIC);

    await expect(page.getByText(INVITATION)).toBeVisible();
    await expect(page.getByText('Udari pečat')).toHaveCount(0);
  });
});

test.describe('series page', () => {
  test('rules 9, 10 and 11: marks what the user owns and counts it', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(SERIES);
    await expect(page.getByText('Imaš 0 od 3 broja')).toBeVisible();

    const first = ownButton(page, 'Prva plima');
    await first.click();
    await expect(page.getByText('Imaš 1 od 3 broja')).toBeVisible();
    await expect(first).toHaveAttribute('aria-pressed', 'true');
    await expect(first).toHaveText('✓ Imam ga');

    const special = ownButton(page, 'Svetionik koji ne spava, tvrdi povez');
    await special.click();
    await expect(special).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Imaš 1 od 3 broja')).toBeVisible();

    await ownButton(page, 'Ostrvo bez imena').click();
    await ownButton(page, 'Svetionik koji ne spava').click();
    await expect(page.getByText('Imaš sve, 3 od 3!')).toBeVisible();

    await first.click();
    await expect(page.getByText('Imaš 2 od 3 broja')).toBeVisible();
    await expect(first).toHaveText('Imam ga');
  });

  test('rule 9: says it next to the comic that was not saved', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(SERIES);
    await page.route(SAVING, (route) => route.fulfill({ status: 500 }));

    await ownButton(page, 'Prva plima').click();
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Prva plima' }),
    ).toContainText(`${BROKEN}.`);
    await expect(page.getByText(BROKEN)).toHaveCount(1);
    await expect(page.getByText('Imaš 0 od 3 broja')).toBeVisible();
  });

  test('rule 9: an expired session leads back to the series', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(SERIES);
    await page.context().clearCookies();

    await ownButton(page, 'Prva plima').click();
    await expect(
      page.getByRole('link', { name: 'Prijavi se ponovo' }),
    ).toHaveAttribute('href', '/prijava?nazad=%2Fserijal%2Fkapetan-bura');
  });

  test('rule 9: a visitor sees neither buttons nor the count', async ({
    page,
  }) => {
    await page.goto(SERIES);

    await expect(page.getByRole('listitem')).toHaveCount(4);
    await expect(page.getByText('Imam ga')).toHaveCount(0);
    await expect(page.getByText(/^Imaš/)).toHaveCount(0);
  });
});

test.describe('rule 26', () => {
  test('the back and forward buttons show the new state', async ({ page }) => {
    await createAccount(page.request);
    await page.goto(SERIES);
    await page
      .getByRole('link', { name: /Svetionik koji ne spava 2024/ })
      .click();
    await expectPressed(page, []);
    await stampButton(page, 'Imam').click();
    await expectPressed(page, ['Imam']);

    await page.goBack();
    await expect(page.getByText('Imaš 1 od 3 broja')).toBeVisible();
    await ownButton(page, 'Svetionik koji ne spava').click();
    await expect(page.getByText('Imaš 0 od 3 broja')).toBeVisible();

    await page.goForward();
    await expectPressed(page, []);
  });

  test('the series waits for a change that the comic page is still saving', async ({
    page,
  }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    const release = await holdRequests(page, SAVING);
    await stampButton(page, 'Imam').click();
    await page.getByRole('link', { name: 'Kapetan Bura, broj 12' }).click();

    const button = ownButton(page, 'Svetionik koji ne spava');
    await expect(button).toBeDisabled();
    release();
    await expect(button).toBeEnabled();
    await expect(page.getByText('Imaš 1 od 3 broja')).toBeVisible();
  });

  for (const minutes of [-10, 10]) {
    test(`a clock that is ${minutes} minutes off changes nothing`, async ({
      page,
      context,
    }) => {
      await page.clock.install({ time: Date.now() + minutes * 60_000 });
      await createAccount(page.request);
      await page.goto(COMIC);
      await page.getByRole('link', { name: 'Kapetan Bura, broj 12' }).click();
      await expect(page.getByText('Imaš 0 od 3 broja')).toBeVisible();
      await page.goBack();
      await stampButton(page, 'Imam').click();
      await expectPressed(page, ['Imam']);
      await page.goForward();
      await expect(page.getByText('Imaš 1 od 3 broja')).toBeVisible();

      const other = await context.newPage();
      await other.goto(COMIC);
      await stampButton(other, 'Imam').click();
      await expectPressed(other, []);
      await page
        .getByRole('link', { name: /Svetionik koji ne spava 2024/ })
        .click();
      await expectPressed(page, []);
    });
  }

  test('a page opened later shows what was changed somewhere else', async ({
    page,
    context,
  }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    await stampButton(page, 'Imam').click();
    await expectPressed(page, ['Imam']);

    const other = await context.newPage();
    await other.goto(COMIC);
    await stampButton(other, 'Imam').click();
    await expectPressed(other, []);

    await page.getByRole('link', { name: 'Kapetan Bura, broj 12' }).click();
    await expect(page.getByText('Imaš 0 od 3 broja')).toBeVisible();
  });

  test('the state is already in the HTML', async ({ page, browser }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    await stampButton(page, 'Imam').click();
    await expectPressed(page, ['Imam']);

    const context = await browser.newContext({
      javaScriptEnabled: false,
      storageState: await page.context().storageState(),
    });
    const plain = await context.newPage();
    await plain.goto(COMIC);
    await expectPressed(plain, ['Imam']);
    await plain.goto(SERIES);
    await expect(plain.getByText('Imaš 1 od 3 broja')).toBeVisible();
    await context.close();
  });
});

test.describe('rule 27', () => {
  test('works with the keyboard only', async ({ page }) => {
    await createAccount(page.request);
    await page.goto(COMIC);
    await tabTo(stampButton(page, 'Imam'));
    await page.keyboard.press('Space');
    await expectPressed(page, ['Imam']);
    await expect(stampButton(page, 'Imam')).toBeFocused();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await expectPressed(page, ['Imam', 'Pročitano']);
  });

  test('fits on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await createAccount(page.request);
    await page.goto(COMIC);
    await stampButton(page, 'Imam').click();
    await stampButton(page, 'Pročitano').click();
    await expectPressed(page, ['Imam', 'Pročitano']);
    await expectNoSidewaysScroll(page);

    await page.goto(SERIES);
    await expect(ownButton(page, 'Prva plima')).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
