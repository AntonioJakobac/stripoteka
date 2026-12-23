import { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  cookieOf,
  errors,
  send,
  startApp,
} from './account-app.js';

// Names start with it too, so every page address does as well.
const PREFIX = 'e2e-admin-catalog-';
const NO_RECORD = 2147483647;

type Kind = 'publishers' | 'series' | 'authors';
type Saved = { id: number; slug: string; name: string };

const KINDS: Kind[] = ['publishers', 'series', 'authors'];
const WITH_PAGE = ['publishers', 'series'] as const;

const nameTaken = errors({ field: 'name', code: 'NAME_TAKEN' });
const publisherGone = errors({ field: 'publisherId', code: 'NOT_FOUND' });

describe('Admin catalog (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let cookie: string;
  let home: Saved;
  let other: Saved;

  async function removeTestRows() {
    const name = { startsWith: PREFIX };
    await prisma.edition.deleteMany({ where: { title: name } });
    await prisma.work.deleteMany({ where: { title: name } });
    await prisma.series.deleteMany({ where: { name } });
    await prisma.publisher.deleteMany({ where: { name } });
    await prisma.author.deleteMany({ where: { name } });
    await prisma.user.deleteMany({ where: { email: name } });
  }

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();

    const body = accountForm(PREFIX, 'editor');
    cookie = cookieOf(
      await send(app, 'POST /auth/sign-up', { body }).expect(201),
    );
    await prisma.user.update({
      where: { email: body.email },
      data: { isEditor: true },
    });
    home = await add('publishers', 'home');
    other = await add('publishers', 'other');
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const admin = (route: string, body?: object) =>
    send(app, route.replace(' ', ' /admin/'), { body, cookie });

  /** A correct form. A series belongs to "home" unless the change says otherwise. */
  const form = (kind: Kind, key: string, change: object = {}) => ({
    name: PREFIX + key,
    ...(kind === 'series' && { publisherId: home.id }),
    ...change,
  });

  const add = async (kind: Kind, key: string, change?: object) => {
    const body = form(kind, key, change);
    return (await admin(`POST ${kind}`, body).expect(201)).body as Saved;
  };

  const namesFrom = async (route: string) => {
    const { body } = await admin(route).expect(200);
    return (body as Saved[])
      .map(({ name }) => name)
      .filter((name) => name.startsWith(PREFIX))
      .map((name) => name.slice(PREFIX.length));
  };

  const addEdition = (seriesId: number, key: string, authorId?: number) =>
    prisma.edition.create({
      data: {
        slug: PREFIX + key,
        title: PREFIX + key,
        series: { connect: { id: seriesId } },
        work: { create: { title: PREFIX + key } },
        ...(authorId && { authors: { create: { authorId, role: 'WRITER' } } }),
      },
    });

  describe('adding and changing', () => {
    const filled = {
      publishers: { website: 'https://primer.rs', description: 'Opis.' },
      series: { altNames: ['Storm'], description: 'Opis.', finished: true },
      authors: {},
    };
    const empty = {
      publishers: { website: null, description: null },
      series: { altNames: [], description: null, finished: false },
      authors: {},
    };

    it.each(KINDS)(
      'rules 6, 21 and 25: %s: saves the whole form, and a missing field clears the old one',
      async (kind) => {
        const answer = (key: string, fields: object) => ({
          id: expect.any(Number),
          name: PREFIX + key,
          ...(kind !== 'authors' && { slug: `${PREFIX}whole` }),
          ...(kind === 'series' && {
            publisher: { id: home.id, name: home.name },
          }),
          ...fields,
        });

        const created = await add(kind, 'whole', filled[kind]);
        expect(created).toEqual(answer('whole', filled[kind]));
        const one = `${kind}/${created.id}`;
        expect((await admin(`GET ${one}`).expect(200)).body).toEqual(created);

        const changed = await admin(`PUT ${one}`, form(kind, 'renamed'));
        expect(changed.status).toBe(200);
        expect(changed.body).toEqual(answer('renamed', empty[kind]));
        expect((await admin(`GET ${one}`)).body).toEqual(changed.body);
      },
    );

    it.each(KINDS)(
      'rules 6 and 7: %s: tidies spaces and accepts foreign Latin letters',
      async (kind) => {
        const { name } = await add(kind, '', { name: `  ${PREFIX}é \n  ø ` });
        expect(name).toBe(`${PREFIX}é ø`);
      },
    );

    it.each(WITH_PAGE)(
      'rule 6: %s: the public page gets the description with its new lines',
      async (kind) => {
        const { slug } = await add(kind, 'lines', {
          description: ' Prvi   red.\n\nDrugi red. ',
        });

        const { body } = await send(app, `GET /${kind}/${slug}`).expect(200);

        expect(body).toMatchObject({ description: 'Prvi red.\n\nDrugi red.' });
      },
    );
  });

  describe('wrong forms', () => {
    const cases: [string, Kind, object, { field: string; code: string }[]][] = [
      [
        'rule 7',
        'authors',
        { name: 'Бура' },
        [{ field: 'name', code: 'LATIN_ONLY' }],
      ],
      [
        'rules 22 and 24',
        'publishers',
        { name: '?!', website: 'http://' },
        [
          { field: 'name', code: 'NO_LETTERS' },
          { field: 'website', code: 'WEBSITE_INVALID' },
        ],
      ],
      [
        'rule 22',
        'publishers',
        { website: 'javascript:alert(1)' },
        [{ field: 'website', code: 'WEBSITE_INVALID' }],
      ],
      [
        'Fields',
        'series',
        {
          name: ' ',
          publisherId: null,
          altNames: Array(11).fill('A'),
          finished: 'da',
        },
        [
          { field: 'name', code: 'NAME_LENGTH' },
          { field: 'publisherId', code: 'PUBLISHER_REQUIRED' },
          { field: 'altNames', code: 'ALT_NAMES' },
          { field: 'finished', code: 'FINISHED_INVALID' },
        ],
      ],
      [
        'Fields',
        'series',
        { description: 'a'.repeat(2001) },
        [{ field: 'description', code: 'DESCRIPTION_LENGTH' }],
      ],
    ];

    it.each(cases)(
      '%s: %s: POST and PUT refuse %j and change nothing',
      async (_, kind, change, list) => {
        const key = `wrong ${list.map(({ code }) => code).join()}`;
        const { id } = await add(kind, key);
        const before = await admin(`GET ${kind}/${id}`);
        const body = form(kind, 'never', change);

        for (const route of [`POST ${kind}`, `PUT ${kind}/${id}`]) {
          const response = await admin(route, body).expect(400);
          expect(response.body).toEqual(errors(...list));
        }
        expect((await admin(`GET ${kind}/${id}`)).body).toEqual(before.body);
        expect(await namesFrom(`GET ${kind}`)).not.toContain('never');
      },
    );

    it('Server: a series of a publisher that does not exist gets NOT_FOUND', async () => {
      const { id } = await add('series', 'orphan');
      const body = form('series', 'orphan-2', { publisherId: NO_RECORD });

      for (const route of ['POST series', `PUT series/${id}`]) {
        const response = await admin(route, body).expect(400);
        expect(response.body).toEqual(publisherGone);
      }
    });
  });

  describe.each(KINDS)('Server: %s without such a record', (kind) => {
    it.each([NO_RECORD, 0, -1, '1.5', '2147483648', 'abc', '%00'])(
      'id %s returns 404',
      async (id) => {
        await admin(`GET ${kind}/${id}`).expect(404);
        await admin(`PUT ${kind}/${id}`, form(kind, 'nobody')).expect(404);
        await admin(`DELETE ${kind}/${id}`).expect(404);
      },
    );
  });

  describe('names', () => {
    it.each(KINDS)(
      'rule 21: %s: the same name in any letter case is refused',
      async (kind) => {
        const first = await add(kind, 'čika Đorđe');
        const second = await add(kind, 'free');
        const taken = form(kind, 'ČIKA ĐORĐE');

        for (const route of [`POST ${kind}`, `PUT ${kind}/${second.id}`]) {
          const response = await admin(route, taken).expect(409);
          expect(response.body).toEqual(nameTaken);
        }
        // The record itself may change the case of its own name.
        await admin(`PUT ${kind}/${first.id}`, taken).expect(200);
      },
    );

    it('rule 21: a series name is taken only within one publisher, also when it moves', async () => {
      await add('series', 'shared');
      const moving = await add('series', 'shared', { publisherId: other.id });
      const one = `PUT series/${moving.id}`;

      const refused = await admin(one, form('series', 'shared')).expect(409);
      expect(refused.body).toEqual(nameTaken);

      const moved = await admin(one, form('series', 'moved')).expect(200);
      expect(moved.body).toMatchObject({
        slug: moving.slug,
        publisher: { id: home.id },
      });
    });
  });

  describe.each(WITH_PAGE)('page addresses: %s', (kind) => {
    it('rule 23: is made from the name, and the page opens', async () => {
      const { id, slug } = await add(kind, ' Čađ & Łé – ßæœ! ');
      expect(slug).toBe(`${PREFIX}cadj-le-ssaeoe`);

      const { body } = await send(app, `GET /${kind}/${slug}`).expect(200);
      expect(body).toMatchObject({ id, slug });
    });

    it('rule 24: a taken address gets -2, then -3', async () => {
      const slugs = [];
      for (const key of ['same one', 'same-one', 'same, one!']) {
        slugs.push((await add(kind, key)).slug);
      }
      expect(slugs).toEqual(
        ['', '-2', '-3'].map((end) => `${PREFIX}same-one${end}`),
      );
    });

    it('rule 25: stays after a new name, and a new entry corrects it', async () => {
      const { id, slug } = await add(kind, 'tpyo');
      await admin(`PUT ${kind}/${id}`, form(kind, 'typo')).expect(200);

      const { body } = await send(app, `GET /${kind}/${slug}`).expect(200);
      expect(body).toMatchObject({ id, slug, name: `${PREFIX}typo` });

      await admin(`DELETE ${kind}/${id}`).expect(204);
      await send(app, `GET /${kind}/${slug}`).expect(404);
      expect((await add(kind, 'typo')).slug).toBe(`${PREFIX}typo`);
    });
  });

  describe('deleting', () => {
    it.each(KINDS)(
      'rule 26: %s: deletes one that nothing uses',
      async (kind) => {
        const one = `${kind}/${(await add(kind, 'unused')).id}`;

        const { body } = await admin(`DELETE ${one}`).expect(204);

        expect(body).toEqual({});
        await admin(`GET ${one}`).expect(404);
        await admin(`DELETE ${one}`).expect(404);
      },
    );

    it('rule 26: refuses a publisher with series, and a series and an author with editions', async () => {
      const publisher = await add('publishers', 'used');
      const series = await add('series', 'used', { publisherId: publisher.id });
      const author = await add('authors', 'used');
      await addEdition(series.id, 'used', author.id);

      for (const [one, code] of [
        [`publishers/${publisher.id}`, 'HAS_SERIES'],
        [`series/${series.id}`, 'HAS_EDITIONS'],
        [`authors/${author.id}`, 'HAS_EDITIONS'],
      ]) {
        const { body } = await admin(`DELETE ${one}`).expect(409);
        expect(body).toEqual(errors({ code }));
        await admin(`GET ${one}`).expect(200);
      }
    });
  });

  describe('lists', () => {
    it.each(KINDS)('rule 28: %s: are in Serbian order', async (kind) => {
      const inOrder = ['Cvet', 'čudo', 'Ćup', 'Duga', 'džep', 'Đak', 'Žaba'];
      for (const key of inOrder.toReversed()) {
        await add(kind, `order ${key}`);
      }

      const names = await namesFrom(`GET ${kind}`);

      expect(names.filter((name) => name.startsWith('order '))).toEqual(
        inOrder.map((key) => `order ${key}`),
      );
    });

    it('Server: publishers have id and name, and series their publisher too', async () => {
      const { id, name } = await add('series', 'listed');

      const publishers = await admin('GET publishers').expect(200);
      const series = await admin('GET series').expect(200);

      const publisher = { id: home.id, name: home.name };
      expect(publishers.body).toContainEqual(publisher);
      expect(series.body).toContainEqual({ id, name, publisher });
    });

    it('search, rule 23: authors are found in any letter case, without marks and in Cyrillic', async () => {
      await add('authors', 'Žika Perić');
      const search = (text: string) =>
        namesFrom(`GET authors?q=${encodeURIComponent(PREFIX + text)}`);

      expect(await search('ŽIKA PERIĆ')).toEqual(['Žika Perić']);
      expect(await search('zika')).toEqual(['Žika Perić']);
      expect(await search('Жика Пер')).toEqual(['Žika Perić']);
      expect(await search('zikq')).toEqual([]);
      expect((await admin('GET authors?q=%25')).body).toEqual([]);
    });

    it('Server: a search gives 20 authors at most, and no search gives all', async () => {
      const keys = Array.from(
        { length: 21 },
        (_, index) => `many ${index + 10}`,
      );
      await prisma.author.createMany({
        data: keys.map((key) => ({ name: PREFIX + key })),
      });

      expect(await namesFrom(`GET authors?q=${PREFIX}many`)).toEqual(
        keys.slice(0, 20),
      );
      for (const route of ['GET authors', 'GET authors?q=']) {
        expect(await namesFrom(route)).toEqual(expect.arrayContaining(keys));
      }
    });
  });

  describe('two requests at the same time', () => {
    const ROUNDS = [1, 2, 3, 4, 5];

    it.each(KINDS)(
      'rule 31: %s: of the same names only one is saved',
      async (kind) => {
        for (const round of ROUNDS) {
          const keys = [`race ${round}`, `RACE ${round}`];
          const responses = await Promise.all(
            keys.map((key) => admin(`POST ${kind}`, form(kind, key))),
          );

          const saved = responses.filter(({ status }) => status === 201);
          const refused = responses.filter(({ status }) => status === 409);
          expect(saved).toHaveLength(1);
          expect(refused.map(({ body }) => body as object)).toEqual([
            nameTaken,
          ]);
        }
      },
    );

    it.each(WITH_PAGE)(
      'rule 31: %s: names with the same address are both saved',
      async (kind) => {
        for (const round of ROUNDS) {
          const saved = await Promise.all(
            [`twin ${round}`, `twin-${round}`].map((key) => add(kind, key)),
          );

          expect(saved.map(({ slug }) => slug).sort()).toEqual([
            `${PREFIX}twin-${round}`,
            `${PREFIX}twin-${round}-2`,
          ]);
        }
      },
    );

    it('rule 31: a publisher is deleted or gets its new series, never both', async () => {
      for (const round of ROUNDS) {
        const { id } = await add('publishers', `going ${round}`);
        const body = form('series', `going ${round}`, { publisherId: id });

        const [deleted, created] = await Promise.all([
          admin(`DELETE publishers/${id}`),
          admin('POST series', body),
        ]);

        if (deleted.status === 204) {
          expect(created.status).toBe(400);
          expect(created.body).toEqual(publisherGone);
        } else {
          expect(deleted.status).toBe(409);
          expect(deleted.body).toEqual(errors({ code: 'HAS_SERIES' }));
          expect(created.status).toBe(201);
        }
      }
    });
  });
});
