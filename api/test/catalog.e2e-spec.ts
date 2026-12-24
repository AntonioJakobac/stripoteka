import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { AuthorRole } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

// The tests share the local database, so every row they add starts with this.
const PREFIX = 'e2e-catalog-';
const publisherLink = { slug: `${PREFIX}publisher`, name: 'E2E izdavač' };

describe('Catalog (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.edition.deleteMany({ where: { slug } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({ where: { title: { startsWith: PREFIX } } });
    await prisma.author.deleteMany({ where: { name: { startsWith: PREFIX } } });
  }

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    await removeTestRows();

    const publisher = await prisma.publisher.create({
      data: { ...publisherLink, website: 'https://example.com' },
    });
    const createSeries = (key: string, name: string) =>
      prisma.series.create({
        data: { slug: PREFIX + key, name, publisherId: publisher.id },
      });
    const series = await createSeries('series', 'Žuti mornar');
    await createSeries('empty', 'Čudna kuća');

    const createWork = (key: string, description?: string) =>
      prisma.work.create({ data: { title: PREFIX + key, description } });
    const shared = await createWork('shared', 'Opis priče.');
    const single = await createWork('single');

    const base = { seriesId: series.id, workId: single.id };
    await prisma.edition.createMany({
      data: [
        { ...base, slug: `${PREFIX}cudo`, title: 'Čudo', year: 2021 },
        { ...base, slug: `${PREFIX}cvet`, title: 'Cvet', year: 2021 },
        { ...base, slug: `${PREFIX}old`, title: 'Bez broja, star', year: 1999 },
        { ...base, slug: `${PREFIX}10`, title: 'Deseti', number: 10 },
        {
          ...base,
          slug: `${PREFIX}2`,
          title: 'Drugi',
          number: 2,
          year: 2020,
          pageCount: 96,
          workId: shared.id,
          coverName: `${PREFIX}secret`,
          coverSource: 'Tajni izvor',
          coverAllowed: false,
          coverWidth: 700,
          coverHeight: 1000,
        },
        {
          ...base,
          slug: `${PREFIX}reprint`,
          title: 'Drugi, tvrdi povez',
          number: 11,
          year: 2024,
          workId: shared.id,
          coverName: `${PREFIX}allowed`,
          coverSource: 'Plavi vagon',
          coverAllowed: true,
          coverWidth: 700,
          coverHeight: 1000,
        },
      ],
    });
    await prisma.edition.update({
      where: { slug: `${PREFIX}2` },
      data: {
        authors: {
          create: [
            {
              role: AuthorRole.WRITER,
              author: { create: { name: `${PREFIX}Vesna` } },
            },
            {
              role: AuthorRole.ARTIST,
              author: { create: { name: `${PREFIX}Damir` } },
            },
          ],
        },
      },
    });
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path);

  describe('GET /series', () => {
    it('lists series in Serbian order, with publisher and edition count', async () => {
      const { body } = await get('/series').expect(200);

      const ours = (body as { slug: string }[]).filter(({ slug }) =>
        slug.startsWith(PREFIX),
      );
      expect(ours).toEqual([
        {
          slug: `${PREFIX}empty`,
          name: 'Čudna kuća',
          finished: false,
          editionCount: 0,
          publisher: publisherLink,
        },
        {
          slug: `${PREFIX}series`,
          name: 'Žuti mornar',
          finished: false,
          editionCount: 6,
          publisher: publisherLink,
        },
      ]);
    });
  });

  describe('GET /series/:slug', () => {
    it('orders editions by number, then the ones without a number by year and title', async () => {
      const { body } = await get(`/series/${PREFIX}series`).expect(200);

      const { editions } = body as { editions: { slug: string }[] };
      expect(editions.map(({ slug }) => slug.replace(PREFIX, ''))).toEqual([
        '2',
        '10',
        'reprint',
        'old',
        'cvet',
        'cudo',
      ]);
    });

    it('returns an empty list for a series without editions', async () => {
      const { body } = await get(`/series/${PREFIX}empty`).expect(200);

      expect(body).toMatchObject({ publisher: publisherLink, editions: [] });
    });
  });

  describe('GET /publishers/:slug', () => {
    it('returns the publisher with its series', async () => {
      const { body } = await get(`/publishers/${PREFIX}publisher`).expect(200);

      expect(body).toEqual({
        id: expect.any(Number),
        ...publisherLink,
        website: 'https://example.com',
        description: null,
        series: [
          {
            slug: `${PREFIX}empty`,
            name: 'Čudna kuća',
            finished: false,
            editionCount: 0,
          },
          {
            slug: `${PREFIX}series`,
            name: 'Žuti mornar',
            finished: false,
            editionCount: 6,
          },
        ],
      });
    });
  });

  describe('GET /editions/:slug', () => {
    const cover = {
      small: `/covers/${PREFIX}allowed-160.webp`,
      medium: `/covers/${PREFIX}allowed-480.webp`,
      large: `/covers/${PREFIX}allowed-1200.webp`,
      source: 'Plavi vagon',
      width: 700,
      height: 1000,
    };

    it('returns everything the comic page shows', async () => {
      const { body } = await get(`/editions/${PREFIX}2`).expect(200);

      expect(body).toEqual({
        id: expect.any(Number),
        slug: `${PREFIX}2`,
        title: 'Drugi',
        number: 2,
        year: 2020,
        pageCount: 96,
        rating: { average: null, count: 0 },
        cover: null,
        description: 'Opis priče.',
        series: { slug: `${PREFIX}series`, name: 'Žuti mornar' },
        publisher: publisherLink,
        authors: [
          { name: `${PREFIX}Damir`, role: 'ARTIST' },
          { name: `${PREFIX}Vesna`, role: 'WRITER' },
        ],
        otherEditions: [
          {
            slug: `${PREFIX}reprint`,
            title: 'Drugi, tvrdi povez',
            year: 2024,
            cover,
            publisher: publisherLink,
          },
        ],
      });
    });

    it('orders other editions by year, then in Serbian order', async () => {
      const { body } = await get(`/editions/${PREFIX}old`).expect(200);

      const { otherEditions } = body as { otherEditions: { slug: string }[] };
      expect(otherEditions.map(({ slug }) => slug.replace(PREFIX, ''))).toEqual(
        ['cvet', 'cudo', '10'],
      );
    });

    it('returns the cover when we have permission', async () => {
      const { body } = await get(`/editions/${PREFIX}reprint`).expect(200);

      expect(body).toMatchObject({ cover, otherEditions: [{ cover: null }] });
      expect(JSON.stringify(body)).not.toMatch(/secret|Tajni/);
    });
  });

  describe.each(['series', 'publishers', 'editions'])(
    'GET /%s/:slug',
    (path) => {
      it.each([`${PREFIX}nothing`, '%00', '%D0%91%D1%83%D1%80%D0%B0', 'a%20b'])(
        'returns 404 for "%s"',
        async (slug) => {
          await get(`/${path}/${slug}`).expect(404);
        },
      );
    },
  );

  it.each(['series', 'publishers', 'editions'])(
    'has no way to write to /%s',
    async (path) => {
      const server = app.getHttpServer();
      await request(server).post(`/${path}`).send({ name: 'x' }).expect(404);
      await request(server).delete(`/${path}/${PREFIX}series`).expect(404);
    },
  );
});
