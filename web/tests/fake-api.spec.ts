import { createServer, type RequestListener } from 'node:http';
import { expect, test } from '@playwright/test';

// This site reads from port 3103, where nothing runs until a test starts a fake API.
test.use({ baseURL: 'http://localhost:3102' });
test.describe.configure({ mode: 'serial' });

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

const BROKEN = 'Nešto je puklo, probaj ponovo';
const BROKEN_TITLE = 'Nešto je puklo | Stripoteka';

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
      const width = await page.evaluate(
        () => document.documentElement.scrollWidth,
      );
      expect(width).toBe(390);
    });
  }
});
