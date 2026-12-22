import Link from 'next/link';
import { buttonClass } from '@/components/button-class';
import { EDITION_RECORDS } from '@/lib/admin-records';
import type { ImportResult } from '@/services/http/admin';
import { focusOnShow } from './focus-on-show';

export function ImportDone({ result }: { result: ImportResult }) {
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
        Uvoz je gotov.
      </h2>
      <p className="mb-4">
        Novi stripovi: <b>{result.added}</b>. Izmenjeni: <b>{result.changed}</b>
        .
      </p>
      <Link href={EDITION_RECORDS.listPath} className={buttonClass}>
        Spisak stripova
      </Link>
    </section>
  );
}
