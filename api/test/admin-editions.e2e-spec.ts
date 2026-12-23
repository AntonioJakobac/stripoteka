import { NestExpressApplication } from '@nestjs/platform-express';
import { searchTextOf } from '../src/common/search-text.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  cookieOf,
  errors,
  send,
  startApp,
} from './account-app.js';

// Names and titles start with it too, so every page address does as well.
const PREFIX = 'e2e-admin-editions-';
const NO_RECORD = 2147483647;
const ROUNDS = [1, 2, 3, 4, 5];

type Named = { id: number; name: string };
type Series = Named & { publisher: Named };
type Edition = {
  id: number;
  slug: string;
  title: string;
  series: Series;
  authors: { name: string; role: string }[];
  work: { id: number; title: string; editionCount: number };
};
type Page = { items: Edition[]; total: number };
type Work = { id: number; title: string };

const existing = ({ id }: { id: number }) => ({ kind: 'existing', id });
const newNamed = (key: string, fields: object = {}) => ({
  kind: 'new',
  name: PREFIX + key,
  ...fields,
});
const newWork = (key: string) => ({ kind: 'new', title: PREFIX + key });
const currentWork = (
  { work }: { work: { id: number } },
  key: string,
  fields: object = {},
) => ({
  kind: 'current',
  id: work.id,
  title: PREFIX + key,
  ...fields,
});
const author = (key: string, role = 'WRITER') => ({ name: PREFIX + key, role });

const exists = (slug: string) => ({
  errors: [{ code: 'EDITION_EXISTS', slug }],
});
const gone = (field: string) => errors({ field, code: 'NOT_FOUND' });

describe('Admin editions (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let cookie: string;
  let userId: number;
  let home: Series;

  async function removeTestRows() {
    const name = { startsWith: PREFIX };
    // Ratings and shelves go with their user.
    await prisma.user.deleteMany({ where: { email: name } });
    await prisma.edition.deleteMany({ where: { title: name } });
    await prisma.work.deleteMany({ where: { title: name } });
    await prisma.series.deleteMany({ where: { name } });
    await prisma.publisher.deleteMany({ where: { name } });
    await prisma.author.deleteMany({ where: { name } });
  }

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();

    const body = accountForm(PREFIX, 'editor');
    cookie = cookieOf(
      await send(app, 'POST /auth/sign-up', { body }).expect(201),
    );
    const user = await prisma.user.update({
      where: { email: body.email },
      data: { isEditor: true },
    });
    userId = user.id;
    home = await addSeries('home');
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const admin = (route: string, body?: object) =>
    send(app, route.replace(' ', ' /admin/'), { body, cookie });

  /** A correct form with a new story, unless the change says otherwise. */
  const form = (key: string, change: object = {}) => ({
    title: PREFIX + key,
    series: existing(home),
    work: { kind: 'new' },
    ...change,
  });

  const add = async (key: string, change?: object) =>
    (await admin('POST editions', form(key, change)).expect(201))
      .body as Edition;

  const get = async ({ id }: { id: number }) =>
    (await admin(`GET editions/${id}`).expect(200)).body as Edition;

  const put = ({ id }: { id: number }, key: string, change?: object) =>
    admin(`PUT editions/${id}`, form(key, change));

  const remove = ({ id }: { id: number }) => admin(`DELETE editions/${id}`);

  function addSeries(key: string) {
    const name = PREFIX + key;
    return prisma.series.create({
      data: {
        name,
        slug: name,
        searchText: searchTextOf(name, `${key} storm`),
        publisher: { create: { name, slug: name } },
      },
      select: {
        id: true,
        name: true,
        publisher: { select: { id: true, name: true } },
      },
    });
  }

  const hasWork = async ({ work }: Edition) =>
    (await prisma.work.count({ where: { id: work.id } })) === 1;

  const rate = ({ work }: Edition) =>
    prisma.rating.create({ data: { value: 4, userId, workId: work.id } });

  const shelve = ({ id }: Edition) =>
    prisma.shelfItem.create({
      data: { shelf: 'OWNED', userId, editionId: id },
    });

  /** A refused form with these names must not leave any of them behind. */
  const ghost = {
    title: `${PREFIX}ghost`,
    authors: [author('ghost')],
    work: newWork('ghost'),
  };

  async function expectNoGhosts() {
    const name = { startsWith: `${PREFIX}ghost` };
    const counts = {
      publishers: await prisma.publisher.count({ where: { name } }),
      series: await prisma.series.count({ where: { name } }),
      authors: await prisma.author.count({ where: { name } }),
      editions: await prisma.edition.count({ where: { title: name } }),
      works: await prisma.work.count({ where: { title: name } }),
    };
    expect(counts).toEqual({
      publishers: 0,
      series: 0,
      authors: 0,
      editions: 0,
      works: 0,
    });
  }

  const list = async (text: string, page = '') => {
    const q = encodeURIComponent(PREFIX + text);
    const { body } = await admin(`GET editions?q=${q}${page}`).expect(200);
    return body as Page;
  };

  const keysOf = (rows: { title: string }[]) =>
    rows.map(({ title }) => title.replace(PREFIX, ''));

  describe('adding', () => {
    it('rule 10: only a title and a series are needed', async () => {
      expect(await add('least')).toEqual({
        id: expect.any(Number),
        slug: `${PREFIX}home-${PREFIX}least`,
        title: `${PREFIX}least`,
        number: null,
        year: null,
        pageCount: null,
        series: home,
        authors: [],
        cover: null,
        work: {
          id: expect.any(Number),
          title: `${PREFIX}least`,
          year: null,
          description: null,
          editionCount: 1,
        },
      });
    });

    it('rules 11, 14 and 17: saves the whole form with a new series and publisher', async () => {
      const authors = [author('Vesna'), author('Zoran', 'COLORIST')];
      const fields = { number: 0, year: 2020, pageCount: 96 };
      const story = {
        title: `${PREFIX}Storm`,
        year: 1990,
        description: 'Prvi red.\nDrugi red.',
      };

      const edition = await add('whole', {
        ...fields,
        authors,
        series: newNamed('whole', { publisher: newNamed('whole') }),
        work: { kind: 'new', ...story },
      });

      expect(edition).toMatchObject({
        ...fields,
        series: {
          name: `${PREFIX}whole`,
          publisher: { name: `${PREFIX}whole` },
        },
        work: { ...story, editionCount: 1 },
      });
      expect(edition.authors).toHaveLength(2);
      expect(edition.authors).toEqual(expect.arrayContaining(authors));
      expect(await get(edition)).toEqual(edition);
    });

    it('rule 11: a new series can belong to an existing publisher', async () => {
      const publisher = existing(home.publisher);
      const { series } = await add('second', {
        series: newNamed('second', { publisher }),
      });
      expect(series.publisher).toEqual(home.publisher);
    });

    it('rule 12: finds an author in any letter case, also for another role', async () => {
      const name = `${PREFIX}Žika Đurić`;
      const { id } = await prisma.author.create({ data: { name } });

      const edition = await add('same author', {
        authors: [
          author('ŽIKA ĐURIĆ'),
          { name: ' ' },
          author('žika đurić', 'ARTIST'),
        ],
      });

      expect(edition.authors).toHaveLength(2);
      expect(edition.authors).toEqual(
        expect.arrayContaining([
          { name, role: 'WRITER' },
          { name, role: 'ARTIST' },
        ]),
      );
      expect(
        await prisma.editionAuthor.count({
          where: { editionId: edition.id, authorId: id },
        }),
      ).toBe(2);
    });

    it('rule 12: % and _ in a name do not find another author', async () => {
      const wild = [author('Mar%'), author('Mark_', 'ARTIST')];
      await add('marko', { authors: [author('Marko')] });

      const { authors } = await add('wild', { authors: wild });

      expect(authors).toHaveLength(2);
      expect(authors).toEqual(expect.arrayContaining(wild));
    });

    it('rule 12: names that only the database finds the same are not an error 500', async () => {
      const authors = [author('Ivo'), author('İvo')];
      const { status } = await admin(
        'POST editions',
        form('dotted', { authors }),
      );
      expect([201, 400]).toContain(status);
    });

    it('rule 13: a new story copies the title once, and an existing one is shared', async () => {
      const first = await add('copied');
      const second = await add('reprint', { work: existing(first.work) });
      expect(second.work).toEqual({ ...first.work, editionCount: 2 });

      await put(first, 'renamed', {
        work: currentWork(first, 'copied'),
      }).expect(200);

      expect(await get(first)).toMatchObject({
        title: `${PREFIX}renamed`,
        work: { title: `${PREFIX}copied` },
      });
    });
  });

  describe('refused forms', () => {
    it('Server: a wrong field has its whole path', async () => {
      const wrong = {
        series: newNamed('wrong', { publisher: { kind: 'new', name: '?!' } }),
        authors: [{ name: '' }, author('Ana'), author('ANA')],
        work: { kind: 'existing' },
      };
      const edition = await add('wrong fields');

      for (const route of ['POST editions', `PUT editions/${edition.id}`]) {
        const { body } = await admin(route, form('wrong', wrong)).expect(400);
        const found = (body as { errors: object[] }).errors;
        expect(found).toHaveLength(3);
        expect(found).toEqual(
          expect.arrayContaining([
            { field: 'series.publisher.name', code: 'NO_LETTERS' },
            { field: 'authors.2.name', code: 'AUTHOR_REPEATED' },
            { field: 'work.id', code: 'WORK_REQUIRED' },
          ]),
        );
      }
      expect(await get(edition)).toEqual(edition);
    });

    it('rule 17: the current story needs a title, and a new edition has none', async () => {
      const edition = await add('untitled');
      const work = { kind: 'current', id: edition.work.id, title: ' ' };

      const changed = await put(edition, 'untitled', { work }).expect(400);
      expect(changed.body).toEqual(
        errors({ field: 'work.title', code: 'TITLE_LENGTH' }),
      );
      const body = form('untitled 2', {
        work: currentWork({ work: { id: NO_RECORD } }, 'untitled'),
      });
      await admin('POST editions', body).expect(400);
    });

    const noRecord = { kind: 'existing', id: NO_RECORD };
    const ghostSeries = (publisher: object) => ({
      series: newNamed('ghost', { publisher }),
    });
    const cases: [string, () => object, number, object][] = [
      [
        'a story that does not exist',
        () => ({ ...ghostSeries(newNamed('ghost')), work: noRecord }),
        400,
        gone('work.id'),
      ],
      [
        'a series that does not exist',
        () => ({ series: noRecord }),
        400,
        gone('series.id'),
      ],
      [
        'a publisher that does not exist',
        () => ghostSeries(noRecord),
        400,
        gone('series.publisher.id'),
      ],
      [
        'a taken name of a series',
        () => ({
          series: newNamed('HOME', { publisher: existing(home.publisher) }),
        }),
        409,
        errors({ field: 'series.name', code: 'NAME_TAKEN' }),
      ],
      [
        'a taken name of a publisher',
        () => ghostSeries(newNamed('HOME')),
        409,
        errors({ field: 'series.publisher.name', code: 'NAME_TAKEN' }),
      ],
    ];

    it.each(cases)(
      'rules 11 and 14: %s leaves nothing behind',
      async (reason, change, status, answer) => {
        const edition = await add(reason);
        const body = { ...form('ghost'), ...ghost, ...change() };

        for (const route of ['POST editions', `PUT editions/${edition.id}`]) {
          const response = await admin(route, body).expect(status);
          expect(response.body).toEqual(answer);
        }

        await expectNoGhosts();
        expect(await get(edition)).toEqual(edition);
      },
    );

    it('rules 14 and 15: a taken number leaves nothing behind, nor corrects the current story', async () => {
      const taken = await add('taken', { number: 90 });
      const edition = await add('kept');
      const body = { ...form('ghost'), ...ghost, number: 90 };
      const corrected = { ...body, work: currentWork(edition, 'ghost') };

      for (const call of [
        admin('POST editions', body),
        admin(`PUT editions/${edition.id}`, body),
        admin(`PUT editions/${edition.id}`, corrected),
      ]) {
        const response = await call.expect(409);
        expect(response.body).toEqual(exists(taken.slug));
      }

      await expectNoGhosts();
      expect(await get(edition)).toEqual(edition);
    });

    it('rule 15: without a number, the same title in any letter case is refused', async () => {
      const { slug } = await add('čudo');
      const changing = await add('changing', { number: 91 });

      for (const route of ['POST editions', `PUT editions/${changing.id}`]) {
        const response = await admin(route, form('ČUDO')).expect(409);
        expect(response.body).toEqual(exists(slug));
      }
    });

    it('rule 15: another number, another series and the comic itself are free', async () => {
      const series = existing(await addSeries('elsewhere'));
      const numbered = await add('free', { number: 2 });
      const untold = await add('free');
      await add('free', { number: 3 });
      await add('free', { number: 2, series });
      await add('free', { series });

      await put(numbered, 'free', { number: 2 }).expect(200);
      await put(untold, 'FREE').expect(200);
    });
  });

  it.each([NO_RECORD, 0, 'abc'])('Server: id %s returns 404', async (id) => {
    const body = { ...form('ghost'), ...ghost };
    await admin(`GET editions/${id}`).expect(404);
    await admin(`PUT editions/${id}`, body).expect(404);
    await admin(`DELETE editions/${id}`).expect(404);
    await expectNoGhosts();
  });

  describe('changing', () => {
    it('rules 6 and 17: saves the whole form, and a missing field clears the old one', async () => {
      const edition = await add('before', {
        number: 10,
        year: 2020,
        pageCount: 96,
        authors: [author('Before')],
        work: { ...newWork('before'), year: 1990, description: 'Opis.' },
      });

      const work = currentWork(edition, 'story');
      const { body } = await put(edition, 'after', { work }).expect(200);

      expect(body).toEqual({
        ...edition,
        title: `${PREFIX}after`,
        number: null,
        year: null,
        pageCount: null,
        authors: [],
        work: {
          id: edition.work.id,
          title: `${PREFIX}story`,
          year: null,
          description: null,
          editionCount: 1,
        },
      });
      expect(await get(edition)).toEqual(body);
    });

    it('rule 18: a corrected story shows on all its editions', async () => {
      const first = await add('shared 1');
      const second = await add('shared 2', { work: existing(first.work) });
      const fields = { year: 1975, description: 'Nov opis.' };

      const work = currentWork(first, 'corrected', fields);
      await put(first, 'shared 1', { work }).expect(200);

      expect((await get(second)).work).toEqual({
        id: first.work.id,
        title: `${PREFIX}corrected`,
        ...fields,
        editionCount: 2,
      });
    });

    it('rule 19: a story left without editions is deleted', async () => {
      const target = await add('target');
      const moving = await add('moving');

      const toExisting = await put(moving, 'moving', {
        work: existing(target.work),
      }).expect(200);
      expect(toExisting.body).toMatchObject({
        work: { id: target.work.id, editionCount: 2 },
      });
      expect(await hasWork(moving)).toBe(false);

      const toNew = await put(target, 'target', { work: newWork('moved') });
      expect(toNew.body).toMatchObject({
        work: { title: `${PREFIX}moved`, editionCount: 1 },
      });
      // The other edition is still there.
      expect(await hasWork(target)).toBe(true);
      await put(moving, 'moving').expect(200);
      expect(await hasWork(target)).toBe(false);
    });

    it('rules 14 and 19: the last edition cannot leave a rated story, and nothing changes', async () => {
      const edition = await add('rated');
      const target = await add('rated target');
      await rate(edition);
      const series = newNamed('ghost', { publisher: newNamed('ghost') });

      for (const work of [newWork('ghost'), existing(target.work)]) {
        const change = { ...ghost, series, work };
        const { body } = await put(edition, 'ghost', change).expect(409);
        expect(body).toEqual(errors({ code: 'WORK_RATED' }));
      }

      await expectNoGhosts();
      expect(await get(edition)).toEqual(edition);
      // Choosing the story it already has is not leaving it.
      await put(edition, 'rated', { work: existing(edition.work) }).expect(200);
    });

    it('rule 19: an edition can leave a rated story that has another one', async () => {
      const staying = await add('staying');
      const leaving = await add('leaving', { work: existing(staying.work) });
      await rate(staying);

      await put(leaving, 'leaving').expect(200);

      expect((await get(staying)).work.editionCount).toBe(1);
    });

    it('rule 20: the last save wins, also from a form opened earlier', async () => {
      const mine = { number: 20, year: 2000 };
      const opened = await add('opened', mine);
      await put(opened, 'theirs', {
        number: 21,
        authors: [author('Theirs')],
        work: currentWork(opened, 'theirs'),
      }).expect(200);

      const { body } = await put(opened, 'opened', {
        ...mine,
        work: currentWork(opened, 'opened'),
      }).expect(200);

      expect(body).toEqual(opened);
    });
  });

  it('rule 20: an old form cannot overwrite the story the edition was moved to', async () => {
    const opened = await add('moved');
    const other = await add('other story');
    await put(opened, 'moved', { work: existing(other.work) }).expect(200);

    const work = currentWork(opened, 'old story');
    const { body } = await put(opened, 'old title', { work }).expect(409);

    expect(body).toEqual(errors({ code: 'WORK_CHANGED' }));
    expect(await get(opened)).toMatchObject({
      title: `${PREFIX}moved`,
      work: { id: other.work.id, title: `${PREFIX}other story` },
    });
  });

  describe('page addresses', () => {
    it('rule 23: is the series and number, or only the series for an album', async () => {
      const album = await add('Čađavi Đeram', {
        series: newNamed('Čađavi Đeram', { publisher: newNamed('album') }),
      });
      const series = existing(album.series);
      const numbered = await add('numbered', { series, number: 12 });

      expect(album.slug).toBe(`${PREFIX}cadjavi-djeram`);
      expect(numbered.slug).toBe(`${PREFIX}cadjavi-djeram-12`);
    });

    it('rule 24: a taken address gets -2, then -3', async () => {
      const slugs = [];
      for (const key of ['same one', 'same-one', 'same, one!']) {
        slugs.push((await add(key)).slug);
      }
      expect(slugs).toEqual(
        ['', '-2', '-3'].map((end) => `${PREFIX}home-${PREFIX}same-one${end}`),
      );
    });

    it('rule 25: stays after a new title, number and series', async () => {
      const edition = await add('tpyo', { number: 30 });
      const { id, slug } = edition;
      const series = existing(await addSeries('new home'));

      await put(edition, 'typo', { number: 31, series }).expect(200);

      const { body } = await send(app, `GET /editions/${slug}`).expect(200);
      expect(body).toMatchObject({ id, slug, title: `${PREFIX}typo` });
    });
  });

  describe('deleting', () => {
    it('rules 26 and 27: the story goes with its last edition', async () => {
      const first = await add('delete 1', { authors: [author('Stays')] });
      const second = await add('delete 2', { work: existing(first.work) });
      const rating = await rate(first);

      const { body } = await remove(first).expect(204);
      expect(body).toEqual({});
      await remove(first).expect(404);
      expect(await hasWork(second)).toBe(true);

      await prisma.rating.delete({ where: { id: rating.id } });
      await remove(second).expect(204);
      expect(await hasWork(second)).toBe(false);
    });

    it.each([
      ['rule 26', 'ON_SHELF', shelve],
      ['rule 27', 'WORK_RATED', rate],
    ])('%s: %s refuses and changes nothing', async (_, code, use) => {
      const edition = await add(`used ${code}`, { authors: [author('Used')] });
      await use(edition);

      const { body } = await remove(edition).expect(409);

      expect(body).toEqual(errors({ code }));
      expect(await get(edition)).toEqual(edition);
    });
  });

  describe('lists', () => {
    it('rule 28: 50 on a page, newest first, and a wrong page opens the first', async () => {
      const { work } = await add('story of them');
      const numbers = Array.from({ length: 51 }, (_, index) => 101 + index);
      await prisma.edition.createMany({
        data: numbers.map((number) => ({
          slug: `${PREFIX}many-${number}`,
          title: `${PREFIX}many ${number}`,
          searchText: searchTextOf(`${PREFIX}many ${number}`),
          number,
          seriesId: home.id,
          workId: work.id,
        })),
      });
      const newest = numbers.map((number) => `many ${number}`).toReversed();

      expect(await list('many', '&page=2')).toEqual({
        items: [
          {
            id: expect.any(Number),
            slug: `${PREFIX}many-101`,
            title: `${PREFIX}many 101`,
            number: 101,
            year: null,
            series: home,
          },
        ],
        total: 51,
        page: 2,
        lastPage: 2,
      });
      for (const page of ['', '0', '-1', 'abc', '1.5', '3', '9'.repeat(30)]) {
        const first = await list('many', `&page=${page}`);
        expect(first).toMatchObject({ total: 51, page: 1, lastPage: 2 });
        expect(keysOf(first.items)).toEqual(newest.slice(0, 50));
      }

      const all = (await admin('GET editions').expect(200)).body as Page;
      expect(all.items).toHaveLength(50);
      expect(all.total).toBeGreaterThan(51);
    });

    it('search, rule 23: finds by title and series in any letter case, without marks and in Cyrillic', async () => {
      const series = existing(await addSeries('Šuma'));
      await add('ćup 100%', { series });
      await add('ćup 1000', { series });
      const search = async (text: string) => keysOf((await list(text)).items);

      expect(await search('ĆUP 1')).toEqual(['ćup 1000', 'ćup 100%']);
      expect(await search('šUMA')).toEqual(['ćup 1000', 'ćup 100%']);
      expect(await search('cup 1000')).toEqual(['ćup 1000']);
      expect(await search('Шума')).toEqual(['ćup 1000', 'ćup 100%']);
      const byOtherName = await admin('GET editions?q=uma%20storm').expect(200);
      expect(keysOf((byOtherName.body as Page).items)).toEqual([
        'ćup 1000',
        'ćup 100%',
      ]);
      const nothing = { items: [], total: 0, page: 1, lastPage: 1 };
      for (const text of ['cuq', 'up 1000']) {
        expect(await list(text)).toEqual(nothing);
      }
      for (const query of ['%25', '_', '%5C']) {
        const { body } = await admin(`GET editions?q=${query}`).expect(200);
        expect(body).toEqual(nothing);
      }
    });

    const works = async (query: string) =>
      (await admin(`GET works${query}`).expect(200)).body as Work[];

    it('rule 13, and search, rule 23: a story is found by its title, an edition or a series', async () => {
      const series = existing(await addSeries('Žbun'));
      const { work } = await add('Đak', {
        series,
        number: 5,
        work: newWork('Džep'),
      });
      const search = (text: string) =>
        works(`?q=${encodeURIComponent(PREFIX + text)}`);

      const edition = {
        title: `${PREFIX}Đak`,
        number: 5,
        seriesName: `${PREFIX}Žbun`,
      };
      for (const text of ['DŽEP', 'đAK', 'žBUN', 'dzep', 'djak', 'збун']) {
        expect(await search(text)).toEqual([
          {
            id: work.id,
            title: `${PREFIX}Džep`,
            year: null,
            editions: [edition],
          },
        ]);
      }
      expect(await search('dzeq')).toEqual([]);
      expect(await works('?q=%25')).toEqual([]);
    });

    it('Server: at most 20 stories are suggested, the last added ones without a search', async () => {
      for (let index = 1; index <= 21; index++) {
        await add(`suggested ${index}`);
      }

      for (const query of ['', `?q=${PREFIX}suggested`]) {
        const found = await works(query);
        expect(found).toHaveLength(20);
        expect(keysOf(found)).toContain('suggested 21');
      }
    });
  });

  it.each(['İstanbul', 'i\u0307stanbul', 'ČUDNI grad'])(
    'search rule 23: finds "%s" when it is copied exactly',
    async (title) => {
      const { id } = await add(title);
      const q = encodeURIComponent(PREFIX + title);

      const { body: page } = await admin(`GET editions?q=${q}`).expect(200);
      const { body: works } = await admin(`GET works?q=${q}`).expect(200);

      expect((page as Page).items.map((item) => item.id)).toContain(id);
      expect(works).not.toEqual([]);
    },
  );

  describe('two requests at the same time', () => {
    it('rule 31: of the same comics only one is saved', async () => {
      for (const round of ROUNDS) {
        for (const number of [200 + round, null]) {
          const titles = [`race ${round}`, `RACE ${round}`];
          const responses = await Promise.all(
            titles.map((key) => admin('POST editions', form(key, { number }))),
          );

          const [saved, refused] = responses.toSorted(
            (a, b) => a.status - b.status,
          );
          expect([saved.status, refused.status]).toEqual([201, 409]);
          const { slug } = saved.body as Edition;
          expect(refused.body).toEqual(exists(slug));
        }
      }
    });

    it('rule 31: comics with the same new author and address are both saved', async () => {
      for (const round of ROUNDS) {
        const twin = author(`Twin ${round}`);
        const saved = await Promise.all(
          [`twin ${round}`, `twin-${round}`].map((key) =>
            add(key, { authors: [twin] }),
          ),
        );

        const slug = `${PREFIX}home-${PREFIX}twin-${round}`;
        expect(saved.map((edition) => edition.slug).sort()).toEqual([
          slug,
          `${slug}-2`,
        ]);
        const { name } = twin;
        expect(await prisma.author.count({ where: { name } })).toBe(1);
      }
    });

    it('rule 31: a series is deleted or gets its new comic, never both', async () => {
      for (const round of ROUNDS) {
        const series = await addSeries(`going ${round}`);
        const body = form(`going ${round}`, { series: existing(series) });

        const [created, deleted] = await Promise.all([
          admin('POST editions', body),
          admin(`DELETE series/${series.id}`),
        ]);

        if (deleted.status === 204) {
          expect(created.status).toBe(400);
          expect(created.body).toEqual(gone('series.id'));
        } else {
          expect(deleted.status).toBe(409);
          expect(deleted.body).toEqual(errors({ code: 'HAS_EDITIONS' }));
          expect(created.status).toBe(201);
        }
      }
    });

    it('rule 31: a comic keeps its author also when the author is being deleted', async () => {
      for (const round of ROUNDS) {
        const going = author(`Going ${round}`);
        const { id } = await prisma.author.create({
          data: { name: going.name },
        });

        const [edition, deleted] = await Promise.all([
          add(`author going ${round}`, { authors: [going] }),
          admin(`DELETE authors/${id}`),
        ]);

        // When the author is deleted first, the comic adds a new one.
        expect([204, 409]).toContain(deleted.status);
        expect((await get(edition)).authors).toEqual([going]);
      }
    });

    it('rule 31: when both editions leave a story at once, it is deleted', async () => {
      for (const round of ROUNDS) {
        const target = await add(`both target ${round}`);
        const first = await add(`both 1 ${round}`);
        const second = await add(`both 2 ${round}`, {
          work: existing(first.work),
        });

        const work = existing(target.work);
        const moved = await Promise.all([
          put(first, `both 1 ${round}`, { work }),
          put(second, `both 2 ${round}`, { work }),
        ]);

        expect(moved.map(({ status }) => status)).toEqual([200, 200]);
        expect(await hasWork(first)).toBe(false);
        expect((await get(target)).work.editionCount).toBe(3);
      }
    });

    it('rule 31: a story whose last edition is deleted is gone or stays with the comic that chose it', async () => {
      for (const round of ROUNDS) {
        const last = await add(`chosen ${round}`);
        const body = form(`choosing ${round}`, { work: existing(last.work) });

        const [deleted, created] = await Promise.all([
          remove(last),
          admin('POST editions', body),
        ]);

        expect(deleted.status).toBe(204);
        const wasSaved = created.status === 201;
        if (!wasSaved) {
          expect(created.status).toBe(400);
          expect(created.body).toEqual(gone('work.id'));
        }
        expect(await hasWork(last)).toBe(wasSaved);
      }
    });

    it.each([
      ['a rating', 'WORK_RATED', rate],
      ['a place on a shelf', 'ON_SHELF', shelve],
    ])(
      'rule 31: the last edition is deleted or gets %s, never both',
      async (_, code, use) => {
        for (const round of ROUNDS) {
          const edition = await add(`${code} ${round}`);

          const [used, deleted] = await Promise.all([
            use(edition).then(
              () => true,
              () => false,
            ),
            remove(edition),
          ]);

          expect(deleted.status).toBe(used ? 409 : 204);
          expect(deleted.body).toEqual(used ? errors({ code }) : {});
          expect(await hasWork(edition)).toBe(used);
        }
      },
    );
  });
});
