import { PrismaService } from '../prisma/prisma.service.js';
import { fillSearchText } from '../search/fill-search-text.js';
import { SeedPublisher } from './catalog.js';

// Prisma skips missing fields, so a value removed from the catalog must be set to null.
const emptyPublisher = { website: null, description: null };
const emptySeries = { description: null, finished: false };
const emptyEdition = { number: null, year: null, pageCount: null };

/** Adds what is missing and updates what is already there, but deletes nothing. */
export async function seedCatalog(
  prisma: PrismaService,
  catalog: SeedPublisher[],
) {
  await assertNamesAreFree(prisma, catalog);
  const savedWorkIds = await findSavedWorks(prisma, catalog);
  const workIds = new Map<string, number>();

  for (const { series: seriesList, ...publisher } of catalog) {
    const { id: publisherId } = await prisma.publisher.upsert({
      where: { slug: publisher.slug },
      create: publisher,
      update: { ...emptyPublisher, ...publisher },
    });

    for (const { editions, ...series } of seriesList) {
      const { id: seriesId } = await prisma.series.upsert({
        where: { slug: series.slug },
        create: { ...series, publisherId },
        update: { ...emptySeries, ...series, publisherId },
      });

      for (const {
        work,
        workDescription = null,
        authors = [],
        ...edition
      } of editions) {
        const workKey = work ?? edition.slug;
        let workId = workIds.get(workKey);
        if (workId === undefined) {
          const data = { title: edition.title, description: workDescription };
          const savedId = savedWorkIds.get(workKey);
          // Editions that used to share a story may be two stories now.
          const isTaken = [...workIds.values()].some((id) => id === savedId);
          ({ id: workId } =
            savedId && !isTaken
              ? await prisma.work.update({ where: { id: savedId }, data })
              : await prisma.work.create({ data }));
          workIds.set(workKey, workId);
        }

        const authorRows = [];
        for (const [name, role] of authors) {
          const { id: authorId } = await findOrCreateAuthor(prisma, name);
          authorRows.push({ authorId, role });
        }
        await prisma.edition.upsert({
          where: { slug: edition.slug },
          create: {
            ...edition,
            seriesId,
            workId,
            authors: { create: authorRows },
          },
          update: {
            ...emptyEdition,
            ...edition,
            seriesId,
            workId,
            authors: { deleteMany: {}, create: authorRows },
          },
        });
      }
    }
  }
  await fillSearchText(prisma);
}

/** An editor may have used a name from the catalog. Stops before anything is written. */
async function assertNamesAreFree(
  prisma: PrismaService,
  catalog: SeedPublisher[],
) {
  const publishers = await prisma.publisher.findMany({
    select: {
      slug: true,
      name: true,
      series: {
        select: {
          slug: true,
          name: true,
          editions: { select: { slug: true, title: true, number: true } },
        },
      },
    },
  });
  const allSeries = publishers.flatMap(({ series }) => series);
  for (const publisher of catalog) {
    assertNameIsFree(publisher, publishers);
    const saved = publishers.find(({ slug }) => slug === publisher.slug);
    for (const series of publisher.series) {
      assertNameIsFree(series, saved?.series ?? []);
      // An editor may have moved it to another publisher.
      const savedSeries = allSeries.find(({ slug }) => slug === series.slug);
      for (const edition of series.editions) {
        assertNameIsFree(
          asNamed(edition),
          savedSeries?.editions.map(asNamed) ?? [],
        );
      }
    }
  }
}

type Named = { slug: string; name: string };

/** In one series, an edition is known by its number, or by its title without one. */
const asNamed = (edition: {
  slug: string;
  title: string;
  number?: number | null;
}): Named => ({
  slug: edition.slug,
  name: edition.number == null ? edition.title : `#${edition.number}`,
});

function assertNameIsFree({ slug, name }: Named, saved: Named[]) {
  const holder = saved.find(
    (row) => row.slug !== slug && row.name.toLowerCase() === name.toLowerCase(),
  );
  if (holder) {
    throw new Error(
      `"${name}" is already in the database under the address "${holder.slug}". Rename or delete it, then run the seed again.`,
    );
  }
}

/** Without this, adding back a deleted edition would split its story in two. */
async function findSavedWorks(prisma: PrismaService, catalog: SeedPublisher[]) {
  const workKeys = new Map(
    catalog
      .flatMap(({ series }) => series)
      .flatMap(({ editions }) => editions)
      .map(({ slug, work }) => [slug, work ?? slug]),
  );
  const saved = await prisma.edition.findMany({
    where: { slug: { in: [...workKeys.keys()] } },
    select: { slug: true, workId: true },
  });
  return new Map(saved.map(({ slug, workId }) => [workKeys.get(slug), workId]));
}

async function findOrCreateAuthor(prisma: PrismaService, name: string) {
  const existing = await prisma.author.findFirst({
    where: { name: { equals: name, mode: 'insensitive' } },
  });
  return existing ?? (await prisma.author.create({ data: { name } }));
}
