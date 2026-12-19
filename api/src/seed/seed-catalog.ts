import { PrismaService } from '../prisma/prisma.service.js';
import { SeedPublisher } from './catalog.js';

export async function seedCatalog(
  prisma: PrismaService,
  catalog: SeedPublisher[],
) {
  const workIds = await findSavedWorks(prisma, catalog);

  for (const { series: seriesList, ...publisher } of catalog) {
    const { id: publisherId } = await prisma.publisher.upsert({
      where: { slug: publisher.slug },
      create: publisher,
      update: publisher,
    });

    for (const { editions, ...series } of seriesList) {
      const { id: seriesId } = await prisma.series.upsert({
        where: { slug: series.slug },
        create: { ...series, publisherId },
        update: { ...series, publisherId },
      });

      for (const {
        work,
        workDescription,
        authors = [],
        ...edition
      } of editions) {
        const existing = await prisma.edition.findUnique({
          where: { slug: edition.slug },
        });
        if (existing) {
          continue;
        }

        const workId =
          (work ? workIds.get(work) : undefined) ??
          (
            await prisma.work.create({
              data: { title: edition.title, description: workDescription },
            })
          ).id;
        if (work) {
          workIds.set(work, workId);
        }

        const authorRows = [];
        for (const [name, role] of authors) {
          const { id: authorId } = await findOrCreateAuthor(prisma, name);
          authorRows.push({ authorId, role });
        }
        await prisma.edition.create({
          data: {
            ...edition,
            seriesId,
            workId,
            authors: { create: authorRows },
          },
        });
      }
    }
  }
}

/** Without this, adding back a deleted edition would split its story in two. */
async function findSavedWorks(prisma: PrismaService, catalog: SeedPublisher[]) {
  const workBySlug = new Map(
    catalog
      .flatMap(({ series }) => series)
      .flatMap(({ editions }) => editions)
      .flatMap(({ slug, work }) => (work ? [[slug, work] as const] : [])),
  );
  const saved = await prisma.edition.findMany({
    where: { slug: { in: [...workBySlug.keys()] } },
    select: { slug: true, workId: true },
  });
  return new Map(
    saved.map(({ slug, workId }) => [workBySlug.get(slug), workId]),
  );
}

async function findOrCreateAuthor(prisma: PrismaService, name: string) {
  const existing = await prisma.author.findFirst({ where: { name } });
  return existing ?? (await prisma.author.create({ data: { name } }));
}
