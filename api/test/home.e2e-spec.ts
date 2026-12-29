import { NestExpressApplication } from '@nestjs/platform-express';
import { ourDate } from '../src/common/our-date.js';
import type { Prisma } from '../src/generated/prisma/client.js';
import { HomeDto } from '../src/home/home.dto.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { send, startApp } from './account-app.js';

const PREFIX = 'e2e-home-';
const THIS_YEAR = Number(ourDate(new Date()).slice(0, 4));

// The numbers of the rules are from docs/specs/pocetna.md.
describe('Home page (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let publisherId: number;
  let readers: { id: number }[];

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.user.deleteMany({ where: { slug } });
    await prisma.edition.deleteMany({ where: { series: { slug } } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({ where: { title: slug } });
  }

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
  });

  beforeEach(async () => {
    await removeTestRows();
    const publisher = await prisma.publisher.create({
      data: { slug: `${PREFIX}p`, name: 'Izdavač' },
    });
    publisherId = publisher.id;
    const names = Array.from({ length: 25 }, (_, i) => `${PREFIX}reader-${i}`);
    readers = await prisma.user.createManyAndReturn({
      data: names.map((name) => ({
        slug: name,
        email: `${name}@primer.rs`,
        shelfName: name,
        passwordHash: '',
      })),
      select: { id: true },
    });
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const home = async () =>
    (await send(app, 'GET /home').expect(200)).body as HomeDto;

  const keys = (items: { slug: string }[]) =>
    items.map(({ slug }) => slug.replace(PREFIX, ''));

  const addSeries = (key: string) =>
    prisma.series.create({
      data: { slug: PREFIX + key, name: `Serijal ${key}`, publisherId },
    });

  const addWork = (key: string) =>
    prisma.work.create({ data: { title: PREFIX + key } });

  type NewEdition = Partial<Prisma.EditionUncheckedCreateInput>;

  async function addEdition(
    key: string,
    seriesId: number,
    { workId, ...data }: NewEdition = {},
  ) {
    return prisma.edition.create({
      data: {
        slug: PREFIX + key,
        title: `Naslov ${key}`,
        seriesId,
        workId: workId ?? (await addWork(key)).id,
        ...data,
      },
    });
  }

  /** The first reader gives the first rating, and so on. */
  const rate = (workId: number, values: number[]) =>
    prisma.rating.createMany({
      data: values.map((value, i) => ({
        userId: readers[i].id,
        workId,
        value,
      })),
    });

  it('rules 8 to 10: the newest comic of each of five series', async () => {
    for (const key of ['s1', 's2', 's3', 's4']) {
      const { id } = await addSeries(key);
      await addEdition(key, id, { year: THIS_YEAR });
    }
    const missed = await addSeries('missed');
    await addEdition('12', missed.id, { year: THIS_YEAR, number: 12 });
    await addEdition('3', missed.id, { year: THIS_YEAR, number: 3 });
    await addEdition('special', missed.id, { year: THIS_YEAR });
    await addEdition('40', missed.id, { year: THIS_YEAR - 1, number: 40 });
    const wrong = await addSeries('wrong');
    await addEdition('future', wrong.id, { year: THIS_YEAR + 1 });
    await addEdition('no-year', wrong.id);
    await addEdition('older', wrong.id, { year: 1901 });

    const { newest } = await home();
    expect(keys(newest)).toEqual(['12', 's4', 's3', 's2', 's1']);
    expect(newest[0]).toEqual({
      slug: `${PREFIX}12`,
      title: 'Naslov 12',
      number: 12,
      cover: null,
      seriesName: 'Serijal missed',
      publisherName: 'Izdavač',
    });
  });

  it('rule 10: of two comics without a number, the one entered later', async () => {
    const { id } = await addSeries('specials');
    await addEdition('first', id, { year: THIS_YEAR });
    await addEdition('second', id, { year: THIS_YEAR });
    expect(keys((await home()).newest)[0]).toBe('second');
  });

  it('rules 12 to 15: stories by the exact average, from 3 ratings', async () => {
    const { id: seriesId } = await addSeries('rated');
    const add = async (key: string, values: number[]) => {
      const edition = await addEdition(key, seriesId, { year: 2020 });
      await rate(edition.workId, values);
      return edition;
    };
    const fives = (count: number) => Array<number>(count).fill(5);
    // 4.95 and 4.96 are both shown as 5.0.
    await add('4.95', [4, ...fives(19)]);
    await add('4.96', [4, ...fives(24)]);
    await add('two', fives(2));
    await add('three', fives(3));
    const later = await add('three-later', fives(3));
    const four = await add('four', fives(4));
    const { workId } = four;
    await addEdition('four-old', seriesId, { workId, year: 2001, number: 7 });
    await addEdition('four-no-year', seriesId, { workId });

    const { topRated } = await home();
    expect(keys(topRated)).toEqual([
      'four-old',
      'three',
      'three-later',
      '4.96',
    ]);
    expect(topRated[0]).toEqual({
      slug: `${PREFIX}four-old`,
      title: 'Naslov four-old',
      number: 7,
      cover: null,
      seriesName: 'Serijal rated',
      rating: { average: 5, count: 4 },
    });

    await prisma.rating.deleteMany({ where: { workId: later.workId } });
    expect(keys((await home()).topRated).slice(2)).toEqual(['4.96', '4.95']);
  });

  it('rule 16: the newest reviews, one per reader, without private data', async () => {
    const { id: seriesId } = await addSeries('reviewed');
    const { workId } = await addEdition('new', seriesId, { year: 2020 });
    await addEdition('old', seriesId, { workId, year: 2001, number: 4 });
    const other = await addEdition('other', seriesId);
    // Newer than any review that a developer has in the database.
    const day = (number: number) => new Date(Date.UTC(2999, 0, number));
    const review = (reader: number, work: number, number: number) =>
      prisma.rating.create({
        data: {
          userId: readers[reader].id,
          workId: work,
          value: 4,
          review: `Utisak ${number}`,
          reviewedAt: day(number),
        },
      });
    await review(0, workId, 1);
    await review(1, workId, 2);
    await review(2, workId, 3);
    await review(3, other.workId, 4);
    const newest = await review(3, workId, 5);
    await rate(other.workId, [5]);

    const body = await home();
    expect(body.reviews.map((one) => one.review)).toEqual([
      'Utisak 5',
      'Utisak 3',
      'Utisak 2',
    ]);
    expect(body.reviews[0]).toEqual({
      id: newest.id,
      value: 4,
      review: 'Utisak 5',
      shelfName: `${PREFIX}reader-3`,
      slug: `${PREFIX}reader-3`,
      edition: {
        slug: `${PREFIX}old`,
        title: 'Naslov old',
        number: 4,
        seriesName: 'Serijal reviewed',
      },
    });
    expect(JSON.stringify(body)).not.toMatch(/@primer\.rs|isEditor/);
  });

  it('rule 25: a cover without permission stays on the server', async () => {
    const { id } = await addSeries('covers');
    const cover = {
      coverName: `${PREFIX}cover`,
      coverSource: 'Izdavač',
      coverWidth: 700,
      coverHeight: 1000,
    };
    const { id: editionId, workId } = await addEdition('covered', id, {
      ...cover,
      year: THIS_YEAR,
    });
    await rate(workId, [5, 5, 5, 5, 5]);
    const covers = async () => {
      const { newest, topRated } = await home();
      return [newest[0].cover, topRated[0].cover];
    };

    expect(await covers()).toEqual([null, null]);
    await prisma.edition.update({
      where: { id: editionId },
      data: { coverAllowed: true },
    });
    const shown = expect.objectContaining({ source: 'Izdavač' }) as unknown;
    expect(await covers()).toEqual([shown, shown]);
  });

  it('rule 24: says when it was read', async () => {
    const before = Date.now();
    const { asOf } = await home();
    expect(asOf).toBeGreaterThanOrEqual(before);
    expect(asOf).toBeLessThanOrEqual(Date.now());
  });
});
