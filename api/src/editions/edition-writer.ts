import { EditionForm, SeriesForm } from '@stripoteka/schemas';
import { freeSlug } from '../common/free-slug.js';
import { searchTextOf } from '../common/search-text.js';
import { Prisma } from '../generated/prisma/client.js';
import { addPublisher } from '../publishers/admin-publishers.repository.js';
import { addSeries } from '../series/admin-series.repository.js';

export type EditionData = Pick<
  EditionForm,
  'title' | 'number' | 'year' | 'pageCount'
> & { seriesId: number; workId: number };

type WorkData = {
  title: string;
  year: number | null;
  description: string | null;
};
type Authors = EditionForm['authors'];

const withSearchText = <T extends { title: string }>(data: T) => ({
  ...data,
  searchText: searchTextOf(data.title),
});

/** The queries of one catalog transaction: either all of them are saved or none. */
export class EditionWriter {
  constructor(private readonly transaction: Prisma.TransactionClient) {}

  addPublisher(name: string) {
    const empty = { website: null, description: null };
    return addPublisher(this.transaction, { name, ...empty });
  }

  addSeries(form: Pick<SeriesForm, 'name' | 'publisherId'>) {
    const empty = { altNames: [], description: null, finished: false };
    return addSeries(this.transaction, { ...form, ...empty });
  }

  findSeries(id: number) {
    return this.transaction.series.findUnique({
      where: { id },
      select: { id: true, name: true },
    });
  }

  /** Another edition with the same number, or with the same title when there is no number. */
  async findSame(
    { seriesId, number, title }: EditionData,
    exceptId: number | null,
  ) {
    const same =
      number === null
        ? Prisma.sql`"number" IS NULL AND lower("title") = lower(${title})`
        : Prisma.sql`"number" = ${number}`;
    const [edition] = await this.transaction.$queryRaw<{ slug: string }[]>`
      SELECT "slug" FROM "Edition"
      WHERE "seriesId" = ${seriesId}
        AND "id" IS DISTINCT FROM ${exceptId}::int
        AND ${same}`;
    return edition ?? null;
  }

  findEdition(id: number) {
    return this.transaction.edition.findUnique({
      where: { id },
      select: { workId: true },
    });
  }

  async addEdition(data: EditionData, slug: string, authors: Authors) {
    const similar = await this.transaction.edition.findMany({
      where: { slug: { startsWith: slug } },
      select: { slug: true },
    });
    const create = await this.authorRows(authors);
    return this.transaction.edition.create({
      data: {
        ...withSearchText(data),
        slug: freeSlug(slug, similar),
        authors: { create },
      },
      select: { id: true },
    });
  }

  async updateEdition(id: number, data: EditionData, authors: Authors) {
    const create = await this.authorRows(authors);
    await this.transaction.edition.update({
      where: { id },
      data: { ...withSearchText(data), authors: { deleteMany: {}, create } },
    });
  }

  deleteEdition(id: number) {
    return this.transaction.edition.delete({
      where: { id },
      select: { workId: true, coverName: true },
    });
  }

  findWork(id: number) {
    return this.transaction.work.findUnique({
      where: { id },
      select: { id: true },
    });
  }

  addWork(data: WorkData) {
    return this.transaction.work.create({
      data: withSearchText(data),
      select: { id: true },
    });
  }

  async updateWork(id: number, data: WorkData) {
    await this.transaction.work.update({
      where: { id },
      data: withSearchText(data),
    });
  }

  /** The database refuses when the work has ratings. */
  async deleteWorkWithoutEditions(id: number) {
    await this.transaction.work.deleteMany({
      where: { id, editions: { none: {} } },
    });
  }

  private async authorRows(authors: Authors) {
    const rows: { authorId: number; role: Authors[number]['role'] }[] = [];
    for (const { name, role } of authors) {
      // Prisma would compare with ILIKE, where % and _ in a name match anything.
      const [saved] = await this.transaction.$queryRaw<{ id: number }[]>`
        SELECT "id" FROM "Author" WHERE lower("name") = lower(${name})`;
      const { id } =
        saved ??
        (await this.transaction.author.create({
          data: { name, searchText: searchTextOf(name) },
        }));
      // The database sees a few letters as the same when JavaScript does not, like İ and I.
      if (!rows.some((row) => row.authorId === id && row.role === role)) {
        rows.push({ authorId: id, role });
      }
    }
    return rows;
  }
}
