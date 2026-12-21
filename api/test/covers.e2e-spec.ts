import { NestExpressApplication } from '@nestjs/platform-express';
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { CoverFiles } from '../src/covers/cover-files.js';
import { CoversRepository } from '../src/covers/covers.repository.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import {
  accountForm,
  cookieOf,
  errors,
  newAddress,
  send,
  startApp,
} from './account-app.js';
import { jpeg } from './images.js';

const PREFIX = 'e2e-covers-';
const NO_RECORD = 2147483647;
const MAX_BYTES = 10 * 1024 * 1024;

type Fields = Record<string, string>;
type Edition = { id: number; slug: string };
type Cover = { small: string; medium: string; large: string };
type AdminCover = { name: string; source: string; allowed: boolean };

const imageError = (code: string) => errors({ field: 'image', code });
const changed = errors({ code: 'COVER_CHANGED' });

describe('Covers (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let folder: string;
  let cookie: string;
  let visitor: string;
  let seriesId: number;
  let image: Buffer;

  async function removeTestRows() {
    const name = { startsWith: PREFIX };
    await prisma.user.deleteMany({ where: { email: name } });
    await prisma.edition.deleteMany({ where: { title: name } });
    await prisma.work.deleteMany({ where: { title: name } });
    await prisma.series.deleteMany({ where: { name } });
    await prisma.publisher.deleteMany({ where: { name } });
  }

  const signUp = async (key: string) =>
    cookieOf(
      await send(app, 'POST /auth/sign-up', {
        body: accountForm(PREFIX, key),
      }).expect(201),
    );

  beforeAll(async () => {
    folder = await mkdtemp(join(tmpdir(), PREFIX));
    app = await startApp({ COVERS_DIR: folder });
    prisma = app.get(PrismaService);
    await removeTestRows();
    cookie = await signUp('editor');
    visitor = await signUp('reader');
    await prisma.user.update({
      where: { email: accountForm(PREFIX, 'editor').email },
      data: { isEditor: true },
    });
    const name = `${PREFIX}home`;
    const series = await prisma.series.create({
      data: { name, slug: name, publisher: { create: { name, slug: name } } },
    });
    seriesId = series.id;
    image = await jpeg();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await removeTestRows();
    await app.close();
    await rm(folder, { recursive: true, force: true });
  });

  const addEdition = (key: string, workId?: number) =>
    prisma.edition.create({
      data: {
        title: PREFIX + key,
        slug: PREFIX + key,
        series: { connect: { id: seriesId } },
        work: workId
          ? { connect: { id: workId } }
          : { create: { title: PREFIX + key } },
      },
      select: { id: true, slug: true, workId: true },
    });

  /** Sends the form as a browser does; without a file when `file` is null. */
  function put(
    { id }: { id: number },
    fields: Fields = {},
    file: Buffer | null = image,
    session = cookie,
  ) {
    const call = request(app.getHttpServer() as App)
      .put(`/admin/editions/${id}/cover`)
      .set({ 'X-Forwarded-For': newAddress(), Cookie: session });
    for (const [name, value] of Object.entries({
      source: 'Plavi vagon',
      ...fields,
    })) {
      void call.field(name, value);
    }
    return file ? call.attach('image', file, 'korica.jpg') : call;
  }

  const save = async (edition: Edition, fields?: Fields, file?: Buffer) =>
    (await put(edition, fields, file).expect(200)).body as AdminCover;

  const admin = (route: string) =>
    send(app, route.replace(' ', ' /admin/editions/'), { cookie });

  const open = (path: string) => send(app, `GET ${path}`);

  const page = async ({ slug }: Edition) =>
    (await open(`/editions/${slug}`).expect(200)).body as {
      cover: Cover | null;
      otherEditions: { cover: Cover | null }[];
    };

  const formCover = async ({ id }: Edition) =>
    (
      (await admin(`GET ${id}`).expect(200)).body as {
        cover: AdminCover | null;
      }
    ).cover;

  const filesOf = async (name: string) =>
    (await readdir(folder)).filter((file) => file.startsWith(name)).length;

  const allow = { allowed: 'true' };

  it('rule 1: refuses visitors and ordinary users', async () => {
    const edition = await addEdition('rule-1');

    await put(edition, {}, null, 'x=1').expect(401);
    await put(edition, {}, image, visitor).expect(403);

    expect(await formCover(edition)).toBeNull();
  });

  it('rules 13 and 15: a cover with permission is on the comic page', async () => {
    const edition = await addEdition('shown');
    const other = await addEdition('shown-other', edition.workId);

    const { name } = await save(edition, {
      ...allow,
      source: '  Plavi   vagon ',
    });

    const { cover } = await page(edition);
    expect(cover).toEqual({
      small: `/covers/${name}-160.webp`,
      medium: `/covers/${name}-480.webp`,
      large: `/covers/${name}-1200.webp`,
      source: 'Plavi vagon',
      width: 700,
      height: 1000,
    });
    expect((await page(other)).otherEditions).toMatchObject([{ cover }]);

    const { body, headers } = await open(cover!.medium).expect(200);
    expect(headers).toMatchObject({
      'content-type': 'image/webp',
      'cache-control': 'no-cache',
    });
    expect((await sharp(body as Buffer).metadata()).width).toBe(480);
  });

  it.each<Fields>([{}, { allowed: 'false' }])(
    'rule 5: there is no permission unless the form says so: %j',
    async (fields) => {
      const edition = await addEdition(`rule-5-${JSON.stringify(fields)}`);

      expect(await save(edition, fields)).toMatchObject({ allowed: false });
    },
  );

  it.each(['da', '1', 'TRUE', ''])(
    'rule 5: refuses the permission "%s"',
    async (allowed) => {
      await put({ id: NO_RECORD }, { allowed })
        .expect(400)
        .expect(errors({ field: 'allowed', code: 'ALLOWED_INVALID' }));
    },
  );

  it('rule 16: a cover without permission is only for editors', async () => {
    const edition = await addEdition('hidden');
    const { name } = await save(edition, { source: 'Tajni izvor' });

    const { text } = await open(`/editions/${edition.slug}`).expect(200);
    expect(text).toContain('"cover":null');
    expect(text).not.toMatch(new RegExp(`${name}|Tajni`));
    for (const width of [160, 480, 1200]) {
      await open(`/covers/${name}-${width}.webp`).expect(404);
    }

    expect(await formCover(edition)).toEqual({
      name,
      source: 'Tajni izvor',
      allowed: false,
    });
    const { headers } = await admin(`GET ${edition.id}/cover`).expect(200);
    expect(headers).toMatchObject({
      'content-type': 'image/webp',
      'cache-control': 'no-store',
    });
  });

  it('rules 6, 16 and 17: taking the permission back works at once', async () => {
    const edition = await addEdition('taken-back');
    const { name } = await save(edition, allow);
    const path = `/covers/${name}-480.webp`;
    const etag = (await open(path).expect(200)).get('ETag') ?? '';
    const headers = { 'If-None-Match': etag };
    await send(app, `GET ${path}`, { headers }).expect(304);

    const fields = { name, source: 'Vesna Murat' };
    await put(edition, fields, null)
      .expect(200)
      .expect({ name, source: 'Vesna Murat', allowed: false });

    await send(app, `GET ${path}`, { headers }).expect(404);
    expect((await page(edition)).cover).toBeNull();
  });

  it('rule 6: the permission never goes to an image the editor has not seen', async () => {
    const edition = await addEdition('changed');
    const { name } = await save(edition);
    const { name: newName } = await save(edition);

    await put(edition, { ...allow, name }, null)
      .expect(409)
      .expect(changed);
    expect(await formCover(edition)).toMatchObject({
      name: newName,
      allowed: false,
    });

    await admin(`DELETE ${edition.id}/cover`).expect(204);
    await put(edition, { ...allow, name: newName }, null)
      .expect(409)
      .expect(changed);
    expect(await formCover(edition)).toBeNull();
  });

  it('rule 7: removes the image, the source and the permission', async () => {
    const edition = await addEdition('removed');
    const { name } = await save(edition, allow);

    await admin(`DELETE ${edition.id}/cover`).expect(204);
    await admin(`DELETE ${edition.id}/cover`).expect(204);

    expect(await formCover(edition)).toBeNull();
    expect((await page(edition)).cover).toBeNull();
    expect(await filesOf(name)).toBe(0);
    await open(`/covers/${name}-480.webp`).expect(404);
    await admin(`GET ${edition.id}/cover`).expect(404);
  });

  it('rule 11: a new image removes the files of the old one', async () => {
    const edition = await addEdition('replaced');
    const { name } = await save(edition, allow);
    expect(await filesOf(name)).toBe(3);

    const { name: newName } = await save(edition, allow);

    expect(newName).not.toBe(name);
    expect(await filesOf(name)).toBe(0);
    expect(await filesOf(newName)).toBe(3);
  });

  it('rule 11: the files go with the comic, but only when it is deleted', async () => {
    const edition = await addEdition('deleted');
    const { name } = await save(edition, allow);
    const { id: userId } = await prisma.user.findUniqueOrThrow({
      where: { email: accountForm(PREFIX, 'reader').email },
    });
    const rating = { value: 4, userId, workId: edition.workId };
    await prisma.rating.create({ data: rating });

    await admin(`DELETE ${edition.id}`)
      .expect(409)
      .expect(errors({ code: 'WORK_RATED' }));
    expect(await filesOf(name)).toBe(3);

    await prisma.rating.deleteMany({ where: { workId: edition.workId } });
    await admin(`DELETE ${edition.id}`).expect(204);
    expect(await filesOf(name)).toBe(0);
  });

  it('rule 11: a file that cannot be removed does not fail the request', async () => {
    const edition = await addEdition('stuck');
    const { name } = await save(edition, allow);
    // A folder in the place of the file: rm() refuses it.
    const file = join(folder, `${name}-480.webp`);
    await rm(file);
    await mkdir(file);

    await admin(`DELETE ${edition.id}/cover`).expect(204);

    expect(await formCover(edition)).toBeNull();
    await rm(file, { recursive: true });
  });

  it('rule 10: when saving fails, the old cover stays and no new files do', async () => {
    const edition = await addEdition('failed');
    const cover = await save(edition, allow);
    const before = await readdir(folder);
    const files = app.get(CoverFiles);
    const real = files.save.bind(files);
    const saving = vi
      .spyOn(files, 'save')
      .mockImplementation(async (name, images) => {
        await real(name, images);
        throw new Error('The disk is full');
      });

    await put(edition).expect(500);
    saving.mockRestore();
    await put(edition, {}, Buffer.from('broken')).expect(400);

    expect(await formCover(edition)).toEqual(cover);
    expect((await readdir(folder)).toSorted()).toEqual(before.toSorted());
  });

  it('rule 10: when one file fails, nothing is written after the cleaning starts', async () => {
    const files = app.get(CoverFiles);
    const name = 'half-written';
    // A folder in the place of the small file: writeFile() refuses it at once.
    const small = join(folder, `${name}-160.webp`);
    await mkdir(small);
    const large = Buffer.alloc(MAX_BYTES);

    await expect(
      files.save(name, { small: image, medium: large, large }),
    ).rejects.toMatchObject({ code: 'EISDIR' });

    for (const width of [480, 1200]) {
      const { size } = await stat(join(folder, `${name}-${width}.webp`));
      expect(size).toBe(MAX_BYTES);
    }
    await rm(small, { recursive: true });
    await files.remove(name);
    expect(await filesOf(name)).toBe(0);
  });

  it.each([
    ['answers', 1],
    ['is still gone', 2],
  ])(
    'rule 10: a cover saved just before the connection was lost keeps its files, when the database %s',
    async (_, failures) => {
      const edition = await addEdition(`lost-${failures}`);
      const repository = app.get(CoversRepository);
      const real = repository.replace.bind(repository);
      const lost = new Error('Connection lost');
      const replacing = vi
        .spyOn(repository, 'replace')
        .mockImplementation(async (id, data) => {
          await real(id, data);
          if (failures === 2) {
            vi.spyOn(repository, 'findByEdition').mockRejectedValueOnce(lost);
          }
          throw lost;
        });

      await put(edition, allow).expect(500);
      replacing.mockRestore();

      const cover = await formCover(edition);
      expect(await filesOf(cover!.name)).toBe(3);
      await admin(`GET ${edition.id}/cover`).expect(200);
    },
  );

  it('rule 12: of two images at once, one whole cover stays', async () => {
    const edition = await addEdition('together');

    const covers = await Promise.all([
      save(edition, { ...allow, source: 'Prvi' }),
      save(edition, { source: 'Drugi' }),
    ]);

    const saved = await formCover(edition);
    expect(covers).toContainEqual(saved);
    const [left, right] = await Promise.all(
      covers.map(({ name }) => filesOf(name)),
    );
    expect(left + right).toBe(3);
    expect(await filesOf(saved!.name)).toBe(3);
  });

  it('rule 3: takes exactly 10 MB and refuses one byte more', async () => {
    const edition = await addEdition('big');
    // Bytes after the end of a JPEG are ignored.
    const file = Buffer.concat([image, Buffer.alloc(MAX_BYTES - image.length)]);

    await put(edition, {}, file).expect(200);
    await put(edition, {}, Buffer.concat([file, Buffer.alloc(1)]))
      .expect(400)
      .expect(imageError('IMAGE_TOO_BIG'));
  });

  it('rule 3: the image is refused with its code', async () => {
    const edition = await addEdition('refused');

    await put(edition, {}, null)
      .expect(400)
      .expect(imageError('IMAGE_REQUIRED'));
    await put(edition, {}, Buffer.from('GIF89a'))
      .expect(400)
      .expect(imageError('IMAGE_INVALID'));
    await put(edition, {}, await jpeg({ height: 999 }))
      .expect(400)
      .expect(imageError('IMAGE_SIZE'));
  });

  it.each([
    ['', 'SOURCE_LENGTH'],
    ['   ', 'SOURCE_LENGTH'],
    ['a'.repeat(201), 'SOURCE_LENGTH'],
    ['Плави вагон', 'LATIN_ONLY'],
  ])('rule 4: refuses the source "%s"', async (source, code) => {
    await put({ id: NO_RECORD }, { source })
      .expect(400)
      .expect(errors({ field: 'source', code }));
  });

  it('a comic that does not exist is 404 on every route', async () => {
    await put({ id: NO_RECORD }).expect(404);
    await put({ id: NO_RECORD }, { name: 'x' }, null).expect(404);
    await admin(`GET ${NO_RECORD}/cover`).expect(404);
    await admin(`DELETE ${NO_RECORD}/cover`).expect(404);
  });

  it('a wrong request is 400, not 500', async () => {
    const { id } = await addEdition('wrong');
    const route = `PUT /admin/editions/${id}/cover`;

    await send(app, route, { cookie, body: { source: 'x' } })
      .expect(400)
      .expect(imageError('IMAGE_REQUIRED'));
    await put({ id }).attach('image', image, 'druga.jpg').expect(400);
    await put({ id }, {}, null).attach('other', image, 'x.jpg').expect(400);
    const headers = { 'Content-Type': 'multipart/form-data' };
    await send(app, route, { cookie, headers, body: 'x' }).expect(400);
  });

  it.each([
    '..%2F..%2Fpackage.json',
    '%2e%2e',
    '%00',
    'package.json',
    'x-480.webp',
  ])('opens nothing else from the disk: %s', async (name) => {
    await writeFile(join(folder, 'package.json'), '{}');
    await open(`/covers/${name}`).expect(404);
  });

  it('rule 14: a file that is gone from the disk is 404', async () => {
    const edition = await addEdition('gone');
    const { name } = await save(edition, allow);
    await rm(join(folder, `${name}-480.webp`));

    await open(`/covers/${name}-480.webp`).expect(404);
    await admin(`GET ${edition.id}/cover`).expect(404);
  });
});
