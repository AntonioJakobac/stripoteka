import '../load-env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { assertLocalDatabase } from './assert-local-database.js';
import { catalog } from './catalog.js';

assertLocalDatabase(process.env);

const prisma = new PrismaService();
const workIds = new Map<string, number>();

async function findOrCreateAuthor(name: string) {
  const existing = await prisma.author.findFirst({ where: { name } });
  return existing ?? (await prisma.author.create({ data: { name } }));
}

try {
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
        const workId =
          existing?.workId ??
          (work ? workIds.get(work) : undefined) ??
          (
            await prisma.work.create({
              data: { title: edition.title, description: workDescription },
            })
          ).id;
        if (work) {
          workIds.set(work, workId);
        }
        if (existing) {
          continue;
        }

        const authorRows = [];
        for (const [name, role] of authors) {
          const { id: authorId } = await findOrCreateAuthor(name);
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
  console.log(`Editions in the catalog: ${await prisma.edition.count()}`);
} finally {
  await prisma.$disconnect();
}
