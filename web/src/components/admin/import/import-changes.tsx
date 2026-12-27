import { useTranslations } from 'next-intl';
import type { ImportRow } from '@/services/http/admin';

type Change = ImportRow['changes'][number];

/** The old and the new value of every field that the file changes. */
export function ImportChanges({ changes }: { changes: Change[] }) {
  const t = useTranslations('Import');
  const fields = useTranslations('RecordFields');
  const common = useTranslations('Common');

  return (
    <dl className="mt-2.5 grid gap-2">
      {changes.map(({ field, old, new: next }) => (
        <div
          key={field}
          className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5"
        >
          <dt className="flex-[0_0_120px] font-extrabold">
            {field === 'year' ? common('yearLabel') : fields(field)}
          </dt>
          <dd className="min-w-0 flex-[1_1_260px]">
            <del className={`decoration-2 ${old === null ? 'italic' : ''}`}>
              <span className="sr-only">{t('old')} </span>
              {old ?? t('emptyValue')}
            </del>{' '}
            <span aria-hidden="true" className="px-1 font-extrabold">
              →
            </span>{' '}
            <ins className="rounded-md bg-sand box-decoration-clone px-1.5 font-extrabold no-underline">
              <span className="sr-only">{t('new')} </span>
              {next}
            </ins>
          </dd>
        </div>
      ))}
    </dl>
  );
}
