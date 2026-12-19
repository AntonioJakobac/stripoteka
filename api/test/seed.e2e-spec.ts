import { AuthorRole } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { SeedEdition, SeedPublisher } from '../src/seed/catalog.js';
import { seedCatalog } from '../src/seed/seed-catalog.js';

const PREFIX = 'e2e-seed-';
const first = `${PREFIX}first`;
const second = `${PREFIX}second`;

const createCatalog = (edition: Partial<SeedEdition>): SeedPublisher[] => [
  {
    slug: `${PREFIX}publisher`,
    name: 'E2E izdavač',
    series: [
      {
        slug: `${PREFIX}series`,
        name: 'E2E serijal',
        editions: [
          { slug: first, title: `${PREFIX}Prvo`, work: 'story', ...edition },
          { slug: second, title: `${PREFIX}Drugo`, work: 'story' },
        ],
      },
    ],
  },
];
const catalog = createCatalog({});

describe('seedCatalog (e2e)', () => {
  const prisma = new PrismaService();

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.edition.deleteMany({ where: { slug } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({ where: { title: { startsWith: PREFIX } } });
    await prisma.author.deleteMany({ where: { name: { startsWith: PREFIX } } });
  }

  beforeEach(removeTestRows);

  afterAll(async () => {
    await removeTestRows();
    await prisma.$disconnect();
  });

  const findEditions = () =>
    prisma.edition.findMany({ where: { slug: { startsWith: PREFIX } } });

  it('adds nothing when it runs again', async () => {
    await seedCatalog(prisma, catalog);
    const before = await findEditions();

    await seedCatalog(prisma, catalog);

    expect(before).toHaveLength(2);
    expect(await findEditions()).toEqual(before);
  });

  it('updates an edition that is already there', async () => {
    const findFirst = () =>
      prisma.edition.findUnique({
        where: { slug: first },
        include: { work: true, authors: { include: { author: true } } },
      });
    await seedCatalog(
      prisma,
      createCatalog({
        year: 2020,
        pageCount: 96,
        workDescription: 'Stari opis.',
        authors: [[`${PREFIX}Vesna`, AuthorRole.WRITER]],
      }),
    );
    const before = await findFirst();

    await seedCatalog(
      prisma,
      createCatalog({
        pageCount: 112,
        workDescription: 'Novi opis.',
        authors: [[`${PREFIX}Damir`, AuthorRole.ARTIST]],
      }),
    );

    const after = await findFirst();
    expect(after).toMatchObject({
      id: before?.id,
      workId: before?.workId,
      year: null,
      pageCount: 112,
      work: { description: 'Novi opis.' },
    });
    expect(
      after?.authors.map(({ author, role }) => [author.name, role]),
    ).toEqual([[`${PREFIX}Damir`, 'ARTIST']]);
  });

  it('splits a story when the editions no longer share it', async () => {
    const workDescription = 'Opis.';
    await seedCatalog(prisma, createCatalog({ workDescription }));

    await seedCatalog(
      prisma,
      createCatalog({ workDescription, work: undefined }),
    );

    const editions = await prisma.edition.findMany({
      where: { slug: { startsWith: PREFIX } },
      select: {
        slug: true,
        work: { select: { title: true, description: true } },
      },
      orderBy: { slug: 'asc' },
    });
    expect(editions).toEqual([
      { slug: first, work: { title: `${PREFIX}Prvo`, description: 'Opis.' } },
      { slug: second, work: { title: `${PREFIX}Drugo`, description: null } },
    ]);
  });

  it.each([first, second])(
    'keeps the story together when %s is added back',
    async (slug) => {
      await seedCatalog(prisma, catalog);
      await prisma.edition.delete({ where: { slug } });

      await seedCatalog(prisma, catalog);

      const workIds = (await findEditions()).map(({ workId }) => workId);
      expect(workIds).toHaveLength(2);
      expect(new Set(workIds).size).toBe(1);
    },
  );
});
