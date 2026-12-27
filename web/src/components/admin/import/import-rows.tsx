import { useTranslations } from 'next-intl';
import { type ReactNode, useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { whiteButtonClass } from '@/components/button-class';
import type { FilePlace } from '@/lib/import-texts';
import type { ImportRow } from '@/services/http/admin';
import { PlaceTag } from './place-tag';

const STEP = 100;

type Props = {
  title: string;
  place: FilePlace;
  rows: ImportRow[];
  /** Shows a long list whole. */
  all?: boolean;
  nameOf: (row: ImportRow) => string;
  contentOf: (row: ImportRow) => ReactNode;
};

/** One list of comics in the preview. Nothing when it is empty. */
export function ImportRows({
  title,
  place,
  rows,
  all = false,
  nameOf,
  contentOf,
}: Props) {
  const t = useTranslations('Import');
  const titleId = useId();
  const [limit, setLimit] = useState(STEP);
  const list = useRef<HTMLUListElement>(null);

  // The button moves down or disappears, so the focus goes to the first of the new ones.
  const showMore = () => {
    flushSync(() => setLimit(limit + STEP));
    list.current?.querySelectorAll<HTMLElement>(':scope > li')[limit]?.focus();
  };

  if (rows.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby={titleId} className="mt-8">
      <h2 id={titleId} className="mb-3 text-2xl leading-tight font-extrabold">
        {title}
      </h2>
      <ul
        ref={list}
        className="overflow-clip rounded-card border border-line bg-white"
      >
        {(all ? rows : rows.slice(0, limit)).map((row) => (
          <li
            key={row.row}
            tabIndex={-1}
            className="border-line px-5 py-3 outline-none not-last:border-b"
          >
            <p>
              <PlaceTag>{t(`${place}.label`, { row: row.row })}</PlaceTag>
              <b>{nameOf(row)}</b>
            </p>
            {contentOf(row)}
          </li>
        ))}
      </ul>
      {!all && rows.length > limit && (
        <button
          type="button"
          onClick={showMore}
          className={`${whiteButtonClass} mt-4`}
        >
          {t('showMore')}
        </button>
      )}
    </section>
  );
}
