import type { ImportRow } from '@/services/http/admin';

type Change = ImportRow['changes'][number];

const FIELDS: Record<Change['field'], string> = {
  title: 'Naslov',
  year: 'Godina',
  pageCount: 'Broj strana',
  authors: 'Autori',
};

/** The old and the new value of every field that the file changes. */
export function ImportChanges({ changes }: { changes: Change[] }) {
  return (
    <dl className="mt-2.5 grid gap-2">
      {changes.map(({ field, old, new: next }) => (
        <div
          key={field}
          className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"
        >
          <dt className="flex-[0_0_120px] font-extrabold">{FIELDS[field]}</dt>
          <dd className="min-w-0 flex-[1_1_260px]">
            <del className={`decoration-2 ${old === null ? 'italic' : ''}`}>
              <span className="sr-only">staro: </span>
              {old ?? 'prazno'}
            </del>{' '}
            <span aria-hidden="true" className="px-1 font-extrabold">
              →
            </span>{' '}
            <ins className="rounded-md bg-sand box-decoration-clone px-1.5 font-extrabold no-underline">
              <span className="sr-only">novo: </span>
              {next}
            </ins>
          </dd>
        </div>
      ))}
    </dl>
  );
}
