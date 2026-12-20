import type { FormValues } from '@/hooks/forms/use-form';
import type { AdminEdition } from '@/services/http/admin';

/** The value of „+ Novi serijal…“ and „+ Novi izdavač…“ in their lists. */
export const NEW = 'new';

/** Leaves out empty fields, because those count as not touched. */
const filled = (values: Record<string, string | number | null>): FormValues =>
  Object.fromEntries(
    Object.entries(values).flatMap(([name, value]) =>
      value === null || value === '' ? [] : [[name, String(value)]],
    ),
  );

const sharedValues = ({ series, year, pageCount, authors }: AdminEdition) => ({
  'series.id': series.id,
  year,
  pageCount,
  ...Object.fromEntries(
    authors.flatMap(({ name, role }, index) => [
      [`authors.${index}.name`, name],
      [`authors.${index}.role`, role],
    ]),
  ),
});

export const EMPTY_VALUES: FormValues = { 'work.kind': 'new' };

/** The form for changing an edition starts with its story. */
export const valuesOf = (edition: AdminEdition) =>
  filled({
    ...sharedValues(edition),
    title: edition.title,
    number: edition.number,
    'work.kind': 'current',
    'work.current.title': edition.work.title,
    'work.current.year': edition.work.year,
    'work.current.description': edition.work.description,
  });

/** What stays in the form for the next issue. */
export const valuesAfter = (edition: AdminEdition) =>
  filled({
    ...sharedValues(edition),
    number: (edition.number ?? 0) + 1,
    'work.kind': 'new',
  });

/** Empty is null, and anything that is not a whole number is NaN, which the schema refuses. */
export function numberIn(text = '') {
  const digits = text.trim();
  if (digits === '') {
    return null;
  }
  return /^\d+$/.test(digits) ? Number(digits) : NaN;
}

const choiceIn = (text: string | undefined) => ({
  kind: 'existing',
  id: Number(text),
});

function seriesIn(values: FormValues) {
  if (values['series.id'] !== NEW) {
    return choiceIn(values['series.id']);
  }
  const publisherId = values['series.publisher.id'];
  return {
    kind: 'new',
    name: values['series.name'] ?? '',
    publisher:
      publisherId === NEW
        ? { kind: 'new', name: values['series.publisher.name'] ?? '' }
        : choiceIn(publisherId),
  };
}

function workIn(values: FormValues, currentId?: number) {
  const kind = values['work.kind'];
  if (kind === 'existing') {
    return choiceIn(values['work.id']);
  }
  return {
    kind,
    id: currentId,
    title: values[`work.${kind}.title`] ?? '',
    year: numberIn(values[`work.${kind}.year`]),
    description: values[`work.${kind}.description`],
  };
}

/** Empty rows stay, because the server counts them when it says which row is wrong. */
function authorsIn(values: FormValues) {
  const rows: Record<string, string | null>[] = [];
  for (const [name, value] of Object.entries(values)) {
    const [, index, part] = /^authors\.(\d+)\.(name|role)$/.exec(name) ?? [];
    if (index) {
      rows[Number(index)] = { ...rows[Number(index)], [part]: value || null };
    }
  }
  return Array.from(rows, (row) => row ?? {});
}

/** The texts of the form as the server expects them. `workId` is the story that the edition has now. */
export const editionIn = (values: FormValues, workId?: number) => ({
  title: values.title ?? '',
  number: numberIn(values.number),
  year: numberIn(values.year),
  pageCount: numberIn(values.pageCount),
  series: seriesIn(values),
  authors: authorsIn(values),
  work: workIn(values, workId),
});
