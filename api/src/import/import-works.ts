import { Catalog, Place } from './import-places.js';
import { ImportErrorDto, ImportWorkDto } from './import.dto.js';

/** The story of a new comic: one from the catalog, or a new one, known by the row that names it. */
export type WorkChoice = { id: number } | { row: number; title: string };

type Decision = {
  /** Null for a comic that is already in the catalog, because it keeps its story. */
  work: WorkChoice | null;
  shown: ImportWorkDto | null;
};

/** Like Map.groupBy, which this version of TypeScript does not know yet. */
function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item]);
  }
  return groups;
}

const show = (
  kind: ImportWorkDto['kind'],
  title: string,
  more: Partial<ImportWorkDto> = {},
): ImportWorkDto => ({ kind, title, row: null, edition: null, ...more });

/**
 * Decides about the story of every comic, no matter how the rows are ordered.
 * `wrongRows` have an error in the name of their story, so they do not count.
 */
export function chooseWorks(
  places: Place[],
  { works, key }: Catalog,
  wrongRows: Set<number>,
) {
  const added = places
    .filter(({ edition, source }) => !edition && !wrongRows.has(source.row))
    .map(({ source }) => source);
  const saved = groupBy(works, ({ title }) => key(title));
  /** New comics that get a story of their own, by its title. */
  const own = groupBy(
    added.filter(({ work }) => work === null),
    ({ title }) => key(title),
  );
  /** New comics that name their story. */
  const named = groupBy(
    added.filter(({ work }) => work !== null),
    ({ work }) => key(work ?? ''),
  );

  const errors: ImportErrorDto[] = [...named].flatMap(([title, rows]) => {
    const found =
      (saved.get(title)?.length ?? 0) + (own.get(title)?.length ?? 0);
    return found > 1
      ? rows.map(({ row }) => ({ row, field: 'delo', code: 'WORK_AMBIGUOUS' }))
      : [];
  });

  const decide = ({ source, edition }: Place): Decision => {
    const { row, title, work } = source;
    if (edition) {
      const current = edition.work.title;
      const isOther = work !== null && key(work) !== key(current);
      return { work: null, shown: isOther ? show('KEPT', current) : null };
    }
    if (work === null) {
      return { work: { row, title }, shown: null };
    }
    const [old] = saved.get(key(work)) ?? [];
    if (old) {
      const { id, edition: first } = old;
      const shown = show('SAME_AS_EDITION', old.title, { edition: first });
      return { work: { id }, shown };
    }
    const [first = source] = own.get(key(work)) ?? named.get(key(work)) ?? [];
    const story = { row: first.row, title: first.work ?? first.title };
    return {
      work: story,
      shown:
        first.row === row
          ? show('NEW', story.title)
          : show('SAME_AS_ROW', story.title, { row: first.row }),
    };
  };
  return { errors, decide };
}
