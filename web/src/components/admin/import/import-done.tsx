import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/button-class';
import { EDITION_RECORDS } from '@/lib/admin-records';
import type { ImportResult } from '@/services/http/admin';
import { focusOnShow } from '@/lib/focus-on-show';

export function ImportDone({ result }: { result: ImportResult }) {
  const t = useTranslations('Import');

  return (
    <section
      ref={focusOnShow}
      tabIndex={-1}
      aria-labelledby="import-done"
      className="mt-6 rounded-card border border-line bg-white p-5 shadow-cover outline-none md:p-6"
    >
      <h2
        id="import-done"
        className="mb-1.5 text-2xl leading-tight font-extrabold text-petrol"
      >
        {t('done')}
      </h2>
      <p className="mb-4">
        {t.rich('doneCounts', {
          added: result.added,
          changed: result.changed,
          b: (text) => <b>{text}</b>,
        })}
      </p>
      <Link href={EDITION_RECORDS.listPath} className={buttonClass}>
        {t('toList')}
      </Link>
    </section>
  );
}
