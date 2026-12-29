import { createServer, type RequestListener } from 'node:http';
import { expect, type Page, test } from '@playwright/test';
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
  tabTo,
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

const home = { asOf: 1, newest: [], topRated: [], reviews: [] };

const replyWithEach =
  (answers: Record<string, unknown>): RequestListener =>
  (request, reply) => {
    const body = answers[request.url ?? ''];
    if (body === undefined) {
      reply.writeHead(500).end('{}');
    } else {
      replyWith(body)(request, reply);
    }
  };

const BROKEN_TITLE = 'Nešto je puklo | Stripoteka';

const SESSION = {
  name: '__Host-sid',
  value: 'x',
  domain: 'localhost',
  path: '/',
  secure: true,
};

const edition = {
  id: 1,
  title: 'Naslov',
  number: null,
  year: null,
  pageCount: null,
  description: null,
  series: { slug: 's', name: 'Serijal' },
  publisher: { slug: 'i', name: 'Izdavač' },
  authors: [],
  otherEditions: [],
  cover: null,
  rating: { average: null, count: 0 },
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

  const empty = replyWithEach({ '/home': home, '/series': [] });
  await withFakeApi(empty, async () => {
    await page.getByRole('button', { name: 'Probaj ponovo' }).click();
    await expect(page.getByRole('main')).toContainText(
      'U katalogu još nema serijala.',
    );
    // Home page, rule 1: a part with nothing to show has no title either.
    await expect(page.getByRole('heading', { level: 2 })).toHaveText([
      'Svi serijali',
    ]);
    await expect(page).toHaveTitle('Stripoteka');
  });
});

for (const path of [
  '/',
  '/strip/x',
  '/serijal/x',
  '/izdavac/x',
  '/pretraga?q=x',
  '/korisnik/x',
]) {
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

test.describe('search', () => {
  const found = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      ...edition,
      slug: `${index}`,
    }));

  test('rule 14: goes through the pages and keeps the search', async ({
    page,
  }) => {
    const requests: (string | undefined)[] = [];
    await withFakeApi(
      (request, reply) => {
        requests.push(request.url);
        const wanted = new URL(request.url ?? '', 'http://x').searchParams;
        const isLast = wanted.get('page') === '2';
        replyWith({
          items: found(isLast ? 1 : 50),
          total: 51,
          page: isLast ? 2 : 1,
          lastPage: 2,
          isGuess: false,
        })(request, reply);
      },
      async () => {
        await page.goto('/pretraga?q=na%20i%26b');
        const rows = page.getByRole('main').getByRole('listitem');
        await expect(rows).toHaveCount(50);
        // Next also asks for the comics that are in view, before anyone opens them.
        expect(requests.filter((url) => url?.startsWith('/search'))).toEqual([
          '/search?q=na+i%26b',
        ]);

        // Home page, rule 23: the order stays on the next page, and a new order opens the first.
        await page.getByRole('link', { name: 'Najnoviji' }).click();
        await expect(page).toHaveURL('/pretraga?q=na+i%26b&poredaj=godina');
        await page.getByRole('link', { name: 'Sledeća' }).click();
        await expect(page).toHaveURL(
          '/pretraga?q=na+i%26b&poredaj=godina&strana=2',
        );
        expect(requests).toContain('/search?q=na+i%26b&page=2&sort=year');
        // There is only one comic on this page, but more were found.
        await page.getByRole('link', { name: 'Najbolje ocenjeni' }).click();
        await expect(page).toHaveURL('/pretraga?q=na+i%26b&poredaj=ocena');
        await page.getByRole('link', { name: 'Po serijalu i broju' }).click();
        await expect(page).toHaveURL('/pretraga?q=na+i%26b');

        await page.getByRole('link', { name: 'Sledeća' }).click();
        await expect(page).toHaveURL('/pretraga?q=na+i%26b&strana=2');
        await expect(rows).toHaveCount(1);
        await expect(page.getByRole('main')).toContainText('Strana 2 od 2');
        await expect(page.getByRole('main')).toContainText(
          '51 strip za „na i&b“',
        );

        await page.getByRole('link', { name: 'Prethodna' }).click();
        await expect(page).toHaveURL('/pretraga?q=na+i%26b');
        await expect(rows).toHaveCount(50);
      },
    );
  });

  test('rules 18 and 20: going back after a failure shows the search again', async ({
    page,
  }) => {
    let isBroken = false;
    await withFakeApi(
      (request, reply) => {
        // From this search on nothing works, so going back must not ask again.
        isBroken ||= request.url === '/search?q=broken';
        if (isBroken) {
          reply.writeHead(500).end('{}');
          return;
        }
        replyWith({
          items: found(1),
          total: 1,
          page: 1,
          lastPage: 1,
          isGuess: false,
        })(request, reply);
      },
      async () => {
        await page.goto('/pretraga?q=works');
        const result = page.getByRole('main').getByRole('listitem');
        await expect(result).toHaveCount(1);
        await page.getByRole('searchbox').fill('broken');
        await page.getByRole('searchbox').press('Enter');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          BROKEN,
        );

        await page.goBack();
        await expect(page).toHaveURL('/pretraga?q=works');
        await expect(result).toHaveCount(1);
        await expect(page.getByText(BROKEN)).toHaveCount(0);
        await expect(page).toHaveTitle('Pretraga: works | Stripoteka');
      },
    );
  });

  test('rule 15: says so when the catalog is empty', async ({ page }) => {
    const nothing = {
      items: [],
      total: 0,
      page: 1,
      lastPage: 1,
      isGuess: false,
    };
    await withFakeApi(replyWith(nothing), async () => {
      await page.goto('/pretraga');
      await expect(page.getByRole('main')).toContainText(
        'Još nema nijednog stripa.',
      );
      await expect(page.getByRole('main')).not.toContainText('Hm…');
    });
  });
});

test.describe('account', () => {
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
          await expect(header(page)).toHaveText(
            'StripotekaPretraži katalogSerijali',
          );
          await expect(page.getByText(INVITATION)).toHaveCount(0);

          await page.goto('/prijava');
          await expect(form(page).signIn).toBeVisible();
          await expect(header(page)).toHaveText(
            'StripotekaPretraži katalogSerijali',
          );
        });
      });
    }
  });

  test.describe('shelves of a signed-in user', () => {
    test.use({ viewport: { width: 390, height: 844 } });
    test.beforeEach(({ context }) => context.addCookies([SESSION]));

    const word = 'Najnesrazmernodugačkijiizmišljeninaslov'.repeat(3);
    const series = {
      ...edition.series,
      id: 1,
      finished: true,
      description: null,
      publisher: edition.publisher,
      editions: [{ id: 1, slug: 'x', title: word, number: null, year: null }],
    };
    const signedInAnd =
      (shelves: RequestListener): RequestListener =>
      (request, reply) => {
        const url = request.url ?? '';
        const listener = url.startsWith('/me/shelves/')
          ? shelves
          : replyWith(
              url === '/me'
                ? account
                : url.startsWith('/series/')
                  ? series
                  : edition,
            );
        listener(request, reply);
      };

    const unclear: Record<string, RequestListener> = {
      'never comes': () => {},
      'is an error': (_request, reply) => {
        reply.writeHead(500).end('{}');
      },
      'is null': replyWith(null),
      'is something else': replyWith({}),
    };

    for (const [name, answer] of Object.entries(unclear)) {
      test(`shelves, rule 8: no buttons when the answer ${name}`, async ({
        page,
      }) => {
        await withFakeApi(signedInAnd(answer), async () => {
          for (const [path, title] of [
            ['/strip/x', 'Naslov'],
            ['/serijal/s', 'Serijal'],
          ]) {
            await page.goto(path);
            await expect(page.getByRole('heading', { level: 1 })).toHaveText(
              title,
            );
            await expectSignedIn(page, account.shelfName);
            await expect(page.getByText(INVITATION)).toHaveCount(0);
            await expect(
              page.getByRole('main').getByRole('button'),
            ).toHaveCount(0);
          }
        });
      });
    }

    for (const [name, answer] of Object.entries(unclear)) {
      test(`ratings, rule 20: no buttons and no reviews when the answer ${name}`, async ({
        page,
      }) => {
        const listener: RequestListener = (request, reply) =>
          /^\/me\/ratings|\/reviews/.test(request.url ?? '')
            ? answer(request, reply)
            : replyWith(
                request.url === '/me'
                  ? account
                  : { ...edition, rating: { average: 4.5, count: 1000 } },
              )(request, reply);
        await withFakeApi(listener, async () => {
          await page.goto('/strip/x');
          const main = page.getByRole('main');
          await expect(main).toContainText('4,5 od 5, ocenilo 1000 čitalaca');
          await expect(main).toContainText(
            'Utisci trenutno ne mogu da se učitaju.',
          );
          await expect(main.getByRole('button')).toHaveCount(0);
          await expect(main.getByRole('textbox')).toHaveCount(0);
          await expect(main).not.toContainText(/Prijavi se|Prvo oceni/);
        });
      });
    }

    test('shelves, rules 11 and 27: a special with a very long title fits, and is not counted', async ({
      page,
    }) => {
      await withFakeApi(
        signedInAnd(replyWith({ asOf: 1, editions: [] })),
        async () => {
          await page.goto('/serijal/s');
          await expect(page.getByRole('button', { name: word })).toBeVisible();
          await expect(page.getByText(/^Imaš/)).toHaveCount(0);
          await expectNoSidewaysScroll(page);
        },
      );
    });
  });

  test.describe('profile on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    const comicOnShelf = (number: number) => ({
      onShelf: true,
      number,
      lastNumber: null,
      count: 1,
      slug: `s-${number}`,
      title: `Broj ${number}`,
    });
    const word = 'Najnesrazmernodugačkijiizmišljeninaslov'.repeat(2);
    const profile = {
      ...account,
      asOf: 1,
      memberSince: '2026-03',
      counts: { owned: 60, read: 0, wanted: 0 },
      unread: 60,
      series: [
        {
          id: 1,
          slug: 's',
          name: word,
          owned: 60,
          total: 298,
          spines: [
            ...Array.from({ length: 60 }, (_, i) => comicOnShelf(i + 1)),
            {
              onShelf: false,
              number: 61,
              lastNumber: 300,
              count: 238,
              slug: null,
              title: null,
            },
          ],
        },
      ],
      editions: [],
      page: 2,
      lastPage: 3,
      closest: [{ id: 1, slug: 's', name: word, owned: 60, total: 298 }],
      lastRatings: [
        {
          slug: 's-1',
          title: word,
          number: 1,
          seriesName: word,
          cover: null,
          value: 5,
          review: word.repeat(12),
        },
      ],
    };

    test('shelves, rules 12, 16, 20 and 27: a long shelf scrolls inside itself', async ({
      page,
    }) => {
      await withFakeApi(replyWith(profile), async () => {
        await page.goto('/korisnik/jelena?polica=procitano&strana=2');
        await expect(page.getByText('od marta 2026.')).toBeVisible();
        const gap = page.getByRole('link', { name: /61 do 300/ });
        await expect(gap).toHaveText('61 do 300238 stripova');
        await expect(gap).toHaveAttribute('href', '/serijal/s');
        await expectNoSidewaysScroll(page);
        await gap.focus();
        await expect(gap).toBeInViewport();
        await expectNoSidewaysScroll(page);

        await expect(
          page.getByRole('link', { name: 'Prethodna' }),
        ).toHaveAttribute('href', '/korisnik/jelena?polica=procitano');
        await expect(
          page.getByRole('link', { name: 'Sledeća' }),
        ).toHaveAttribute('href', '/korisnik/jelena?polica=procitano&strana=3');
      });
    });

    test('shelves, rule 12: claims nothing when it is unknown who is looking', async ({
      page,
      context,
    }) => {
      await context.addCookies([SESSION]);
      await withFakeApi(
        (request, reply) => {
          if (request.url === '/me') {
            reply.writeHead(500).end('{}');
          } else {
            replyWith(profile)(request, reply);
          }
        },
        async () => {
          await page.goto('/korisnik/jelena');
          await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            'Police: Jelena',
          );
          await expect(page.getByText('Gledaš tuđe police')).toHaveCount(0);
        },
      );
    });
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
        await expect(header(page)).toHaveText(
          'StripotekaPretraži katalogSerijali',
        );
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
      rating: { average: 4.5, count: 1000 },
      cover: {
        small: '/covers/x-160.webp',
        medium: '/covers/x-480.webp',
        large: '/covers/x-1200.webp',
        source: word,
        width: 700,
        height: 1000,
      },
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

// The numbers of the rules are from docs/specs/pocetna.md.
test.describe('home page', () => {
  const word = 'Najnesrazmernodugačkijiizmišljeninaslov'.repeat(3);
  const account = { shelfName: 'Jelena', slug: 'jelena', isEditor: false };
  const comic = {
    slug: 'x',
    title: word,
    number: null,
    seriesName: word,
    cover: null,
  };
  const full = {
    asOf: 1,
    newest: [{ ...comic, publisherName: word }],
    topRated: [{ ...comic, rating: { average: 4.7, count: 1000 } }],
    reviews: [
      {
        id: 1,
        shelfName: word,
        slug: 'jelena',
        value: 4,
        review: `${word}\n`.repeat(9),
        edition: comic,
      },
    ],
  };
  const series = [
    {
      slug: 'x',
      name: word,
      finished: true,
      editionCount: 1,
      publisher: { slug: 'x', name: word },
    },
  ];
  const spine = { onShelf: true, lastNumber: null, count: 1, title: word };
  const shelf = {
    asOf: 1,
    ...account,
    counts: { owned: 61, read: 61, wanted: 0 },
    unread: 0,
    closest: [{ id: 1, slug: 'x', name: word, owned: 1, total: 2 }],
    series: [1, 2, 3, 4, 5, 6].map((id) => ({
      id,
      slug: `s${id}`,
      name: `Serijal ${id}`,
      owned: 10,
      total: 10,
      spines: Array.from({ length: 10 }, (_, index) => ({
        ...spine,
        number: index + 1,
        slug: `s${id}-${index}`,
      })),
    })),
  };
  const SHELF = '/users/jelena/shelves/owned';
  const answers = { '/home': full, '/series': series, '/me': account };
  const main = (page: Page) => page.getByRole('main');
  const mine = (page: Page) =>
    main(page).getByRole('link', { name: 'Moje police' });
  const start = (page: Page) =>
    main(page).getByRole('link', { name: 'Napravi svoju policu' });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    test('rules 2, 5, 7, 16 and 26: long content, with and without a shelf', async ({
      page,
      context,
    }) => {
      await context.addCookies([SESSION]);
      const all = replyWithEach({ ...answers, [SHELF]: shelf });
      await withFakeApi(all, async () => {
        await page.goto('/');
        await expect(main(page)).toContainText('61 strip na polici.');
        // Nothing waits to be read.
        await expect(main(page)).not.toContainText('Na čitanje čeka');
        await expect(main(page).locator('svg:has-text("Prrr…")')).toBeHidden();
        await expectNoSidewaysScroll(page);
        const names = page.getByRole('list', { name: /^Serijal \d$/ });
        await expect(names).toHaveCount(5);
        await expect(
          main(page).getByRole('region', { name: 'Najbliže celoj slici' }),
        ).toBeVisible();
        await expect(
          page.getByRole('link', { name: `${word}, ${word}` }),
        ).toBeVisible();

        const review = page
          .getByRole('region', { name: 'Šta kažu čitaoci' })
          .getByRole('paragraph')
          .first();
        const lines = await review.evaluate(
          (element) =>
            element.clientHeight /
            parseFloat(getComputedStyle(element).lineHeight),
        );
        expect(Math.round(lines)).toBe(6);

        await tabTo(page.getByRole('link', { name: 'Preskoči policu' }));
        await page.keyboard.press('Enter');
        await page.keyboard.press('Tab');
        await expect(
          page
            .getByRole('region', { name: 'Napravi mesto na polici' })
            .getByRole('link'),
        ).toBeFocused();
      });
    });
  });

  test('rule 7: without the shelf or the visitor, the rest is there', async ({
    page,
    context,
  }) => {
    await context.addCookies([SESSION]);
    const { '/me': _me, ...unknown } = answers;
    for (const known of [answers, unknown, { ...answers, [SHELF]: {} }]) {
      await withFakeApi(replyWithEach(known), async () => {
        const response = await page.goto('/');
        expect(response?.status()).toBe(200);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          'Svi tvoji stripovi na jednoj polici',
        );
        await expect(main(page).locator('svg:has-text("Prrr…")')).toBeVisible();
        await expect(page.getByRole('heading', { level: 2 })).toHaveText([
          'Napravi mesto na polici',
          'Najjači prasak',
          'Šta kažu čitaoci',
          'Svi serijali',
        ]);
        await expect(mine(page)).toHaveCount(0);
        await expect(start(page)).toHaveCount(0);
      });
    }
  });

  for (const missing of ['/home', '/series']) {
    test(`rule 27: without ${missing} the whole page is broken`, async ({
      page,
    }) => {
      const rest = { ...answers, [missing]: undefined };
      await withFakeApi(replyWithEach(rest), async () => {
        const response = await page.goto('/');
        expect(response?.status()).toBe(500);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          BROKEN,
        );
      });
    });
  }
});

test.describe('admin', () => {
  const editor = { shelfName: 'Jelena', slug: 'jelena', isEditor: true };
  const publisher = { id: 1, name: 'Izdavač' };
  const series = { id: 1, name: 'Serijal', publisher };
  const comic = (id: number) => ({
    id,
    slug: `s-${id}`,
    title: `Naslov ${id}`,
    number: id,
    year: 2024,
    series,
  });
  const noComics = { items: [], total: 0, page: 1, lastPage: 1 };

  const LISTS = {
    '/admin': 'stripa',
    '/admin/serijali': 'serijala',
    '/admin/izdavaci': 'izdavača',
    '/admin/autori': 'autora',
  };
  const PATHS = Object.keys(LISTS);

  const editorAnd =
    (answer: RequestListener): RequestListener =>
    (request, reply) => {
      const listener = request.url === '/me' ? replyWith(editor) : answer;
      listener(request, reply);
    };

  const serverError: RequestListener = (_request, reply) => {
    reply.writeHead(500).end('{}');
  };

  test.beforeEach(({ context }) => context.addCookies([SESSION]));

  for (const path of PATHS) {
    test(`rule 4: ${path} says something broke when nobody knows who is looking`, async ({
      page,
    }) => {
      const expectBroken = async () => {
        const response = await page.goto(path);
        expect(response?.status()).toBe(500);
        await expect(page).toHaveURL(path);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          BROKEN,
        );
        await expect(page).toHaveTitle(BROKEN_TITLE);
        await expect(header(page)).toHaveText(
          'StripotekaPretraži katalogSerijali',
        );
      };
      await expectBroken();
      await withFakeApi(serverError, expectBroken);
      await withFakeApi(() => {}, expectBroken);
    });
  }

  test('rule 4: the panel recovers on retry', async ({ page }) => {
    await page.goto('/admin');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN);
    await withFakeApi(editorAnd(replyWith(noComics)), async () => {
      await page.getByRole('button', { name: 'Probaj ponovo' }).click();
      await expect(page.getByRole('main')).toContainText(
        'Još nema nijednog stripa.',
      );
    });
  });

  test('rule 28: a list that does not arrive is an error, not an empty list', async ({
    page,
  }) => {
    await withFakeApi(editorAnd(serverError), async () => {
      for (const path of PATHS) {
        await page.goto(path);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          BROKEN,
        );
        await expect(page.getByRole('main')).not.toContainText('Još nema');
      }
    });
  });

  test('rule 4: a form that cannot load is an error, not a missing page', async ({
    page,
  }) => {
    const expectBroken = async (path: string) => {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(500);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(BROKEN);
    };
    const withoutPublishers: RequestListener = (request, reply) => {
      const listener =
        request.url === '/admin/series/1' ? replyWith(series) : serverError;
      listener(request, reply);
    };
    for (const path of PATHS.slice(1)) {
      await expectBroken(`${path}/novi`);
      await withFakeApi(serverError, () => expectBroken(`${path}/1`));
      await withFakeApi(editorAnd(serverError), () =>
        expectBroken(`${path}/1`),
      );
    }
    await withFakeApi(editorAnd(withoutPublishers), async () => {
      await expectBroken('/admin/serijali/novi');
      await expectBroken('/admin/serijali/1');
    });
  });

  test('rule 5: no link to the panel when the server does not say who is an editor', async ({
    page,
  }) => {
    const unclear = { shelfName: editor.shelfName, slug: editor.slug };
    await withFakeApi(
      (request, reply) => {
        const body = request.url === '/me' ? unclear : edition;
        replyWith(body)(request, reply);
      },
      async () => {
        await page.goto('/strip/x');
        await expectSignedIn(page, editor.shelfName);
        await expect(header(page)).not.toContainText('Urednički panel');
      },
    );
  });

  test('rule 28: an empty list says so', async ({ page }) => {
    await withFakeApi(
      editorAnd((request, reply) => {
        const isPaged = request.url?.startsWith('/admin/editions');
        replyWith(isPaged ? noComics : [])(request, reply);
      }),
      async () => {
        for (const [path, name] of Object.entries(LISTS)) {
          await page.goto(path);
          await expect(page.getByRole('main')).toContainText(
            `Još nema nijednog ${name}.`,
          );
          await expect(page.getByRole('table')).toHaveCount(0);
        }
      },
    );
  });

  test('rule 28: moving through the pages keeps the search', async ({
    page,
  }) => {
    const searches = new Set<string | null>();
    const q = 'č & 50%+#';
    const main = page.getByRole('main');
    const expectPage = async (number: number, first: string) => {
      await expect(main).toContainText(`Strana ${number} od 3`);
      await expect(main.getByRole('rowheader')).toHaveCount(50);
      await expect(main.getByRole('rowheader').first()).toContainText(first);
      await expect(main.getByRole('searchbox')).toHaveValue(q);
    };
    await withFakeApi(
      editorAnd((request, reply) => {
        const { searchParams } = new URL(request.url ?? '', 'http://x');
        searches.add(searchParams.get('q'));
        const number = Number(searchParams.get('page') ?? 1);
        const items = Array.from({ length: 50 }, (_, index) =>
          comic(200 - number * 50 - index),
        );
        const body = { items, total: 150, page: number, lastPage: 3 };
        replyWith(body)(request, reply);
      }),
      async () => {
        await page.goto(`/admin?q=${encodeURIComponent(q)}`);
        await expectPage(1, 'Naslov 150');
        await main.getByRole('link', { name: 'Sledeća' }).click();
        await expectPage(2, 'Naslov 100');
        await main.getByRole('link', { name: 'Sledeća' }).click();
        await expectPage(3, 'Naslov 50');
        await expect(main.getByRole('link', { name: 'Sledeća' })).toHaveCount(
          0,
        );
        await main.getByRole('link', { name: 'Prethodna' }).click();
        await expectPage(2, 'Naslov 100');
      },
    );
    expect([...searches]).toEqual([q]);
  });

  test('rule 28: the total agrees with its noun', async ({ page }) => {
    let total = 0;
    await withFakeApi(
      editorAnd((request, reply) => {
        const body = { items: [comic(1)], total, page: 1, lastPage: 1 };
        replyWith(body)(request, reply);
      }),
      async () => {
        for (const text of [
          '1 strip',
          '2 stripa',
          '5 stripova',
          '11 stripova',
          '21 strip',
        ]) {
          total = Number.parseInt(text, 10);
          await page.goto('/admin');
          await expect(
            page.getByRole('main').getByText(text, { exact: true }),
          ).toBeVisible();
        }
      },
    );
  });

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } });

    const word = 'Najnesrazmernodugačkijiizmišljeninaslov'.repeat(3);
    const longPublisher = { id: 1, name: word };
    const longSeries = { id: 1, name: word, publisher: longPublisher };
    const longComic = {
      ...comic(1),
      title: word,
      number: 9999,
      series: longSeries,
    };
    const answers: [name: string, path: string, body: unknown][] = [
      [
        '/admin',
        '/admin',
        { items: [longComic], total: 99999, page: 500, lastPage: 2000 },
      ],
      ['/admin/serijali', '/admin/serijali', [longSeries]],
      ['/admin/izdavaci', '/admin/izdavaci', [longPublisher]],
      ['/admin/autori', '/admin/autori', [longPublisher]],
      ['a search', `/admin?q=${encodeURIComponent(word)}`, noComics],
    ];

    for (const [name, path, body] of answers) {
      test(`rule 8: a very long word does not widen ${name}`, async ({
        page,
      }) => {
        await withFakeApi(editorAnd(replyWith(body)), async () => {
          await page.goto(path);
          await expect(page.getByRole('main')).toContainText(word);
        });
        await expectNoSidewaysScroll(page);
        // The table hides what does not fit, so the width of the page is not enough.
        const cells = page.getByRole('main').locator('table, th, td');
        const cut = await cells.evaluateAll(
          (all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1).length,
        );
        expect(cut).toBe(0);
      });
    }
  });
});
