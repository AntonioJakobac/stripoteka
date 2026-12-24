import { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { ProfileDto, SpineDto } from '../src/shelves/profile.dto.js';
import { DatedShelvesDto } from '../src/shelves/shelves.dto.js';
import { accountForm, cookieOf, send, startApp } from './account-app.js';

const PREFIX = 'e2e-shelves-';
const NONE = { owned: false, read: false, wanted: false };

describe('Shelves (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let publisherId: number;
  let workId: number;

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.user.deleteMany({ where: { email: slug } });
    await prisma.edition.deleteMany({ where: { series: { slug } } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({ where: { title: slug } });
  }

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();
    const publisher = await prisma.publisher.create({
      data: { slug: `${PREFIX}p`, name: `${PREFIX}p` },
    });
    publisherId = publisher.id;
    const work = await prisma.work.create({ data: { title: `${PREFIX}w` } });
    workId = work.id;
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  /** Numbers are issues, and texts are titles of specials without a number. */
  async function addSeries(
    key: string,
    editions: (number | string)[],
    name = key,
  ) {
    const slug = PREFIX + key;
    const series = await prisma.series.create({
      data: {
        slug,
        name,
        publisherId,
        editions: {
          create: editions.map((edition) => ({
            slug: `${slug}-${edition}`,
            title: `Naslov ${edition}`,
            number: typeof edition === 'number' ? edition : null,
            workId,
          })),
        },
      },
      select: { id: true, editions: { select: { id: true, slug: true } } },
    });
    const idOf = (edition: number | string) =>
      series.editions.find((item) => item.slug === `${slug}-${edition}`)!.id;
    return { id: series.id, slug, idOf };
  }

  async function addUser(key: string) {
    const body = accountForm(PREFIX, key);
    const cookie = cookieOf(
      await send(app, 'POST /auth/sign-up', { body }).expect(201),
    );
    const me = (route: string) => {
      const [method, path] = route.split(' ');
      return send(app, `${method} /me/shelves/${path}`, { cookie });
    };
    const change = async (route: string) => {
      const before = Date.now();
      const { asOf, ...shelves } = (await me(route).expect(200))
        .body as DatedShelvesDto;
      expect(asOf).toBeGreaterThanOrEqual(before);
      expect(asOf).toBeLessThanOrEqual(Date.now());
      return shelves;
    };
    const profile = async (shelf: string, page = '') =>
      (
        await send(
          app,
          `GET /users/${PREFIX}${key}/shelves/${shelf}?page=${page}`,
        ).expect(200)
      ).body as ProfileDto;
    /** Without the API, for tests that need many. */
    const put = async (shelf: 'OWNED' | 'READ' | 'WANTED', ids: number[]) => {
      const user = await prisma.user.findUniqueOrThrow({
        where: { email: body.email },
      });
      await prisma.shelfItem.createMany({
        data: ids.map((editionId) => ({ userId: user.id, shelf, editionId })),
      });
    };
    return { cookie, me, change, profile, put };
  }

  /** "1 (2) (3..9)": gaps are in brackets. */
  const shown = (spines: SpineDto[]) =>
    spines
      .map(({ onShelf, number, lastNumber, title }) => {
        const name = lastNumber
          ? `${number}..${lastNumber}`
          : (number ?? title);
        return onShelf ? name : `(${name})`;
      })
      .join(' ');
  const shelfOf = ({ series }: ProfileDto) =>
    Object.fromEntries(series.map(({ name, spines }) => [name, shown(spines)]));

  describe('own shelves', () => {
    it('rules 2 and 3: read stands alone, owned and wanted exclude each other', async () => {
      const { idOf } = await addSeries('rules', [1]);
      const { change } = await addUser('rules');
      const id = idOf(1);

      expect(await change(`GET editions/${id}`)).toEqual(NONE);
      expect(await change(`PUT read/${id}`)).toEqual({ ...NONE, read: true });
      expect(await change(`PUT wanted/${id}`)).toEqual({
        owned: false,
        read: true,
        wanted: true,
      });
      const owned = { owned: true, read: true, wanted: false };
      expect(await change(`PUT owned/${id}`)).toEqual(owned);
      expect(await change(`GET editions/${id}`)).toEqual(owned);
      expect(await change(`PUT wanted/${id}`)).toEqual({
        owned: false,
        read: true,
        wanted: true,
      });
      expect(await change(`DELETE wanted/${id}`)).toEqual({
        ...NONE,
        read: true,
      });
    });

    it('rule 4: repeating changes nothing', async () => {
      const { idOf } = await addSeries('repeat', [1]);
      const { change } = await addUser('repeat');
      const id = idOf(1);

      expect(await change(`DELETE owned/${id}`)).toEqual(NONE);
      await change(`PUT owned/${id}`);
      expect(await change(`PUT owned/${id}`)).toEqual({ ...NONE, owned: true });
      expect(await prisma.shelfItem.count({ where: { editionId: id } })).toBe(
        1,
      );
      expect(await change(`DELETE owned/${id}`)).toEqual(NONE);
    });

    it('rules 3 and 4: requests at the same time leave one of the two shelves', async () => {
      const { idOf } = await addSeries('race', [1]);
      const { me, change } = await addUser('race');
      const id = idOf(1);

      for (let round = 0; round < 10; round++) {
        const responses = await Promise.all(
          ['owned', 'wanted', 'owned', 'wanted'].map((shelf) =>
            me(`PUT ${shelf}/${id}`),
          ),
        );
        expect(responses.map(({ status }) => status)).toEqual([
          200, 200, 200, 200,
        ]);
        const { owned, wanted } = await change(`GET editions/${id}`);
        expect(owned).toBe(!wanted);
      }
    });

    it('rule 5: other people stay as they were', async () => {
      const { idOf, id: seriesId } = await addSeries('others', [1]);
      const first = await addUser('first');
      const second = await addUser('second');
      const id = idOf(1);

      await first.change(`PUT owned/${id}`);
      expect(await second.change(`GET editions/${id}`)).toEqual(NONE);
      expect((await second.me(`GET series/${seriesId}`)).body).toEqual({
        asOf: expect.any(Number) as number,
        editions: [],
      });
      await second.change(`DELETE owned/${id}`);
      await second.change(`PUT wanted/${id}`);
      expect(await first.change(`GET editions/${id}`)).toEqual({
        ...NONE,
        owned: true,
      });
    });

    it('Server: a series returns only the editions on some shelf', async () => {
      const { id, idOf } = await addSeries('series', [1, 2, 3]);
      const { me, change } = await addUser('series');
      await change(`PUT owned/${idOf(1)}`);
      await change(`PUT read/${idOf(1)}`);
      await change(`PUT wanted/${idOf(3)}`);

      const { body } = await me(`GET series/${id}`).expect(200);
      expect(body).toEqual({
        asOf: expect.any(Number) as number,
        editions: [
          { editionId: idOf(1), owned: true, read: true, wanted: false },
          { editionId: idOf(3), owned: false, read: false, wanted: true },
        ],
      });
    });

    it('Server: what does not exist is 404, and nothing is saved', async () => {
      const { idOf } = await addSeries('missing', [1]);
      const { me } = await addUser('missing');
      const gone = 2 ** 31 - 1;
      for (const route of [
        `PUT owned/${gone}`,
        `PUT read/${gone}`,
        `DELETE owned/${gone}`,
        `GET editions/${gone}`,
        `GET series/${gone}`,
        'PUT owned/abc',
        `PUT loved/${idOf(1)}`,
        `PUT OWNED/${idOf(1)}`,
        `PUT toString/${idOf(1)}`,
        `DELETE loved/${idOf(1)}`,
      ]) {
        expect((await me(route)).status, route).toBe(404);
      }
    });

    it('Who may do what: a visitor may not change or read own shelves', async () => {
      const { id, idOf } = await addSeries('visitor', [1]);
      for (const route of [
        `PUT /me/shelves/owned/${idOf(1)}`,
        `DELETE /me/shelves/owned/${idOf(1)}`,
        `GET /me/shelves/editions/${idOf(1)}`,
        `GET /me/shelves/series/${id}`,
      ]) {
        await send(app, route).expect(401);
      }
    });
  });

  describe('profile', () => {
    it('rules 11, 14 to 16: owned and read comics, with gaps', async () => {
      const long = await addSeries('long', [
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        'Album',
        'Poster',
      ]);
      const onlyRead = await addSeries('only-read', [1, 2]);
      const unread = await addSeries('unread', [1, 2, 3]);
      await addSeries('untouched', [1]);
      const { profile, put } = await addUser('shelf');
      await put('OWNED', [1, 2, 4, 10, 'Album'].map(long.idOf));
      await put('OWNED', [unread.idOf(2)]);
      await put('READ', [1, 'Album'].map(long.idOf));
      await put('READ', [onlyRead.idOf(2)]);

      const owned = await profile('owned');
      expect(shelfOf(owned)).toEqual({
        long: '1 2 (3) 4 (5..9) 10 Naslov Album',
        unread: '(1) 2 (3)',
      });
      expect(owned).toMatchObject({
        counts: { owned: 6, read: 3, wanted: 0 },
        unread: 4,
        editions: [],
      });
      expect(owned.series[0]).toMatchObject({
        id: long.id,
        slug: long.slug,
        owned: 4,
        total: 10,
      });
      expect(owned.series[0].spines[0]).toEqual({
        onShelf: true,
        number: 1,
        lastNumber: null,
        count: 1,
        slug: `${long.slug}-1`,
        title: 'Naslov 1',
      });

      const read = await profile('read');
      expect(shelfOf(read)).toEqual({
        long: '1 (2) (4) (10) Naslov Album',
        'only-read': '2',
        unread: '(2)',
      });
    });

    it('rules 18 and 19: wanted comics in order, with a cover only when it is allowed', async () => {
      const second = await addSeries('wanted-2', [2, 1, 'Album'], 'Čvor');
      const first = await addSeries('wanted-1', [1], 'Cvor');
      const { profile, put } = await addUser('wanted');
      await put('WANTED', [2, 1, 'Album'].map(second.idOf));
      await put('WANTED', [first.idOf(1)]);
      const cover = {
        coverSource: 'Izvor',
        coverWidth: 500,
        coverHeight: 700,
      };
      await prisma.edition.update({
        where: { id: second.idOf(1) },
        data: { ...cover, coverName: `${PREFIX}yes`, coverAllowed: true },
      });
      await prisma.edition.update({
        where: { id: second.idOf(2) },
        data: { ...cover, coverName: `${PREFIX}no`, coverAllowed: false },
      });

      const page = await profile('wanted');
      expect(page.series).toEqual([]);
      expect(
        page.editions.map(({ seriesName, title }) => `${seriesName} ${title}`),
      ).toEqual([
        'Cvor Naslov 1',
        'Čvor Naslov 1',
        'Čvor Naslov 2',
        'Čvor Naslov Album',
      ]);
      expect(page.editions[1]).toMatchObject({
        slug: `${second.slug}-1`,
        number: 1,
        cover: { source: 'Izvor', width: 500 },
      });
      expect(page.editions[2]).toEqual({
        slug: `${second.slug}-2`,
        title: 'Naslov 2',
        number: 2,
        seriesName: 'Čvor',
        cover: null,
      });
      expect(JSON.stringify(page)).not.toContain(`${PREFIX}no`);
    });

    it('rules 19 and 20: twenty series and fifty wanted comics on a page', async () => {
      const { profile, put } = await addUser('pages');
      for (let index = 1; index <= 21; index++) {
        const name = `Niz ${String(index).padStart(2, '0')}`;
        const { idOf } = await addSeries(`page-${index}`, [1], name);
        await put('OWNED', [idOf(1)]);
      }
      const numbers = Array.from({ length: 51 }, (_, index) => index + 1);
      const { idOf } = await addSeries('page-wanted', numbers);
      await put('WANTED', numbers.map(idOf));

      const first = await profile('owned');
      expect(first).toMatchObject({ page: 1, lastPage: 2 });
      expect(first.series).toHaveLength(20);
      expect(first.series[0].name).toBe('Niz 01');
      const second = await profile('owned', '2');
      expect(second.series.map(({ name }) => name)).toEqual(['Niz 21']);
      expect((await profile('owned', '3')).page).toBe(1);

      expect((await profile('wanted')).editions).toHaveLength(50);
      const last = await profile('wanted', '2');
      expect(last.editions.map(({ number }) => number)).toEqual([51]);
      expect(last).toMatchObject({ page: 2, lastPage: 2 });
    });

    it('rule 21: the three series with the least missing', async () => {
      const { profile, put } = await addUser('closest');
      const own = async (
        name: string,
        editions: (number | string)[],
        owned: (number | string)[],
      ) => {
        const { idOf } = await addSeries(`closest-${name}`, editions, name);
        await put('OWNED', owned.map(idOf));
      };
      await own('Ceo', [1, 2], [1, 2]);
      await own('Samo album', [1, 'Album'], ['Album']);
      await own('Trećina', [1, 2, 3], [1]);
      await own('Pola od četiri', [1, 2, 3, 4], [1, 2]);
      await own('Žuta polovina', [1, 2], [1]);
      await own('Bela polovina', [1, 2, 'Album'], [1, 'Album']);

      const { closest } = await profile('wanted');
      expect(
        closest.map(({ name, owned, total }) => `${name} ${owned}/${total}`),
      ).toEqual([
        'Bela polovina 1/2',
        'Žuta polovina 1/2',
        'Pola od četiri 2/4',
      ]);
    });

    it('rules 12 and 22: an empty shelf still says whose it is, and nothing private', async () => {
      await addUser('empty');
      await prisma.user.update({
        where: { email: `${PREFIX}empty@primer.rs` },
        // Already March in Belgrade.
        data: { createdAt: new Date('2026-02-28T23:30:00Z') },
      });

      for (const shelf of ['owned', 'read', 'wanted']) {
        const { body } = await send(
          app,
          `GET /users/${PREFIX}empty/shelves/${shelf}`,
        ).expect(200);
        expect(body).toEqual({
          asOf: expect.any(Number) as number,
          shelfName: `${PREFIX}empty`,
          slug: `${PREFIX}empty`,
          memberSince: '2026-03',
          counts: { owned: 0, read: 0, wanted: 0 },
          unread: 0,
          series: [],
          editions: [],
          page: 1,
          lastPage: 1,
          closest: [],
          lastRatings: [],
        });
      }
    });

    it('rule 23: a missing user or shelf is 404', async () => {
      await addUser('known');
      for (const path of ['nobody/shelves/owned', 'known/shelves/loved']) {
        await send(app, `GET /users/${PREFIX}${path}`).expect(404);
      }
    });
  });
});
