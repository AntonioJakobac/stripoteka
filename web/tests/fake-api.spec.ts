import { createServer, type RequestListener } from 'node:http';
import { expect, test } from '@playwright/test';
import {
  BROKEN,
  expectGuest,
  expectNoSidewaysScroll,
  expectSignedIn,
  fillSignIn,
  form,
  header,
  INVITATION,
  newAccount,
} from './account';

// This site reads from port 3103, where nothing runs until a test starts a fake API.
test.use({ baseURL: 'http://localhost:3102' });
// One at a time, because they share the port. Unlike 'serial', a failure does not skip the rest.
test.describe.configure({ mode: 'default' });

async function withFakeApi(
  listener: RequestListener,
  run: () => Promise<void>,
) {
  const api = createServer(listener);
  await new Promise<void>((resolve) => api.listen(3103, resolve));
  try {
    await run();
  } finally {
    api.closeAllConnections();
    await new Promise((resolve) => api.close(resolve));
  }
}

const replyWith =
  (body: unknown): RequestListener =>
  (_request, reply) => {
    reply
      .setHeader('Content-Type', 'application/json')
      .end(JSON.stringify(body));
  };

const BROKEN_TITLE = 'Nešto je puklo | Stripoteka';

const edition = {
  title: 'Naslov',
  number: null,
  year: null,
  pageCount: null,
  description: null,
  series: { slug: 's', name: 'Serijal' },
  publisher: { slug: 'i', name: 'Izdavač' },
  authors: [],
  otherEditions: [],
};

test('rule 13: says something broke, and recovers on retry', async ({
  page,
}) => {
  const response = await page.goto('/');

  expect(response?.status()).toBe(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN);
  await expect(page.getByRole('main')).not.toContainText(
    /fetch|localhost|error|digest/i,
  );

  await withFakeApi(replyWith([]), async () => {
    await page.getByRole('button', { name: 'Probaj ponovo' }).click();
    await expect(page.getByRole('main')).toContainText(
      'U katalogu još nema serijala.',
    );
    await expect(page).toHaveTitle('Stripoteka');
  });
});

for (const path of ['/', '/strip/x', '/serijal/x', '/izdavac/x']) {
  test(`rule 16: ${path} has a title when the server is down`, async ({
    page,
  }) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN);
    await expect(page).toHaveTitle(BROKEN_TITLE);
  });
}

const stuckServers: Record<string, RequestListener> = {
  'never answers': () => {},
  'stops halfway through the answer': (_request, reply) => {
    reply.setHeader('Content-Type', 'application/json').write('{');
  },
  'sends its answer too slowly': (_request, reply) => {
    reply.setHeader('Content-Type', 'application/json');
    const timer = setInterval(() => reply.write(' '), 250);
    reply.on('close', () => clearInterval(timer));
  },
};

for (const [name, listener] of Object.entries(stuckServers)) {
  test(`rule 13: gives up on a server that ${name}`, async ({ page }) => {
    await withFakeApi(listener, async () => {
      await page.goto('/strip/x', { waitUntil: 'commit', timeout: 8_000 });
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN, {
        timeout: 3_000,
      });
    });
  });
}

for (const [name, body] of Object.entries({
  empty: '',
  'not JSON': '<h1>Proxy</h1>',
})) {
  test(`rule 13: an answer that is ${name} is an error`, async ({ page }) => {
    await withFakeApi(
      (_request, reply) => {
        reply.end(body);
      },
      async () => {
        const response = await page.goto('/');
        expect(response?.status()).toBe(500);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          BROKEN,
        );
      },
    );
  });
}

test('rule 13: the home page never says that it does not exist', async ({
  page,
}) => {
  await withFakeApi(
    (_request, reply) => {
      reply.writeHead(404).end('{}');
    },
    async () => {
      const response = await page.goto('/');
      expect(response?.status()).toBe(500);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN);
    },
  );
});

test('asks the API once for a page and its title', async ({ page }) => {
  const requests: (string | undefined)[] = [];

  await withFakeApi(
    (request, reply) => {
      requests.push(request.url);
      replyWith(edition)(request, reply);
    },
    async () => {
      await page.goto('/strip/x');
      await expect(page).toHaveTitle('Naslov, Serijal | Stripoteka');
    },
  );
  expect(requests.filter((url) => url === '/editions/x')).toHaveLength(1);
});

test.describe('account', () => {
  const SESSION = {
    name: '__Host-sid',
    value: 'x',
    domain: 'localhost',
    path: '/',
    secure: true,
  };
  const account = { shelfName: 'Jelena', slug: 'jelena' };

  /** The comic always opens; `answer` is for everything else. */
  const comicAnd =
    (answer: RequestListener): RequestListener =>
    (request, reply) => {
      const listener =
        request.url === '/editions/x' ? replyWith(edition) : answer;
      listener(request, reply);
    };

  const accountAfter =
    (ms: number): RequestListener =>
    (request, reply) => {
      const timer = setTimeout(() => replyWith(account)(request, reply), ms);
      reply.on('close', () => clearTimeout(timer));
    };

  test('rule 17: without a cookie nobody asks who is signed in', async ({
    page,
  }) => {
    const requests: (string | undefined)[] = [];
    await withFakeApi(
      (request, reply) => {
        requests.push(request.url);
        replyWith(edition)(request, reply);
      },
      async () => {
        await page.goto('/strip/x');
        await expectGuest(page);
        await page.goto('/prijava');
        await expectGuest(page);
      },
    );
    expect(requests).toContain('/editions/x');
    expect(requests).not.toContain('/me');
  });

  test.describe('with a cookie', () => {
    // Without JavaScript, only what is already in the HTML counts.
    test.use({ javaScriptEnabled: false });
    test.beforeEach(({ context }) => context.addCookies([SESSION]));

    test('rule 17: an expired session means a visitor', async ({ page }) => {
      await withFakeApi(
        comicAnd((_request, reply) => {
          reply.writeHead(401).end('{}');
        }),
        async () => {
          await page.goto('/strip/x');
          await expectGuest(page);
          await expect(page.getByText(INVITATION)).toBeVisible();
        },
      );
    });

    test('rules 16 and 17: waits a second for the name', async ({ page }) => {
      await withFakeApi(comicAnd(accountAfter(1_000)), async () => {
        await page.goto('/strip/x');
        await expectSignedIn(page, account.shelfName);
      });
    });

    const unclearAnswers: Record<string, RequestListener> = {
      'comes after four seconds': accountAfter(4_000),
      'is an error': (_request, reply) => {
        reply.writeHead(500).end('{}');
      },
      'is cut off': (request) => {
        request.socket.destroy();
      },
      'is a web page': (_request, reply) => {
        reply.end('<h1>Proxy</h1>');
      },
      'is empty': (_request, reply) => {
        reply.end();
      },
      'is null': replyWith(null),
      'has no name': replyWith({}),
    };

    for (const [name, answer] of Object.entries(unclearAnswers)) {
      test(`rules 17 and 18: claims nothing when the answer ${name}`, async ({
        page,
      }) => {
        await withFakeApi(comicAnd(answer), async () => {
          await page.goto('/strip/x');
          await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            'Naslov',
          );
          await expect(header(page)).toHaveText('StripotekaSerijali');
          await expect(page.getByText(INVITATION)).toHaveCount(0);

          await page.goto('/prijava');
          await expect(form(page).signIn).toBeVisible();
          await expect(header(page)).toHaveText('StripotekaSerijali');
        });
      });
    }
  });

  test('rule 17: the next page asks again who is signed in', async ({
    page,
    context,
  }) => {
    await context.addCookies([SESSION]);
    let asked = 0;
    const series = { ...edition.series, finished: true, editionCount: 1 };
    await withFakeApi(
      (request, reply) => {
        if (request.url === '/editions/x') {
          replyWith(edition)(request, reply);
        } else if (request.url === '/me') {
          asked++;
          reply.writeHead(asked === 1 ? 500 : 200, {
            'Content-Type': 'application/json',
          });
          reply.end(JSON.stringify(account));
        } else {
          replyWith({
            ...series,
            description: null,
            publisher: edition.publisher,
            editions: [],
          })(request, reply);
        }
      },
      async () => {
        await page.goto('/strip/x');
        await expect(header(page)).toHaveText('StripotekaSerijali');
        await page.getByRole('main').getByRole('link').first().click();
        await expect(page).toHaveURL('/serijal/s');
        await expectSignedIn(page, account.shelfName);
      },
    );
  });

  test('rules 10 and 20: a form survives a server that is down', async ({
    page,
  }) => {
    const visitor = newAccount();
    const { email, password, signIn } = form(page);
    await page.goto('/prijava?nazad=/strip/x');
    await fillSignIn(page, visitor);
    await signIn.click();
    await expect(page.getByText(BROKEN)).toBeVisible();
    await expect(email).toHaveValue(visitor.email);
    await expect(password).toHaveValue(visitor.password);

    let address: unknown;
    await withFakeApi(
      comicAnd((request, reply) => {
        if (request.url === '/auth/sign-in') {
          address = request.headers['x-forwarded-for'];
        }
        replyWith(account)(request, reply);
      }),
      async () => {
        await signIn.click();
        await expect(page).toHaveURL('/strip/x');
      },
    );
    // The API counts attempts by this address.
    expect(address).toMatch(/127\.0\.0\.1|::1/);
  });
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const word = 'Najnesrazmernodugačkijiizmišljeninaslov'.repeat(3);
  const link = { slug: 'x', name: word };
  const edition = { ...link, title: word, number: 1234, year: 2024 };
  const series = { ...link, finished: true, editionCount: 1, publisher: link };
  const pages = {
    '/': [series],
    '/serijal/x': { ...series, description: word, editions: [edition] },
    '/izdavac/x': {
      ...link,
      description: word,
      website: null,
      series: [series],
    },
    '/strip/x': {
      ...edition,
      pageCount: 96,
      description: word,
      series: link,
      publisher: link,
      authors: [{ name: word, role: 'WRITER' }],
      otherEditions: [{ ...edition, slug: 'y', publisher: link }],
    },
  };

  for (const [path, body] of Object.entries(pages)) {
    test(`rule 17: a very long word does not widen ${path}`, async ({
      page,
    }) => {
      await withFakeApi(replyWith(body), async () => {
        await page.goto(path);
        await expect(page.getByRole('main')).toContainText(word);
      });
      await expectNoSidewaysScroll(page);
    });
  }
});
