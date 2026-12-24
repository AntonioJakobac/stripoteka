import { NestExpressApplication } from '@nestjs/platform-express';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { OwnRatingDto } from '../src/ratings/ratings.dto.js';
import {
  accountForm,
  cookieOf,
  errors,
  send,
  startApp,
} from './account-app.js';

const PREFIX = 'e2e-ratings-';
const NO_RATINGS = { average: null, count: 0 };

describe('Ratings and reviews (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let seriesId: number;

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
    const series = await prisma.series.create({
      data: {
        slug: `${PREFIX}s`,
        name: `${PREFIX}s`,
        publisher: { create: { slug: `${PREFIX}p`, name: `${PREFIX}p` } },
      },
    });
    seriesId = series.id;
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  /** One story, with an edition for each of the years. */
  async function addWork(key: string, years: (number | null)[] = [2020]) {
    const work = await prisma.work.create({
      data: { title: PREFIX + key },
    });
    const editions: { id: number; slug: string }[] = [];
    for (const [index, year] of years.entries()) {
      const slug = `${PREFIX}${key}-${index}`;
      const data = { slug, title: slug, year, seriesId, workId: work.id };
      const { id } = await prisma.edition.create({ data });
      editions.push({ id, slug });
    }
    return { workId: work.id, editions, id: editions[0].id };
  }

  async function addUser(key: string) {
    const body = accountForm(PREFIX, key);
    const cookie = cookieOf(
      await send(app, 'POST /auth/sign-up', { body }).expect(201),
    );
    const { id: userId } = await prisma.user.findUniqueOrThrow({
      where: { email: body.email },
    });
    /** "PUT 5/review" goes to /me/ratings/5/review. */
    const me = (route: string, form?: object) => {
      const [method, path] = route.split(' ');
      return send(app, `${method} /me/ratings/${path}`, { cookie, body: form });
    };
    const own = async (route: string, form?: object) => {
      const before = Date.now();
      const { asOf, ...rest } = (await me(route, form).expect(200))
        .body as OwnRatingDto;
      expect(asOf).toBeGreaterThanOrEqual(before);
      expect(asOf).toBeLessThanOrEqual(Date.now());
      return rest;
    };
    const row = (workId: number) =>
      prisma.rating.findUnique({
        where: { userId_workId: { userId, workId } },
      });
    return { cookie, userId, slug: PREFIX + key, me, own, row };
  }

  describe('own rating and review', () => {
    it('rules 1, 2 and 4: one rating per story, shared by its editions', async () => {
      const { workId, editions } = await addWork('shared', [2020, 2021]);
      const [first, second] = editions;
      const ana = await addUser('ana');
      const boris = await addUser('boris');
      const nothing = { workId, value: null, review: null, rating: NO_RATINGS };

      expect(await ana.own(`GET ${first.id}`)).toEqual(nothing);
      await ana.own(`PUT ${first.id}`, { value: 2 });
      expect(await ana.own(`PUT ${second.id}`, { value: 5 })).toEqual({
        ...nothing,
        value: 5,
        rating: { average: 5, count: 1 },
      });
      expect(await boris.own(`PUT ${first.id}`, { value: 4 })).toEqual({
        ...nothing,
        value: 4,
        rating: { average: 4.5, count: 2 },
      });
      expect(await ana.own(`GET ${first.id}`)).toMatchObject({ value: 5 });
      expect(await boris.own(`DELETE ${second.id}`)).toEqual({
        ...nothing,
        rating: { average: 5, count: 1 },
      });
    });

    it('rule 1: the database refuses other numbers too', async () => {
      const { workId } = await addWork('check');
      const { userId } = await addUser('check');
      for (const value of [0, 6]) {
        await expect(
          prisma.rating.create({ data: { userId, workId, value } }),
        ).rejects.toThrow('Rating_value_check');
      }
    });

    it('rule 3: a rating does not touch the shelves', async () => {
      const { id } = await addWork('shelves');
      const { userId, own } = await addUser('shelves');
      await own(`PUT ${id}`, { value: 3 });
      expect(await prisma.shelfItem.count({ where: { userId } })).toBe(0);
    });

    it('rules 5, 6 and 8: a review needs a rating, is tidied, and goes away alone', async () => {
      const { id, workId } = await addWork('review');
      const { me, own, row } = await addUser('review');
      const refused = await me(`PUT ${id}/review`, { review: 'Rano' });
      expect(refused.status).toBe(409);
      expect(refused.body).toEqual(errors({ code: 'NOT_RATED' }));
      expect(await row(workId)).toBeNull();

      await own(`PUT ${id}`, { value: 4 });
      const typed = { review: ' Prvi \n\n\n<b>drugi</b> ' };
      expect(await own(`PUT ${id}/review`, typed)).toMatchObject({
        value: 4,
        review: 'Prvi \n\n<b>drugi</b>',
      });
      expect(await own(`PUT ${id}/review`, { review: 'Nov' })).toMatchObject({
        review: 'Nov',
      });
      expect(await own(`PUT ${id}`, { value: 1 })).toMatchObject({
        value: 1,
        review: 'Nov',
      });
      const withoutReview = { value: 1, review: null };
      expect(await own(`DELETE ${id}/review`)).toMatchObject(withoutReview);
      expect(await own(`DELETE ${id}/review`)).toMatchObject(withoutReview);
    });

    it('rule 9: deleting a rating with a review must be confirmed', async () => {
      const { id } = await addWork('confirm');
      const { me, own } = await addUser('confirm');
      await own(`PUT ${id}`, { value: 4 });
      await own(`PUT ${id}/review`, { review: 'Dobro' });

      for (const query of ['', '?withReview=false', '?withReview=']) {
        const refused = await me(`DELETE ${id}${query}`);
        expect(refused.status).toBe(409);
        expect(refused.body).toEqual(errors({ code: 'HAS_REVIEW' }));
      }
      expect(await own(`GET ${id}`)).toMatchObject({
        value: 4,
        review: 'Dobro',
      });
      const gone = { value: null, review: null, rating: NO_RATINGS };
      const confirmed = `DELETE ${id}?withReview=true`;
      expect(await own(confirmed)).toMatchObject(gone);
      expect(await own(confirmed)).toMatchObject(gone);
    });

    it('rules 14 and 21: publishing and changing have their own times', async () => {
      const { id, workId } = await addWork('times');
      const { own, row } = await addUser('times');
      const old = new Date('2026-01-01T00:00:00Z');
      /** Moves both times to the past, to see which of them a request brings back. */
      const changed = async (route: string, form?: object) => {
        const { id: ratingId, review } = (await row(workId))!;
        await prisma.rating.update({
          where: { id: ratingId },
          data: { updatedAt: old, reviewedAt: review === null ? null : old },
        });
        await own(route, form);
        const { updatedAt, reviewedAt } = (await row(workId))!;
        return {
          isChange: updatedAt > old,
          published: reviewedAt && (reviewedAt > old ? 'now' : 'before'),
        };
      };
      await own(`PUT ${id}`, { value: 4 });

      expect(await changed(`PUT ${id}`, { value: 4 })).toEqual({
        isChange: false,
        published: null,
      });
      expect(await changed(`DELETE ${id}/review`)).toEqual({
        isChange: false,
        published: null,
      });
      expect(await changed(`PUT ${id}/review`, { review: 'A' })).toEqual({
        isChange: true,
        published: 'now',
      });
      expect(await changed(`PUT ${id}/review`, { review: ' A ' })).toEqual({
        isChange: false,
        published: 'before',
      });
      expect(await changed(`PUT ${id}/review`, { review: 'B' })).toEqual({
        isChange: true,
        published: 'before',
      });
      expect(await changed(`PUT ${id}`, { value: 5 })).toEqual({
        isChange: true,
        published: 'before',
      });
      expect(await changed(`DELETE ${id}/review`)).toEqual({
        isChange: true,
        published: null,
      });
      expect(await changed(`PUT ${id}/review`, { review: 'B' })).toEqual({
        isChange: true,
        published: 'now',
      });
    });

    it('rule 2: ratings at the same time leave one', async () => {
      const { id, workId } = await addWork('race');
      const { me, own } = await addUser('race');
      for (let round = 0; round < 5; round++) {
        const responses = await Promise.all(
          [1, 2, 3, 4].map((value) => me(`PUT ${id}`, { value })),
        );
        expect(responses.map(({ status }) => status)).toEqual([
          200, 200, 200, 200,
        ]);
        expect(await prisma.rating.count({ where: { workId } })).toBe(1);
        await own(`DELETE ${id}`);
      }
    });

    it('rules 5 and 9: deleting a rating while a review is saved', async () => {
      const { id, workId } = await addWork('race-review');
      const { me, own, row } = await addUser('race-review');
      for (let round = 0; round < 10; round++) {
        await own(`PUT ${id}`, { value: 3 });
        const [removed, saved] = await Promise.all([
          me(`DELETE ${id}`),
          me(`PUT ${id}/review`, { review: 'Brzo' }),
        ]);
        // Whoever was first wins, and the other one is refused.
        const left = await row(workId);
        if (removed.status === 200) {
          expect(saved.body).toEqual(errors({ code: 'NOT_RATED' }));
          expect(left).toBeNull();
        } else {
          expect(removed.body).toEqual(errors({ code: 'HAS_REVIEW' }));
          expect(saved.status).toBe(200);
          expect(left).toMatchObject({ value: 3, review: 'Brzo' });
        }
        await own(`DELETE ${id}?withReview=true`);
      }
    });

    it('Server: wrong forms are 400 with a code, and change nothing', async () => {
      const { id } = await addWork('wrong');
      const { me, own } = await addUser('wrong');
      await own(`PUT ${id}`, { value: 3 });
      for (const body of [{ value: 6 }, { value: '4' }, {}]) {
        const response = await me(`PUT ${id}`, body);
        expect(response.status).toBe(400);
        expect(response.body).toEqual(
          errors({ field: 'value', code: 'RATING_RANGE' }),
        );
      }
      for (const body of [{ review: ' \n ' }, { review: 'a'.repeat(1001) }]) {
        const response = await me(`PUT ${id}/review`, body);
        expect(response.status).toBe(400);
        expect(response.body).toEqual(
          errors({ field: 'review', code: 'REVIEW_LENGTH' }),
        );
      }
      expect(await own(`GET ${id}`)).toMatchObject({ value: 3, review: null });
    });

    it('Server: an edition that does not exist is 404', async () => {
      const { me } = await addUser('missing');
      for (const id of [2 ** 31 - 1, 'abc']) {
        await me(`GET ${id}`).expect(404);
        await me(`PUT ${id}`, { value: 3 }).expect(404);
        await me(`DELETE ${id}`).expect(404);
        await me(`PUT ${id}/review`, { review: 'A' }).expect(404);
        await me(`DELETE ${id}/review`).expect(404);
      }
    });

    it('Who may do what: a visitor is 401', async () => {
      const { id } = await addWork('visitor');
      for (const route of [
        `GET /me/ratings/${id}`,
        `PUT /me/ratings/${id}`,
        `DELETE /me/ratings/${id}`,
        `PUT /me/ratings/${id}/review`,
        `DELETE /me/ratings/${id}/review`,
      ]) {
        await send(app, route).expect(401);
      }
    });
  });
});
