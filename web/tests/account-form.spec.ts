import { expect, type Locator, type Page, test } from '@playwright/test';
import {
  BROKEN,
  COMIC,
  createAccount,
  expectError,
  expectNoError,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  fillSignUp,
  form,
  holdRequests,
  newAccount,
} from './account';

const SIGN_UP = '/prijava?tab=registracija';

const NAME_LENGTH = 'Ime ima od 3 do 30 znakova.';
const NAME_CHARACTERS =
  'Koristi latinicu, cifre, razmak i crticu. Na početku i kraju mora biti slovo ili cifra.';
const NAME_TAKEN = 'To ime je zauzeto. Probaj drugo.';
const EMAIL_INVALID = 'Upiši ispravan email.';
const EMAIL_TAKEN = 'Već postoji nalog sa ovim emailom.';
const PASSWORD_LENGTH = 'Lozinka ima od 8 do 128 znakova.';

/** Every address the browser asks for, with the pages it opens. */
function watchAddresses(page: Page) {
  const addresses: string[] = [];
  page.on('request', (request) => addresses.push(request.url()));
  return addresses;
}

test.describe('checks while typing', () => {
  test.beforeEach(({ page }) => page.goto(SIGN_UP));

  for (const [field, text, error] of [
    ['shelfName', 'A', NAME_LENGTH],
    ['shelfName', ' ab ', NAME_LENGTH],
    ['shelfName', 'a'.repeat(31), NAME_LENGTH],
    ['shelfName', 'Ana!', NAME_CHARACTERS],
    ['shelfName', '-Ana', NAME_CHARACTERS],
    ['shelfName', 'Ана', NAME_CHARACTERS],
    ['password', 'sedam77', PASSWORD_LENGTH],
    ['password', 'a'.repeat(129), PASSWORD_LENGTH],
  ] as const) {
    test(`rule 7: "${text}" in ${field} is wrong at once`, async ({ page }) => {
      const input = form(page)[field];
      await input.fill(text);
      await expectError(input, error);

      await input.fill(newAccount()[field]);
      await expectNoError(input);
      await expect(page.getByText(error)).toHaveCount(0);
    });
  }

  test('rule 7: shows one error per field', async ({ page }) => {
    await form(page).shelfName.fill('!');

    await expectError(form(page).shelfName, NAME_LENGTH);
    await expect(page.getByText(NAME_CHARACTERS)).toHaveCount(0);
  });

  test('rule 7: a field that was emptied is wrong', async ({ page }) => {
    await form(page).shelfName.fill('Ana');
    await form(page).shelfName.fill('');

    await expectError(form(page).shelfName, NAME_LENGTH);
  });

  for (const text of [
    'jelena',
    'jelena@',
    'jelena@primer',
    'a b@primer.rs',
    `${'a'.repeat(245)}@primer.rs`,
  ]) {
    test(`rule 7: "${text}" is wrong after leaving the email`, async ({
      page,
    }) => {
      const { email } = form(page);
      await email.fill(text);
      await expectNoError(email);

      await email.blur();
      await expectError(email, EMAIL_INVALID);
      await email.fill(newAccount().email);
      await expectNoError(email);
    });
  }

  test('rule 7: changing a right email waits again until it is left', async ({
    page,
  }) => {
    const { email } = form(page);
    await email.fill(newAccount().email);
    await email.blur();
    await email.fill('j');
    await expectNoError(email);

    await email.blur();
    await expectError(email, EMAIL_INVALID);
    await email.fill('je');
    await expectError(email, EMAIL_INVALID);
  });

  test('rule 7: a field that was only visited has no error', async ({
    page,
  }) => {
    const { shelfName, email, password } = form(page);
    const fields = [shelfName, email, password];
    for (const field of fields) {
      await field.focus();
      await field.blur();
    }

    for (const field of fields) {
      await expectNoError(field);
    }
  });

  test('rule 19: the button waits until every field is right', async ({
    page,
  }) => {
    const account = newAccount();
    const { shelfName, email, password, signUp } = form(page);

    await expect(signUp).toBeDisabled();
    await shelfName.fill(account.shelfName);
    await email.fill(account.email);
    await expect(signUp).toBeDisabled();
    await password.fill(account.password);
    await expect(signUp).toBeEnabled();
    await email.fill('jelena');
    await expect(signUp).toBeDisabled();
  });
});

test('rule 7: the sign-in form complains only about empty fields', async ({
  page,
}) => {
  await page.goto('/prijava');
  const { email, password, signIn } = form(page);
  await fillSignIn(page, { email: 'jelena', password: 'x' });
  await expectNoError(email);
  await expectNoError(password);

  await email.fill('');
  await password.fill('');
  await expectError(email, 'Upiši email.');
  await expectError(password, 'Upiši lozinku.');
  await expect(signIn).toBeDisabled();
});

test('rule 7: a taken name and email are reported together', async ({
  page,
  request,
}) => {
  const account = await createAccount(request);
  await page.goto(SIGN_UP);
  await fillSignUp(page, account);
  const { shelfName, email, password, signUp } = form(page);
  await signUp.click();
  await expectError(shelfName, NAME_TAKEN);
  await expectError(email, EMAIL_TAKEN);

  const free = newAccount();
  await shelfName.fill(free.shelfName);
  await expectNoError(shelfName);
  await expectError(email, EMAIL_TAKEN);
  await expect(email).toHaveValue(account.email);
  await expect(password).toHaveValue(account.password);

  await email.fill(free.email);
  await expectNoError(email);
  await signUp.click();
  await expectSignedIn(page, free.shelfName);
});

test.describe('before the page is ready', () => {
  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false });

    for (const path of ['/prijava', SIGN_UP]) {
      test(`rule 19: ${path} sends nothing`, async ({ page }) => {
        const addresses = watchAddresses(page);
        const { shelfName, password, signIn, signUp } = form(page);
        const account = newAccount();
        await page.goto(path);
        await fillSignIn(page, account);
        if (path === SIGN_UP) {
          await shelfName.fill(account.shelfName);
        }
        await expect(signIn.or(signUp)).toBeDisabled();
        await password.press('Enter');

        // A form sent by the browser would have asked for its address before this one.
        await page.goto('/');
        expect(addresses.join()).not.toContain(account.password);
      });

      test(`rule 19: ${path} keeps the password out of the address if the browser sends the form`, async ({
        page,
      }) => {
        const addresses = watchAddresses(page);
        const { password, signIn, signUp } = form(page);
        const account = newAccount();
        await page.goto(path);
        await fillSignIn(page, account);
        const button = signIn.or(signUp);
        await expect(button).toHaveAttribute('autocomplete', 'off');

        // After a reload Firefox can bring the button back enabled.
        await button.evaluate((element) => element.removeAttribute('disabled'));
        const sent = page.waitForRequest(
          (request) => request.method() === 'POST',
        );
        await password.press('Enter');
        await sent;
        await page.waitForLoadState();

        expect(page.url()).not.toContain(account.password);
        expect(addresses.join()).not.toContain(account.password);
      });
    }
  });

  test('rule 19: what is already in the fields counts once it is ready', async ({
    page,
  }) => {
    const addresses = watchAddresses(page);
    const account = newAccount();
    const release = await holdRequests(page, '**/_next/static/**/*.js');
    await page.goto(SIGN_UP, { waitUntil: 'commit' });
    await fillSignUp(page, account);
    await expect(form(page).signUp).toBeDisabled();
    await form(page).password.press('Enter');

    release();
    await expect(form(page).signUp).toBeEnabled();
    await form(page).signUp.click();
    await expectSignedIn(page, account.shelfName);
    expect(addresses.join()).not.toContain(account.password);
  });

  test('rules 7 and 19: wrong text already in the fields gets its errors', async ({
    page,
  }) => {
    const release = await holdRequests(page, '**/_next/static/**/*.js');
    await page.goto(SIGN_UP, { waitUntil: 'commit' });
    await fillSignUp(page, { shelfName: 'A', email: 'jelena', password: 'x' });
    await expectNoError(form(page).shelfName);

    release();
    await expectError(form(page).shelfName, NAME_LENGTH);
    await expectError(form(page).email, EMAIL_INVALID);
    await expectError(form(page).password, PASSWORD_LENGTH);
    await expect(form(page).signUp).toBeDisabled();
  });
});

test('rule 19: a double click sends one request', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/auth/sign-in', async (route) => {
    requests++;
    await route.fulfill({ status: 500 });
  });
  const release = await holdRequests(page, '**/api/auth/sign-in');
  await page.goto('/prijava');
  await fillSignIn(page, newAccount());
  const { password, signIn } = form(page);
  await signIn.dblclick();
  await expect(signIn).toBeDisabled();
  await password.press('Enter');

  release();
  await expect(page.getByText(BROKEN)).toBeVisible();
  expect(requests).toBe(1);
});

test.describe('when sending fails', () => {
  const answers = {
    'an error without a body': { status: 500 },
    'an unknown code': { status: 400, json: { errors: [{ code: 'NEW' }] } },
    'an empty list of errors': { status: 400, json: { errors: [] } },
    'an error in a field that the form does not have': {
      status: 400,
      json: { errors: [{ field: 'nickname', code: 'EMAIL_INVALID' }] },
    },
    'a web page': { status: 200, body: '<h1>Proxy</h1>' },
    'an empty answer': { status: 200, body: '' },
  };

  for (const [name, answer] of Object.entries(answers)) {
    test(`rule 20: ${name} means that something broke`, async ({ page }) => {
      const account = newAccount();
      const { shelfName, email, password, signUp } = form(page);
      await page.route('**/api/auth/sign-up', (route) => route.fulfill(answer));
      await page.goto(SIGN_UP);
      await fillSignUp(page, account);
      await signUp.click();

      await expect(page.getByText(BROKEN)).toBeVisible();
      await expect(shelfName).toHaveValue(account.shelfName);
      await expect(email).toHaveValue(account.email);
      await expect(password).toHaveValue(account.password);
      await expect(signUp).toBeEnabled();
    });
  }

  test('rule 20: gives up after 10 seconds of silence', async ({ page }) => {
    await holdRequests(page, '**/api/auth/sign-in');
    await page.goto('/prijava');
    await fillSignIn(page, newAccount());
    const start = Date.now();
    await form(page).signIn.click();

    await expect(page.getByText(BROKEN)).toBeVisible({ timeout: 15_000 });
    expect(Date.now() - start).toBeGreaterThan(9_500);
    await expect(form(page).signIn).toBeEnabled();
  });

  test('rule 20: says so without the internet, and then works', async ({
    page,
    context,
    request,
  }) => {
    const account = await createAccount(request);
    await page.goto(`/prijava?nazad=${COMIC}`);
    await fillSignIn(page, account);
    await context.setOffline(true);
    await form(page).signIn.click();
    await expect(page.getByText(BROKEN)).toBeVisible();

    await context.setOffline(false);
    await form(page).signIn.click();
    await expect(page).toHaveURL(COMIC);
    await expectSignedIn(page, account.shelfName);
  });
});

test('rule 21: the eye shows and hides the password', async ({ page }) => {
  await page.goto('/prijava');
  const { password } = form(page);
  await password.fill('papirni-brod-42');
  await expect(password).toHaveAttribute('type', 'password');

  await page.getByRole('button', { name: 'Prikaži lozinku' }).click();
  await expect(password).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sakrij lozinku' }).click();
  await expect(password).toHaveAttribute('type', 'password');
  await expect(password).toHaveValue('papirni-brod-42');
});

test('rule 21: the keyboard is enough to sign up', async ({ page }) => {
  const tabTo = async (target: Locator) => {
    const isFocused = () =>
      target.evaluate((element) => element === document.activeElement);
    for (let presses = 0; presses < 20 && !(await isFocused()); presses++) {
      await page.keyboard.press('Tab');
    }
    await expect(target).toBeFocused();
  };
  const account = newAccount();
  await page.goto(SIGN_UP);

  for (const name of ['shelfName', 'email', 'password'] as const) {
    await tabTo(form(page)[name]);
    await page.keyboard.type(account[name]);
  }
  await tabTo(page.getByRole('button', { name: 'Prikaži lozinku' }));
  await page.keyboard.press('Space');
  await expect(form(page).password).toHaveAttribute('type', 'text');
  await tabTo(form(page).signUp);
  await page.keyboard.press('Enter');

  await expectSignedIn(page, account.shelfName);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('rule 21: no state of the forms scrolls sideways', async ({
    page,
    request,
  }) => {
    const taken = await createAccount(request);
    const { shelfName, email, password, signIn, signUp } = form(page);

    await page.goto(SIGN_UP);
    await expectNoSidewaysScroll(page);

    await fillSignUp(page, {
      shelfName: 'Ana!',
      email: 'a'.repeat(300),
      password: 'x',
    });
    await expectError(shelfName, NAME_CHARACTERS);
    await expectError(email, EMAIL_INVALID);
    await expectError(password, PASSWORD_LENGTH);
    await expectNoSidewaysScroll(page);

    await fillSignUp(page, taken);
    await signUp.click();
    await expectError(shelfName, NAME_TAKEN);
    await expectError(email, EMAIL_TAKEN);
    await expectNoSidewaysScroll(page);

    await page.route('**/api/auth/sign-in', (route) => route.abort());
    await page.goto('/prijava');
    await expectNoSidewaysScroll(page);
    await fillSignIn(page, taken);
    await signIn.click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await expectNoSidewaysScroll(page);
  });
});
