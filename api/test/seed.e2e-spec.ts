import { PrismaService } from '../src/prisma/prisma.service.js';
import { SeedPublisher } from '../src/seed/catalog.js';
import { seedCatalog } from '../src/seed/seed-catalog.js';

const PREFIX = 'e2e-seed-';
const first = `${PREFIX}first`;
const second = `${PREFIX}second`;

const catalog: SeedPublisher[] = [
  {
    slug: `${PREFIX}publisher`,
    name: 'E2E izdavač',
    series: [
      {
        slug: `${PREFIX}series`,
        name: 'E2E serijal',
        editions: [
          { slug: first, title: `${PREFIX}Prvo`, work: 'story' },
          { slug: second, title: `${PREFIX}Drugo`, work: 'story' },
        ],
      },
    ],
  },
];

describe('seedCatalog (e2e)', () => {
  const prisma = new PrismaService();

  async function removeTestRows() {
    const slug = { startsWith: PREFIX };
    await prisma.edition.deleteMany({ where: { slug } });
    await prisma.series.deleteMany({ where: { slug } });
    await prisma.publisher.deleteMany({ where: { slug } });
    await prisma.work.deleteMany({ where: { title: { startsWith: PREFIX } } });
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
