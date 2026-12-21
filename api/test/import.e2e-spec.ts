import { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { EditionWriter } from '../src/editions/edition-writer.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  cookieOf,
  errors,
  newAddress,
  send,
  startApp,
} from './account-app.js';

const PREFIX = 'e2e-import-';
const PUBLISHER = `${PREFIX}Plavi vagon`;
const SERIES = `${PREFIX}Kapetan Bura`;
const WRITER = `${PREFIX}Vesna Murat`;
const HEADER = 'izdavac,serijal,naslov,broj,godina,strana,autori,delo';

type Preview = {
  fingerprint: string;
  added: number;
  changed: number;
  unchanged: number;
  publishers: { name: string }[];
  series: { name: string }[];
  authors: { name: string }[];
  rows: { row: number; kind: string; changes: object[]; work: object | null }[];
};

/** A CSV row; the publisher and series are the test's own unless given. */
const line = (cells: {
  naslov: string;
  broj?: string;
  godina?: string;
  strana?: string;
  autori?: string;
  delo?: string;
  izdavac?: string;
  serijal?: string;
}) =>
  [
    cells.izdavac ?? PUBLISHER,
    cells.serijal ?? SERIES,
    PREFIX + cells.naslov,
    cells.broj ?? '',
    cells.godina ?? '',
    cells.strana ?? '',
    cells.autori ?? '',
    cells.delo === undefined ? '' : PREFIX + cells.delo,
  ]
    .map((cell) =>
      /[,"\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell,
    )
    .join(',');

const csv = (...lines: string[]) => Buffer.from([HEADER, ...lines].join('\n'));

describe('Import (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let cookie: string;
  let reader: string;

  async function removeTestRows() {
    const name = { startsWith: PREFIX };
    await prisma.user.deleteMany({ where: { email: name } });
    await prisma.edition.deleteMany({ where: { series: { name } } });
    await prisma.work.deleteMany({ where: { title: name } });
    await prisma.series.deleteMany({ where: { name } });
    await prisma.publisher.deleteMany({ where: { name } });
    await prisma.author.deleteMany({ where: { name } });
  }

  const signUp = async (key: string) =>
    cookieOf(
      await send(app, 'POST /auth/sign-up', {
        body: accountForm(PREFIX, key),
      }).expect(201),
    );

  beforeAll(async () => {
    app = await startApp();
    prisma = app.get(PrismaService);
    await removeTestRows();
    cookie = await signUp('editor');
    reader = await signUp('reader');
    await prisma.user.update({
      where: { email: accountForm(PREFIX, 'editor').email },
      data: { isEditor: true },
    });
  });

  beforeEach(async () => {
    const name = { startsWith: PREFIX };
    await prisma.edition.deleteMany({ where: { series: { name } } });
    await prisma.work.deleteMany({ where: { title: name } });
    await prisma.series.deleteMany({ where: { name } });
    await prisma.publisher.deleteMany({ where: { name } });
    await prisma.author.deleteMany({ where: { name } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
  });

  /** Sends the file as the site does. */
  function post(
    path: '/admin/import/preview' | '/admin/import',
    file: Buffer | null,
    { name = 'stripovi.csv', fingerprint = '', session = cookie } = {},
  ) {
    const call = request(app.getHttpServer() as App)
      .post(path)
      .set({ 'X-Forwarded-For': newAddress(), Cookie: session });
    if (path === '/admin/import') {
      void call.field('fingerprint', fingerprint);
    }
    return file ? call.attach('file', file, name) : call;
  }

  const preview = async (file: Buffer, name?: string) =>
    (await post('/admin/import/preview', file, { name }).expect(200))
      .body as Preview;

  /** Shows the file, then imports it exactly as shown. */
  async function importFile(file: Buffer, name?: string) {
    const { fingerprint } = await preview(file, name);
    const { body } = await post('/admin/import', file, {
      name,
      fingerprint,
    }).expect(200);
    return body as { added: number; changed: number };
  }

  const refusal = async (file: Buffer, name?: string) =>
    (await post('/admin/import/preview', file, { name }).expect(400)).body;

  /** The test's comics with what the site shows about them. */
  const saved = () =>
    prisma.edition.findMany({
      where: { series: { name: { startsWith: PREFIX } } },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        slug: true,
        title: true,
        number: true,
        year: true,
        pageCount: true,
        coverSource: true,
        workId: true,
        series: {
          select: { name: true, publisher: { select: { name: true } } },
        },
        authors: {
          orderBy: { role: 'asc' },
          select: { role: true, author: { select: { name: true } } },
        },
      },
    });

  async function addComic(title: string, number: number | null) {
    const publisher = await prisma.publisher.upsert({
      where: { slug: 'e2e-import-plavi-vagon' },
      update: {},
      create: { name: PUBLISHER, slug: 'e2e-import-plavi-vagon' },
    });
    const series = await prisma.series.upsert({
      where: { slug: 'e2e-import-kapetan-bura' },
      update: {},
      create: {
        name: SERIES,
        slug: 'e2e-import-kapetan-bura',
        publisherId: publisher.id,
      },
    });
    const writer =
      (await prisma.author.findFirst({ where: { name: WRITER } })) ??
      (await prisma.author.create({ data: { name: WRITER } }));
    return prisma.edition.create({
      data: {
        title: PREFIX + title,
        slug: `${PREFIX}${number ?? 'specijal'}`,
        number,
        year: 2020,
        pageCount: 48,
        coverSource: `${PREFIX}izvor`,
        series: { connect: { id: series.id } },
        work: { create: { title: PREFIX + title } },
        authors: {
          create: { role: 'WRITER', author: { connect: { id: writer.id } } },
        },
      },
    });
  }

  describe('who may import', () => {
    it('rule 1: refuses visitors and readers before it reads the file', async () => {
      // Not UTF-8, so the file would get a 400 if it were read.
      const broken = Buffer.from([0xff, 0xfe, 0x00]);
      for (const path of ['/admin/import/preview', '/admin/import'] as const) {
        await post(path, broken, { session: '' }).expect(401);
        await post(path, broken, { session: reader }).expect(403);
      }
    });
  });

  describe('file', () => {
    it('rule 5: needs a file', async () => {
      const { body } = await post('/admin/import/preview', null).expect(400);
      expect(body).toEqual(errors({ code: 'FILE_REQUIRED' }));
    });

    it('rule 5: refuses a file larger than 2 MB', async () => {
      const big = Buffer.alloc(2 * 1024 * 1024 + 1, 'a');
      expect(await refusal(big)).toEqual(errors({ code: 'FILE_TOO_BIG' }));
    });

    it('rule 5: refuses a file that is neither CSV nor JSON', async () => {
      expect(
        await refusal(csv(line({ naslov: 'A' })), 'stripovi.xlsx'),
      ).toEqual(errors({ code: 'FILE_TYPE' }));
    });

    it('rule 8: shows all column errors of a CSV file together', async () => {
      const file = Buffer.from('izdavac,Serijal,serijal,cena\nA,B,C,D');
      expect(await refusal(file)).toEqual(
        errors(
          { field: 'serijal', code: 'COLUMN_REPEATED' },
          { field: 'cena', code: 'COLUMN_UNKNOWN' },
          { field: 'naslov', code: 'COLUMN_MISSING' },
        ),
      );
    });

    it('rules 9 and 22: shows every row error, in the order of rows', async () => {
      const file = csv(
        line({ naslov: 'Prvi', broj: '1', godina: '1700' }),
        '',
        line({ naslov: 'Drugi', broj: 'dva' }),
        line({ naslov: 'Treći', broj: '3', autori: `${WRITER}` }),
        line({ naslov: 'Četvrti', broj: '1' }),
      );
      expect(await refusal(file)).toEqual({
        errors: [
          { row: 2, field: 'godina', code: 'YEAR_RANGE' },
          { row: 4, field: 'broj', code: 'NUMBER_RANGE' },
          { row: 5, field: 'autori', code: 'AUTHOR_FORMAT' },
          {
            row: 6,
            code: 'EDITION_REPEATED',
            other: { row: 2, title: `${PREFIX}Prvi`, number: 1 },
          },
        ],
      });
      expect(await saved()).toEqual([]);
    });

    it('rule 7: reads JSON as CSV', async () => {
      const json = JSON.stringify([
        {
          izdavac: PUBLISHER,
          serijal: SERIES,
          naslov: `${PREFIX}Svetionik`,
          broj: 12,
          godina: 2024,
          strana: null,
          autori: `${WRITER}:scenario`,
        },
      ]);
      expect(await importFile(Buffer.from(json), 'stripovi.json')).toEqual({
        added: 1,
        changed: 0,
      });
      expect(await saved()).toEqual([
        expect.objectContaining({
          title: `${PREFIX}Svetionik`,
          number: 12,
          year: 2024,
        }),
      ]);
    });
  });

  describe('saving', () => {
    it('rules 2, 11 and 16: adds the comics with their publisher, series, authors and stories', async () => {
      const file = csv(
        line({
          naslov: 'Svetionik',
          broj: '12',
          godina: '2024',
          strana: '96',
          autori: `${WRITER}:scenario|${PREFIX}Damir Lukin:crtež`,
        }),
        line({
          naslov: 'Ostrvo',
          broj: '13',
          autori: `${WRITER.toUpperCase()}:scenario`,
        }),
        line({ izdavac: PUBLISHER.toUpperCase(), naslov: 'Specijal' }),
      );
      const shown = await preview(file);
      expect(shown).toMatchObject({
        added: 3,
        changed: 0,
        unchanged: 0,
        publishers: [{ name: PUBLISHER }],
        series: [{ name: SERIES }],
        authors: [{ name: WRITER }, { name: `${PREFIX}Damir Lukin` }],
      });
      expect(await saved()).toEqual([]);

      await post('/admin/import', file, {
        fingerprint: shown.fingerprint,
      }).expect(200, {
        added: 3,
        changed: 0,
      });
      const comics = await saved();
      expect(comics).toMatchObject([
        {
          slug: 'e2e-import-kapetan-bura-12',
          title: `${PREFIX}Svetionik`,
          number: 12,
          year: 2024,
          pageCount: 96,
          series: { name: SERIES, publisher: { name: PUBLISHER } },
          authors: [
            { role: 'WRITER', author: { name: WRITER } },
            { role: 'ARTIST', author: { name: `${PREFIX}Damir Lukin` } },
          ],
        },
        { title: `${PREFIX}Ostrvo`, authors: [{ author: { name: WRITER } }] },
        { title: `${PREFIX}Specijal`, number: null },
      ]);
      expect(new Set(comics.map(({ workId }) => workId)).size).toBe(3);
      expect(
        await prisma.author.count({ where: { name: { startsWith: PREFIX } } }),
      ).toBe(2);
      expect(
        await prisma.publisher.count({
          where: { name: { startsWith: PREFIX } },
        }),
      ).toBe(1);
    });

    it('rules 12, 13 and 14: changes only what the file says, and never the slug or cover', async () => {
      const old = await addComic('Svetionik', 12);
      const file = csv(
        line({
          naslov: 'Svetionik koji spava',
          broj: '12',
          godina: '2024',
          autori: `${PREFIX}Ana Ras:boja`,
        }),
      );
      const shown = await preview(file);
      expect(shown).toMatchObject({ added: 0, changed: 1, unchanged: 0 });
      expect(shown.rows[0].changes).toEqual([
        {
          field: 'title',
          old: `${PREFIX}Svetionik`,
          new: `${PREFIX}Svetionik koji spava`,
        },
        { field: 'year', old: '2020', new: '2024' },
        {
          field: 'authors',
          old: `${WRITER}:scenario`,
          new: `${PREFIX}Ana Ras:boja`,
        },
      ]);

      await post('/admin/import', file, {
        fingerprint: shown.fingerprint,
      }).expect(200, {
        added: 0,
        changed: 1,
      });
      expect(await saved()).toEqual([
        expect.objectContaining({
          id: old.id,
          slug: old.slug,
          title: `${PREFIX}Svetionik koji spava`,
          year: 2024,
          pageCount: 48,
          coverSource: `${PREFIX}izvor`,
          workId: old.workId,
          authors: [{ role: 'COLORIST', author: { name: `${PREFIX}Ana Ras` } }],
        }),
      ]);
    });

    it('rule 12: importing the same file again changes nothing', async () => {
      const file = csv(
        line({ naslov: 'Svetionik', broj: '12', autori: `${WRITER}:scenario` }),
        line({ naslov: 'Specijal', delo: 'Svetionik' }),
      );
      await importFile(file);
      const before = await saved();

      const again = await preview(file);
      expect(again).toMatchObject({
        added: 0,
        changed: 0,
        unchanged: 2,
        publishers: [],
        series: [],
        authors: [],
        rows: [],
      });
      expect(await importFile(file)).toEqual({ added: 0, changed: 0 });
      expect(await saved()).toEqual(before);
    });

    it('rules 12 and 17: compares new comics with the comics and stories of the catalog', async () => {
      await addComic('Zimski specijal', null);
      await addComic('Svetionik', 12);
      const file = csv(
        line({ naslov: 'Zimski specijal', broj: '30' }),
        line({ naslov: 'Svetionik', broj: '' }),
        line({ naslov: 'Svetionik', broj: '13' }),
        line({ naslov: 'Drugi svetionik', broj: '40', delo: 'svetionik' }),
      );
      expect(await refusal(file)).toEqual({
        errors: [
          {
            row: 2,
            field: 'broj',
            code: 'NUMBER_MISMATCH',
            other: { title: `${PREFIX}Zimski specijal`, number: null },
          },
          {
            row: 3,
            field: 'broj',
            code: 'NUMBER_MISMATCH',
            other: { title: `${PREFIX}Svetionik`, number: 12 },
          },
          {
            row: 4,
            field: 'broj',
            code: 'NUMBER_MISMATCH',
            other: { row: 3, title: `${PREFIX}Svetionik`, number: null },
          },
          { row: 5, field: 'delo', code: 'WORK_AMBIGUOUS' },
        ],
      });
    });

    it('rules 17 and 18: links new comics to stories of the catalog and of the file', async () => {
      const old = await addComic('Svetionik', 12);
      const file = csv(
        line({
          naslov: 'Svetionik, drugo izdanje',
          broj: '40',
          delo: 'SVETIONIK',
        }),
        line({ naslov: 'Ostrvo, drugo izdanje', broj: '41', delo: 'Ostrvo' }),
        line({ naslov: 'Ostrvo', broj: '13' }),
      );
      const shown = await preview(file);
      expect(shown.rows.map(({ work }) => work)).toEqual([
        {
          kind: 'SAME_AS_EDITION',
          title: `${PREFIX}Svetionik`,
          row: null,
          edition: {
            seriesName: SERIES,
            number: 12,
            title: `${PREFIX}Svetionik`,
          },
        },
        {
          kind: 'SAME_AS_ROW',
          title: `${PREFIX}Ostrvo`,
          row: 4,
          edition: null,
        },
        null,
      ]);
      await importFile(file);
      const [, reissue, second, island] = await saved();
      expect(reissue.workId).toBe(old.workId);
      expect(second.workId).toBe(island.workId);
      expect(
        await prisma.work.count({ where: { title: `${PREFIX}Ostrvo` } }),
      ).toBe(1);
    });

    it('rule 4: saves nothing when one comic cannot be saved', async () => {
      const old = await addComic('Svetionik', 12);
      const before = await saved();
      // Rows are saved in file order, so the new ones are there when the last one fails.
      vi.spyOn(EditionWriter.prototype, 'updateEdition').mockRejectedValue(
        new Error('disk full'),
      );
      const file = csv(
        line({
          izdavac: `${PREFIX}Crni mačak`,
          naslov: 'Prvi',
          broj: '1',
          autori: `${PREFIX}Ana Ras:boja`,
        }),
        line({ izdavac: `${PREFIX}Crni mačak`, naslov: 'Drugi', broj: '2' }),
        line({ naslov: 'Svetionik', broj: String(old.number), godina: '2024' }),
      );
      const { fingerprint } = await preview(file);
      await post('/admin/import', file, { fingerprint }).expect(500);

      expect(await saved()).toEqual(before);
      expect(
        await prisma.publisher.count({
          where: { name: { startsWith: PREFIX } },
        }),
      ).toBe(1);
      expect(
        await prisma.author.count({ where: { name: { startsWith: PREFIX } } }),
      ).toBe(1);
    });
  });

  describe('fingerprint', () => {
    it('rule 3: refuses to save when the catalog changed after the preview', async () => {
      const old = await addComic('Svetionik', 12);
      const file = csv(
        line({ naslov: 'Svetionik', broj: '12', godina: '2024' }),
      );
      const { fingerprint } = await preview(file);
      await prisma.edition.update({
        where: { id: old.id },
        data: { pageCount: 50 },
      });
      // The page count is not in the file, but the preview showed it.
      const { body } = await post('/admin/import', file, {
        fingerprint,
      }).expect(409);
      expect(body).toEqual(errors({ code: 'IMPORT_CHANGED' }));
      expect((await saved())[0].year).toBe(2020);
    });

    it('rule 3: refuses another file with the old fingerprint', async () => {
      const { fingerprint } = await preview(
        csv(line({ naslov: 'Prvi', broj: '1' })),
      );
      const other = csv(line({ naslov: 'Prvi', broj: '1', godina: '2024' }));
      await post('/admin/import', other, { fingerprint }).expect(409);
      await post('/admin/import', other).expect(409);
      expect(await saved()).toEqual([]);
    });

    it('rule 2: a file with errors is refused also when saving', async () => {
      const file = csv(line({ naslov: 'Prvi', broj: 'jedan' }));
      const { body } = await post('/admin/import', file, {
        fingerprint: 'x',
      }).expect(400);
      expect(body).toEqual({
        errors: [{ row: 2, field: 'broj', code: 'NUMBER_RANGE' }],
      });
    });
  });

  describe('names', () => {
    it('rule 11: the database decides which names are the same, also for İ', async () => {
      await prisma.author.create({ data: { name: `${PREFIX}İva Ras` } });
      const file = csv(
        line({ naslov: 'Prvi', broj: '1', autori: `${PREFIX}İVA RAS:boja` }),
        line({ naslov: 'Drugi', broj: '2', autori: `${PREFIX}iva ras:boja` }),
      );
      const shown = await preview(file);
      const lowered = await prisma.$queryRaw<{ same: boolean }[]>`
        SELECT lower(${`${PREFIX}İva Ras`}) = lower(${`${PREFIX}iva ras`}) AS "same"`;
      expect(shown.authors).toEqual(
        lowered[0].same
          ? []
          : [{ name: `${PREFIX}iva ras`, similarTo: `${PREFIX}İva Ras` }],
      );
      await post('/admin/import', file, {
        fingerprint: shown.fingerprint,
      }).expect(200);
      const names = await prisma.author.findMany({
        where: { name: { startsWith: PREFIX } },
        select: { name: true },
      });
      expect(names).toHaveLength(lowered[0].same ? 1 : 2);
    });
  });

  describe('other editors', () => {
    it('server: a form saved during a long import fails and saves nothing', async () => {
      const old = await addComic('Svetionik', 12);
      vi.spyOn(EditionWriter.prototype, 'updateEdition').mockImplementation(
        () =>
          new Promise((_, reject) =>
            setTimeout(() => reject(new Error('slow')), 7000),
          ),
      );
      const file = csv(
        line({ naslov: 'Svetionik', broj: String(old.number), godina: '2024' }),
      );
      const { fingerprint } = await preview(file);
      const imported = post('/admin/import', file, { fingerprint }).then(
        ({ status }) => status,
      );
      await new Promise((resolve) => setTimeout(resolve, 500));
      const name = `${PREFIX}Za vreme uvoza`;
      await send(app, 'POST /admin/authors', { cookie, body: { name } }).expect(
        500,
      );

      expect(await imported).toBe(500);
      expect(await prisma.author.count({ where: { name } })).toBe(0);
    }, 20_000);
  });

  describe('speed', () => {
    it('server: imports 1000 new comics in less than 30 seconds', async () => {
      const lines = Array.from({ length: 1000 }, (_, index) =>
        line({
          naslov: `Broj ${index + 1}`,
          broj: String(index + 1),
          godina: '2024',
          autori: `${WRITER}:scenario|${PREFIX}Autor ${index % 50}:crtež`,
        }),
      );
      const file = csv(...lines);
      const started = Date.now();
      expect(await importFile(file)).toEqual({ added: 1000, changed: 0 });
      expect(Date.now() - started).toBeLessThan(30_000);
      expect(
        await prisma.edition.count({ where: { series: { name: SERIES } } }),
      ).toBe(1000);
    }, 60_000);
  });
});
