import { NestExpressApplication } from '@nestjs/platform-express';
import type { Response } from 'supertest';
import { Prisma } from '../src/generated/prisma/client.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { FoundEditionDto, SearchPageDto } from '../src/search/search.dto.js';
import { ProfileDto } from '../src/shelves/profile.dto.js';
import { OwnRatingDto } from '../src/ratings/ratings.dto.js';
import { ReviewPageDto } from '../src/ratings/reviews.dto.js';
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

    /** Sends the request in the middle of a transaction, and ends it when the request waits for it. */
    async function whileWaiting(
      start: (transaction: Prisma.TransactionClient) => Promise<unknown>,
      request: () => PromiseLike<Response>,
      finish: () => Promise<unknown> = async () => {},
    ) {
      let response: Promise<Response> | undefined;
      await prisma.$transaction(async (transaction) => {
        await start(transaction);
        const [{ pid }] = await transaction.$queryRaw<{ pid: number }[]>`
          SELECT pg_backend_pid() AS "pid"`;
        response = Promise.resolve(request());
        await vi.waitUntil(
          async () => {
            const waiting = await prisma.$queryRaw<unknown[]>`
              SELECT "pid" FROM pg_stat_activity
              WHERE ${pid}::int = ANY(pg_blocking_pids("pid"))`;
            return waiting.length > 0;
          },
          { timeout: 3000 },
        );
        await finish();
      });
      return response!;
    }

    it('rule 1: a rating goes to the new story when an editor moves the edition meanwhile', async () => {
      const from = await addWork('move-from', [2020, 2021]);
      const to = await addWork('move-to');
      const { me, own, row } = await addUser('move');
      await own(`PUT ${from.id}`, { value: 2 });

      const response = await whileWaiting(
        (transaction) =>
          transaction.$executeRaw`SELECT FROM "Rating" WHERE "workId" = ${from.workId} FOR UPDATE`,
        () => me(`PUT ${from.id}`, { value: 5 }),
        () =>
          prisma.edition.update({
            where: { id: from.id },
            data: { workId: to.workId },
          }),
      );
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ workId: to.workId, value: 5 });
      expect((await row(from.workId))!.value).toBe(2);
    });

    it('rule 9: a consent to delete a review counts only for the story it was given for', async () => {
      const from = await addWork('consent-from', [2020, 2021]);
      const to = await addWork('consent-to');
      const { me, own, row } = await addUser('consent');
      for (const { id } of [from, to]) {
        await own(`PUT ${id}`, { value: 2 });
        await own(`PUT ${id}/review`, { review: 'Moj' });
      }

      const response = await whileWaiting(
        (transaction) =>
          transaction.$executeRaw`SELECT FROM "Rating" WHERE "workId" = ${from.workId} FOR UPDATE`,
        () => me(`DELETE ${from.id}?withReview=true`),
        () =>
          prisma.edition.update({
            where: { id: from.id },
            data: { workId: to.workId },
          }),
      );
      expect(response.status).toBe(200);
      expect(await row(from.workId)).toBeNull();
      expect(await row(to.workId)).toMatchObject({ value: 2, review: 'Moj' });
    });

    it('rule 1: a rating is saved when the old story is deleted meanwhile', async () => {
      const from = await addWork('gone-from');
      const to = await addWork('gone-to');
      const { me } = await addUser('gone');

      const response = await whileWaiting(
        async (transaction) => {
          await transaction.edition.update({
            where: { id: from.id },
            data: { workId: to.workId },
          });
          await transaction.work.delete({ where: { id: from.workId } });
        },
        () => me(`PUT ${from.id}`, { value: 5 }),
      );
      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({ workId: to.workId, value: 5 });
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

  /** Many readers at once, without the API. The last one is the newest. */
  async function addReviews(workId: number, key: string, count: number) {
    const names = Array.from(
      { length: count },
      (_, index) => `${PREFIX}${key}-${index + 1}`,
    );
    const users = await prisma.user.createManyAndReturn({
      data: names.map((name) => ({
        email: name,
        shelfName: name,
        slug: name,
        passwordHash: '',
      })),
    });
    const start = Date.parse('2026-01-01T00:00:00Z');
    await prisma.rating.createMany({
      data: users.map(({ id: userId, slug }, index) => ({
        userId,
        workId,
        value: 4,
        review: slug,
        reviewedAt: new Date(start + index * 1000),
      })),
    });
    return names;
  }

  const reviews = async (slug: string, query = '') =>
    (await send(app, `GET /editions/${slug}/reviews${query}`).expect(200))
      .body as ReviewPageDto;
  const texts = ({ items }: ReviewPageDto) => items.map(({ review }) => review);

  describe('public reviews', () => {
    it('rule 14: all editions of the story show them, without anything private', async () => {
      const { id, editions } = await addWork('public', [2020, 2021]);
      const ana = await addUser('public-ana');
      const boris = await addUser('public-boris');
      await ana.own(`PUT ${id}`, { value: 5 });
      await boris.own(`PUT ${id}`, { value: 2 });
      const none = { items: [], page: 1, lastPage: 1 };
      expect(await reviews(editions[1].slug)).toEqual(none);

      await ana.own(`PUT ${id}/review`, { review: 'Odlično' });
      expect(await reviews(editions[1].slug)).toEqual({
        ...none,
        items: [
          {
            id: expect.any(Number) as number,
            shelfName: ana.slug,
            slug: ana.slug,
            value: 5,
            review: 'Odlično',
          },
        ],
      });
      await send(app, `GET /editions/${PREFIX}nema/reviews`).expect(404);
    });

    it('rule 14: the newest is first, and the same time goes by entry', async () => {
      const { workId, id, editions } = await addWork('order');
      const [first, second, third] = await addReviews(workId, 'order', 3);
      const { slug } = editions[0];
      expect(texts(await reviews(slug))).toEqual([third, second, first]);

      await prisma.rating.updateMany({
        where: { workId },
        data: { reviewedAt: new Date('2026-01-01T00:00:00Z') },
      });
      expect(texts(await reviews(slug))).toEqual([third, second, first]);

      const { own } = await addUser('order-new');
      await own(`PUT ${id}`, { value: 1 });
      await own(`PUT ${id}/review`, { review: 'Nov' });
      expect(texts(await reviews(slug))[0]).toBe('Nov');
    });

    it('rules 14 and 15: twenty on a page, without the review of the reader', async () => {
      const { workId, editions } = await addWork('pages');
      const names = await addReviews(workId, 'pages', 21);
      const { slug } = editions[0];

      const first = await reviews(slug);
      expect(first).toMatchObject({ page: 1, lastPage: 2 });
      expect(first.items).toHaveLength(20);
      for (const page of ['2', '3', '99999999999999999999']) {
        const last = await reviews(slug, `?page=${page}`);
        expect(last).toMatchObject({ page: 2, lastPage: 2 });
        expect(texts(last)).toEqual([names[0]]);
      }
      for (const page of ['abc', '0', '-1', '1.5', '']) {
        expect((await reviews(slug, `?page=${page}`)).page).toBe(1);
      }

      const without = await reviews(slug, `?page=2&except=${names[20]}`);
      expect(without).toMatchObject({ page: 1, lastPage: 1 });
      expect(texts(without)).toEqual(names.slice(0, 20).toReversed());
      for (const except of ['nepoznat', '%00', '']) {
        expect((await reviews(slug, `?except=${except}`)).lastPage).toBe(2);
      }
    });
  });

  describe('average', () => {
    it('rules 4 and 23: on the page of a comic and in search', async () => {
      const { id, editions } = await addWork('average', [2020, 2021]);
      const { slug } = (await addWork('average-none')).editions[0];
      await prisma.edition.updateMany({
        where: { slug: { startsWith: `${PREFIX}average` } },
        data: { searchText: ' prosekocena ' },
      });
      for (const [index, value] of [4, 4, 4, 5].entries()) {
        const { own } = await addUser(`average-${index}`);
        await own(`PUT ${id}`, { value });
      }
      const rating = { average: 4.3, count: 4 };

      for (const edition of editions) {
        const { body } = await send(app, `GET /editions/${edition.slug}`);
        expect(body).toMatchObject({ rating });
      }
      const { body: unrated } = await send(app, `GET /editions/${slug}`);
      expect(unrated).toMatchObject({ rating: NO_RATINGS });

      const { items } = (await send(app, 'GET /search?q=prosekocena'))
        .body as SearchPageDto;
      const found = (item: FoundEditionDto) => [item.slug, item.rating];
      expect(Object.fromEntries(items.map(found))).toEqual({
        [editions[0].slug]: rating,
        [editions[1].slug]: rating,
        [slug]: NO_RATINGS,
      });
      expect(items[0]).not.toHaveProperty('workId');
    });
  });

  const lastRatings = async (slug: string) =>
    (
      (await send(app, `GET /users/${slug}/shelves/owned`).expect(200))
        .body as ProfileDto
    ).lastRatings;

  describe('last ratings on the profile', () => {
    it('rule 21: the three that the user changed last', async () => {
      const { own, slug } = await addUser('last');
      const ids: number[] = [];
      for (const key of ['a', 'b', 'c', 'd']) {
        const { id } = await addWork(`last-${key}`);
        ids.push(id);
        await own(`PUT ${id}`, { value: 3 });
      }
      const shown = async () =>
        (await lastRatings(slug)).map((item) => item.slug.at(-3));
      expect(await shown()).toEqual(['d', 'c', 'b']);

      await own(`PUT ${ids[0]}/review`, { review: 'Kasnije' });
      expect(await shown()).toEqual(['a', 'd', 'c']);
      await own(`PUT ${ids[1]}`, { value: 3 });
      expect(await shown()).toEqual(['a', 'd', 'c']);
      await own(`PUT ${ids[1]}`, { value: 4 });
      expect(await shown()).toEqual(['b', 'a', 'd']);
      await own(`DELETE ${ids[0]}/review`);
      expect(await shown()).toEqual(['a', 'b', 'd']);
    });

    it('rule 22: shows the oldest edition, and a cover only when it is allowed', async () => {
      const { own, slug } = await addUser('oldest');
      const { id, editions } = await addWork('oldest', [
        null,
        2010,
        2005,
        2005,
      ]);
      const cover = {
        coverName: `${PREFIX}cover`,
        coverSource: 'Izvor',
        coverWidth: 500,
        coverHeight: 700,
      };
      const where = { id: editions[2].id };
      await prisma.edition.update({ where, data: { ...cover, number: 7 } });
      await own(`PUT ${id}`, { value: 5 });
      await own(`PUT ${id}/review`, { review: 'Prvo izdanje' });

      expect(await lastRatings(slug)).toEqual([
        {
          slug: editions[2].slug,
          title: editions[2].slug,
          number: 7,
          seriesName: `${PREFIX}s`,
          cover: null,
          value: 5,
          review: 'Prvo izdanje',
        },
      ]);
      await prisma.edition.update({ where, data: { coverAllowed: true } });
      expect((await lastRatings(slug))[0].cover).toMatchObject({
        source: 'Izvor',
      });
    });
  });

  describe('an editor', () => {
    async function addEditor(key: string) {
      const user = await addUser(key);
      await prisma.user.update({
        where: { id: user.userId },
        data: { isEditor: true },
      });
      const remove = (id: number, review?: string) =>
        send(app, `DELETE /admin/reviews/${id}`, {
          cookie: user.cookie,
          body: { review },
        });
      return { ...user, remove };
    }

    it('rules 21 and 24: deletes only the text, and the profile stays in order', async () => {
      const { id, workId, editions } = await addWork('admin');
      const owner = await addUser('admin-owner');
      const editor = await addEditor('admin-editor');
      await owner.own(`PUT ${id}`, { value: 2 });
      await owner.own(`PUT ${id}/review`, { review: 'Ružno\n\nbaš' });
      const before = (await owner.row(workId))!;
      const [{ id: reviewId, review }] = (await reviews(editions[0].slug))
        .items;

      await editor.remove(reviewId, review).expect(204);
      expect(await owner.row(workId)).toEqual({
        ...before,
        review: null,
        reviewedAt: null,
      });
      expect((await reviews(editions[0].slug)).items).toEqual([]);

      const again = await owner.own(`PUT ${id}/review`, { review: 'Lepše' });
      expect(again).toMatchObject({ value: 2, review: 'Lepše' });
    });

    it('rule 25: a deleted review is not an error, and a changed one stays', async () => {
      const { id, workId } = await addWork('changed');
      const owner = await addUser('changed-owner');
      const editor = await addEditor('changed-editor');
      await owner.own(`PUT ${id}`, { value: 2 });
      await owner.own(`PUT ${id}/review`, { review: 'Novo' });
      const { id: reviewId } = (await owner.row(workId))!;

      const refused = await editor.remove(reviewId, 'Staro');
      expect(refused.status).toBe(409);
      expect(refused.body).toEqual(errors({ code: 'REVIEW_CHANGED' }));
      expect((await owner.row(workId))!.review).toBe('Novo');
      const empty = await editor.remove(reviewId);
      expect(empty.status).toBe(400);
      expect(empty.body).toEqual(
        errors({ field: 'review', code: 'REVIEW_LENGTH' }),
      );

      await owner.own(`DELETE ${id}/review`);
      await editor.remove(reviewId, 'Novo').expect(204);
      await owner.own(`DELETE ${id}`);
      await editor.remove(reviewId, 'Novo').expect(204);
    });

    it('Who may do what: others may not delete a review', async () => {
      const { id, workId } = await addWork('forbidden');
      const { own, row, cookie } = await addUser('forbidden');
      await own(`PUT ${id}`, { value: 2 });
      await own(`PUT ${id}/review`, { review: 'Moje' });
      const { id: reviewId } = (await row(workId))!;
      const route = `DELETE /admin/reviews/${reviewId}`;
      const body = { review: 'Moje' };

      await send(app, route, { body }).expect(401);
      await send(app, route, { body, cookie }).expect(403);
      expect((await row(workId))!.review).toBe('Moje');
    });
  });
});
