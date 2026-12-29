import { NestExpressApplication } from '@nestjs/platform-express';
import { AuthorRole } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { fillSearchText } from '../src/search/fill-search-text.js';
import { SearchPageDto } from '../src/search/search.dto.js';
import { accountForm, cookieOf, send, startApp } from './account-app.js';

const PREFIX = 'e2e-search-';

// Other tests and the seed share the database, so these words are nowhere else.
describe('Search (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.user.deleteMany({ where: { email: slug } });
    await prisma.edition.deleteMany({ where: { series: { slug } } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({
      where: { title: { contains: 'qo' }, editions: { none: {} } },
    });
    await prisma.author.deleteMany({ where: { name: { contains: 'Qxz' } } });
  }

  type NewEdition = {
    key: string;
    title: string;
    number?: number;
    year?: number;
    authors?: [string, AuthorRole][];
  };

  async function addSeries(
    publisherId: number,
    key: string,
    names: { name: string; altNames?: string[] },
    editions: NewEdition[],
  ) {
    const series = await prisma.series.create({
      data: { ...names, slug: PREFIX + key, publisherId },
    });
    for (const { key: editionKey, authors = [], ...edition } of editions) {
      const roles = [];
      for (const [name, role] of authors) {
        const { id: authorId } =
          (await prisma.author.findFirst({ where: { name } })) ??
          (await prisma.author.create({ data: { name } }));
        roles.push({ authorId, role });
      }
      await prisma.edition.create({
        data: {
          ...edition,
          slug: PREFIX + editionKey,
          seriesId: series.id,
          workId,
          authors: { create: roles },
        },
      });
    }
  }

  const addPublisher = (key: string, name: string) =>
    prisma.publisher.create({ data: { slug: PREFIX + key, name } });

  let workId: number;

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();
    const work = await prisma.work.create({ data: { title: 'Pričqo' } });
    workId = work.id;

    const vagon = await addPublisher('vagon', 'Ljubičasti Vagqon');
    const kula = await addPublisher('kula', 'Kulqa');
    const lukin: [string, AuthorRole] = ['Đorđe Lukqin Qxz', 'WRITER'];
    await addSeries(
      vagon.id,
      'bura',
      { name: 'Kapqetan Burqa', altNames: ['Captqain Storqm'] },
      [
        { key: '12', title: 'Šetqač', number: 12, authors: [lukin] },
        { key: '11', title: 'Ostrqvo', number: 11 },
        { key: '1', title: 'Prvqa plima', number: 1, authors: [lukin] },
        { key: 'late', title: 'Čuvqar', year: 2025 },
        { key: 'early', title: 'Žabqa', year: 2020 },
        { key: 'cat', title: 'Cvetqić', year: 2025 },
      ],
    );
    await addSeries(vagon.id, 'orbita', { name: 'Orbqita 9' }, [
      { key: 'o1', title: 'Kiseqonik', number: 1 },
      { key: 'o2', title: 'Lukqin dolazi', number: 2 },
    ]);
    // The same name at another publisher, and names in the order of the alphabet.
    await addSeries(kula.id, 'orbita-kula', { name: 'Orbqita 9' }, [
      { key: 'k1', title: 'Drugqa', number: 1 },
    ]);
    for (const [key, name] of [
      ['c1', 'Ćqap azbuqka'],
      ['c2', 'Cqap azbuqka'],
      ['c3', 'Čqap azbuqka'],
      ['c4', 'Džqap azbuqka'],
      ['c5', 'Dzqap azbuqka'],
    ]) {
      await addSeries(kula.id, key, { name }, [{ key, title: 'Naslov' }]);
    }
    await fillSearchText(prisma);
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  async function search(text: string, rest = '') {
    const route = `GET /search?q=${encodeURIComponent(text)}${rest}`;
    return (await send(app, route).expect(200)).body as SearchPageDto;
  }

  const found = async (text: string) => {
    const { items, total } = await search(text);
    expect(total).toBe(items.length);
    return items.map(({ slug }) => slug.replace(PREFIX, ''));
  };

  const nothing = {
    items: [],
    total: 0,
    page: 1,
    lastPage: 1,
    isGuess: false,
  };

  it('Server: returns what the list shows, and only that', async () => {
    expect(await search('setqac')).toEqual({
      items: [
        {
          slug: `${PREFIX}12`,
          title: 'Šetqač',
          number: 12,
          rating: { average: null, count: 0 },
          year: null,
          cover: null,
          series: { slug: `${PREFIX}bura`, name: 'Kapqetan Burqa' },
          publisher: { slug: `${PREFIX}vagon`, name: 'Ljubičasti Vagqon' },
          authors: [{ name: 'Đorđe Lukqin Qxz', role: 'WRITER' }],
        },
      ],
      total: 1,
      page: 1,
      lastPage: 1,
      isGuess: false,
    });
  });

  it.each([
    ['rule 1', 'ŠETQAČ', ['12']],
    ['rule 2', 'setqac', ['12']],
    ['rule 3', 'djordje lukqin', ['1', '12']],
    ['rule 3', 'dorde lukqin', ['1', '12']],
    ['rule 4', 'Љубичасти orbqита', ['o1', 'o2']],
    ['rule 5', '  Orbqita-9! ', ['k1', 'o1', 'o2']],
    ['rule 6: another name of the series', 'storqm 11', ['11']],
    ['rule 6: publisher', 'kulqa orbqita', ['k1']],
    ['rule 7', 'setq', ['12']],
    ['rule 8: any order', 'lukqin burqa', ['1', '12']],
    ['rule 9', 'kapqetan burqa 1', ['1']],
    ['rule 9: zeros', 'burqa 0011', ['11']],
    ['rule 9: a whole word of a name', '9 vagqon', ['o1', 'o2']],
    ['rule 13: titles and series first', 'lukqin', ['o2', '1', '12']],
    [
      'rule 13: by number, then year, then title',
      'burqa',
      ['1', '11', '12', 'early', 'cat', 'late'],
    ],
    [
      'rule 13: in the order of the alphabet',
      'azbuqka',
      ['c2', 'c3', 'c1', 'c5', 'c4'],
    ],
  ])('%s: "%s"', async (_rule, text, slugs) => {
    expect(await found(text)).toEqual(slugs);
  });

  it.each([
    ['rule 2: a letter that is not folded', 'setqac漫'],
    ['rule 7: only the start of a word', 'qetan'],
    ['rule 8: every word is needed', 'setqac nemqaga'],
    ['rule 9: not in the middle of a number', 'setqac 2'],
    ['rule 9: a number too big for the database', `setqac ${'9'.repeat(30)}`],
    ['rule 10: two mistakes', 'orbqtai'],
    ['rule 10: a mistake in a short word', 'vqg'],
    ['rule 10: a mistake in a word with a digit', 'setqa1'],
    ['rule 10: a mistake in the start of a word', 'kapwet'],
  ])('%s: "%s" finds nothing', async (_rule, text) => {
    expect(await search(text)).toEqual(nothing);
  });

  it.each([
    ['swapped letters', 'orbqtia', ['k1', 'o1', 'o2']],
    ['a missing letter', 'kiseqonk', ['o1']],
    ['one mistake in every word', 'burka setqak', ['12']],
    ['the start of another word', 'kapq lukqn', ['1', '12']],
    ['a number', 'kapqetam 11', ['11']],
  ])('rules 10 and 13: guesses with %s: "%s"', async (_what, text, slugs) => {
    const { items, isGuess } = await search(text);
    expect(isGuess).toBe(true);
    expect(items.map(({ slug }) => slug.replace(PREFIX, ''))).toEqual(slugs);
  });

  it('rule 14: 50 on a page, and a wrong page opens the first', async () => {
    const numbers = Array.from({ length: 51 }, (_, index) => index + 1);
    const { id } = await prisma.publisher.findUniqueOrThrow({
      where: { slug: `${PREFIX}kula` },
    });
    await addSeries(
      id,
      'many',
      { name: 'Mnogqo' },
      numbers.map((number) => ({ key: `m${number}`, title: 'Broj', number })),
    );
    await fillSearchText(prisma);
    const numbersOn = async (page: string) => {
      const { items, ...rest } = await search('mnogqo', `&page=${page}`);
      return { ...rest, numbers: items.map(({ number }) => number) };
    };
    const pages = { total: 51, lastPage: 2, isGuess: false };

    expect(await numbersOn('2')).toEqual({ ...pages, page: 2, numbers: [51] });
    for (const page of ['', '0', 'abc', '3']) {
      expect(await numbersOn(page)).toEqual({
        ...pages,
        page: 1,
        numbers: numbers.slice(0, 50),
      });
    }
  });

  // The numbers of these rules are from docs/specs/pocetna.md.
  describe('order (home page rules 21 to 23)', () => {
    const order = async (text: string, rest: string) =>
      (await search(text, rest)).items.map(({ slug }) =>
        slug.replace(PREFIX, ''),
      );

    /** Gives an edition a story of its own, with these ratings. */
    async function rate(key: string, values: number[]) {
      const work = await prisma.work.create({
        data: { title: `Ocenqo ${key}` },
      });
      await prisma.edition.updateMany({
        where: { slug: { in: key.split(' ').map((one) => PREFIX + one) } },
        data: { workId: work.id },
      });
      for (const [index, value] of values.entries()) {
        const name = `${PREFIX}reader-${index}`;
        const user = await prisma.user.upsert({
          where: { slug: name },
          update: {},
          create: {
            slug: name,
            email: name,
            shelfName: name,
            passwordHash: '',
          },
        });
        await prisma.rating.create({
          data: { userId: user.id, workId: work.id, value },
        });
      }
    }

    it('rule 22: the newest year first, and in a year the largest number', async () => {
      const { id } = await prisma.publisher.findUniqueOrThrow({
        where: { slug: `${PREFIX}kula` },
      });
      await addSeries(id, 'years-b', { name: 'Godqina b' }, [
        { key: 'b9', title: 'Naslov', number: 9, year: 2024 },
        { key: 'b1', title: 'Naslov', number: 1, year: 2025 },
      ]);
      await addSeries(id, 'years-a', { name: 'Godqina a' }, [
        { key: 'a-none', title: 'Naslov', number: 20 },
        { key: 'a2', title: 'Naslov', number: 2, year: 2024 },
        { key: 'a-special', title: 'Naslov', year: 2024 },
        { key: 'a10', title: 'Naslov', number: 10, year: 2024 },
      ]);
      await fillSearchText(prisma);

      expect(await order('godqina', '&sort=year')).toEqual([
        'b1',
        'a10',
        'a2',
        'a-special',
        'b9',
        'a-none',
      ]);
    });

    it('rule 22: stories with 3 ratings by the average, then the usual order', async () => {
      await rate('late', [5, 5]);
      await rate('12 early', [4, 4, 5]);
      await rate('cat', [5, 5, 4]);
      const best = ['cat', '12', 'early', '1', '11', 'late'];

      expect(await order('burqa', '&sort=rating')).toEqual(best);
      // The groups of the usual order come after the ratings.
      expect(await order('lukqin', '&sort=rating')).toEqual(['12', 'o2', '1']);
    });

    it('rules 21 and 23: the order changes nothing else, and an unknown one is the usual', async () => {
      const usual = await search('burqa');
      for (const rest of ['&sort=', '&sort=RATING', '&sort=year&sort=year']) {
        expect(await search('burqa', rest)).toEqual(usual);
      }
      for (const sort of ['rating', 'year']) {
        const sorted = await search('burqa', `&sort=${sort}`);
        expect(sorted.total).toBe(usual.total);
        expect(new Set(sorted.items)).toEqual(new Set(usual.items));
      }
      expect(await order('', '&sort=rating')).toHaveLength(50);
      expect(await order('orbqtia', '&sort=year')).toEqual(['k1', 'o2', 'o1']);
    });
  });

  it('rule 15: a search without letters and digits gives the whole catalog', async () => {
    const total = await prisma.edition.count();
    expect(total).toBeGreaterThan(0);
    for (const query of ['', '?q=', '?q=!%25_', '?q=setqac&q=burqa']) {
      const { body } = await send(app, `GET /search${query}`).expect(200);
      // Other tests may add or delete comics in the meantime.
      expect((body as SearchPageDto).total).toBeGreaterThan(15);
      expect((body as SearchPageDto).isGuess).toBe(false);
    }
  });

  it('rule 17: spaces are tidied first, then only 100 characters count', async () => {
    const start = `setqac${' '.repeat(200)}`;
    expect(await found(`${start}${'!'.repeat(93)} nemqaga`)).toEqual(['12']);
    expect(await found(`${start}${'!'.repeat(80)} nemqaga`)).toEqual([]);
  });

  it('Database: the forms save the search text, and a changed name is found', async () => {
    const body = accountForm(PREFIX, 'editor');
    const cookie = cookieOf(await send(app, 'POST /auth/sign-up', { body }));
    await prisma.user.update({
      where: { email: body.email },
      data: { isEditor: true },
    });
    const save = async (route: string, form: object) =>
      (await send(app, route, { body: form, cookie })).body as {
        id: number;
        slug: string;
        series: { id: number };
        work: { id: number };
      };
    const names = (change: string) => ({
      publisher: `E2E Search Izdqa${change}`,
      series: `E2E Search Serqi${change}`,
      author: `Autqo${change} Qxz`,
      title: `Naslqo${change}`,
    });
    const edition = (title: string, author: string, id: number) => ({
      title,
      series: { kind: 'existing', id },
      work: { kind: 'new' },
      authors: [{ name: author, role: 'WRITER' }],
    });

    const old = names('Šta');
    const publisher = await save('POST /admin/publishers', {
      name: old.publisher,
    });
    const series = await save('POST /admin/series', {
      name: old.series,
      altNames: ['Posebqno ime'],
      publisherId: publisher.id,
    });
    const saved = await save(
      'POST /admin/editions',
      edition(old.title, old.author, series.id),
    );
    const slug = saved.slug;
    const slugs = async (text: string) =>
      (await search(text)).items.map((item) => item.slug);
    const oldWords = ['izdqasta', 'serqista', 'autqosta', 'naslqosta'];
    for (const word of [...oldWords, 'posebqno']) {
      expect(await slugs(word)).toEqual([slug]);
    }

    const next = names('Novo');
    const author = await prisma.author.findFirstOrThrow({
      where: { name: old.author },
    });
    await save(`PUT /admin/authors/${author.id}`, { name: next.author });
    await save(`PUT /admin/publishers/${publisher.id}`, {
      name: next.publisher,
    });
    await save(`PUT /admin/series/${series.id}`, {
      name: next.series,
      publisherId: publisher.id,
    });
    await save(
      `PUT /admin/editions/${saved.id}`,
      edition(next.title, next.author, series.id),
    );
    for (const word of ['izdqanovo', 'serqinovo', 'autqonovo', 'naslqonovo']) {
      expect(await slugs(word)).toEqual([slug]);
    }
    for (const word of [...oldWords, 'posebqno']) {
      expect(await slugs(word)).toEqual([]);
    }
  });

  it('Database: the command fills in what is missing, and changes nothing the second time', async () => {
    await prisma.edition.update({
      where: { slug: `${PREFIX}12` },
      data: { searchText: '' },
    });
    expect(await found('setqac')).toEqual([]);

    expect(await fillSearchText(prisma)).toBeGreaterThan(0);
    expect(await found('setqac')).toEqual(['12']);
    expect(await fillSearchText(prisma)).toBe(0);
  });
});
