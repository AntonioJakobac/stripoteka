import { editionSlug } from '../editions/edition-slug.js';
import { EditionWriter } from '../editions/edition-writer.js';
import { PlannedRow } from './import-plan.js';

/** Saves the rows in the order of the file, because the newest comics are shown first. */
export class ImportSaver {
  private readonly publisherIds = new Map<string, number>();
  private readonly series = new Map<string, { id: number; name: string }>();
  /** New stories, by the row that names them. */
  private readonly workIds = new Map<number, number>();

  constructor(private readonly writer: EditionWriter) {}

  async save(rows: PlannedRow[]) {
    for (const row of rows) {
      if (row.shown.kind === 'NEW') {
        await this.add(row);
      } else if (row.shown.kind === 'CHANGED') {
        await this.change(row);
      }
    }
  }

  private async change({ edition, shown, authors }: PlannedRow) {
    if (edition) {
      const { title, number, year, pageCount } = shown;
      const { id, seriesId, work } = edition;
      await this.writer.updateEdition(
        id,
        { title, number, year, pageCount, seriesId, workId: work.id },
        authors,
      );
    }
  }

  private async add(row: PlannedRow) {
    const { title, number, year, pageCount } = row.shown;
    const series = await madeOnce(this.series, row.seriesKey, () =>
      this.findSeries(row),
    );
    const workId = await this.findWork(row);
    await this.writer.addEdition(
      { title, number, year, pageCount, seriesId: series.id, workId },
      editionSlug(series.name, row.source),
      row.authors,
    );
  }

  private async findSeries({
    source,
    seriesId,
    publisherId,
    publisherKey,
  }: PlannedRow) {
    const saved = seriesId && (await this.writer.findSeries(seriesId));
    return (
      saved ||
      this.writer.addSeries({
        name: source.series,
        publisherId:
          publisherId ??
          (await madeOnce(
            this.publisherIds,
            publisherKey,
            async () => (await this.writer.addPublisher(source.publisher)).id,
          )),
      })
    );
  }

  private async findWork({ work }: PlannedRow) {
    if (!work) {
      throw new Error('A new comic has no story');
    }
    if ('id' in work) {
      return work.id;
    }
    const data = { title: work.title, year: null, description: null };
    return madeOnce(
      this.workIds,
      work.row,
      async () => (await this.writer.addWork(data)).id,
    );
  }
}

async function madeOnce<K, T>(made: Map<K, T>, key: K, make: () => Promise<T>) {
  const value = made.get(key) ?? (await make());
  made.set(key, value);
  return value;
}
