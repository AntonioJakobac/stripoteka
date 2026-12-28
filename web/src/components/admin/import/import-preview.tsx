import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/button-class';
import { comicName, placeIn, workText } from '@/lib/import-texts';
import type {
  ImportPreview as Preview,
  ImportRow,
} from '@/services/http/admin';
import { focusOnShow } from '@/lib/focus-on-show';
import { ImportChanges } from './import-changes';
import { ImportNews } from './import-news';
import { ImportRows } from './import-rows';

type Props = {
  fileName: string;
  preview: Preview;
  importing: boolean;
  onConfirm: () => void;
};

export function ImportPreview({
  fileName,
  preview,
  importing,
  onConfirm,
}: Props) {
  const { added, changed, unchanged, rows } = preview;
  const t = useTranslations('Import');
  const work = useTranslations('WorkChoice');
  const place = placeIn(fileName);
  const list = { place, nameOf: comicName };
  const file = t.rich('file', {
    name: fileName,
    b: (text) => <b>{text}</b>,
  });

  const detailsOf = ({ publisherName, year, pageCount, authors }: ImportRow) =>
    [
      publisherName,
      year,
      pageCount !== null && t('pageCount', { count: pageCount }),
      authors,
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <>
      {added + changed > 0 ? (
        <section
          aria-labelledby="import-preview"
          className="mt-8 rounded-card border border-line bg-sand p-5 shadow-cover md:p-6"
        >
          <h2
            id="import-preview"
            ref={focusOnShow}
            tabIndex={-1}
            className="text-2xl leading-tight font-extrabold outline-none"
          >
            {t('preview')}
          </h2>
          <p className="mt-1 mb-4">{file}</p>
          <dl className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            <Count label={t('addedCount')} count={added} />
            <Count label={t('changedCount')} count={changed} />
            <Count label={t('unchangedCount')} count={unchanged} />
          </dl>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onConfirm}
              disabled={importing}
              className={`${buttonClass} min-h-14 px-8 text-lg`}
            >
              {t('confirm')}
            </button>
            <output
              className={`flex-[1_1_260px] ${importing ? 'font-extrabold' : ''}`}
            >
              {importing ? t('importing') : t('confirmHint')}
            </output>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="import-nothing"
          className="mt-8 rounded-card border border-line bg-white p-5 shadow-cover md:p-6"
        >
          <h2
            id="import-nothing"
            ref={focusOnShow}
            tabIndex={-1}
            className="mb-1 text-2xl leading-tight font-extrabold outline-none"
          >
            {t('nothing')}
          </h2>
          <p>{file}</p>
        </section>
      )}
      <ImportNews preview={preview} />
      <ImportRows
        {...list}
        title={work('title')}
        rows={rows.filter(({ work }) => work)}
        all
        contentOf={(row) => row.work && <p>{workText(row.work, place, t)}</p>}
      />
      <ImportRows
        {...list}
        title={t('changed')}
        rows={rows.filter(({ kind }) => kind === 'CHANGED')}
        contentOf={({ publisherName, changes }) => (
          <>
            <p className="text-[15px]">{publisherName}</p>
            <ImportChanges changes={changes} />
          </>
        )}
      />
      <ImportRows
        {...list}
        title={t('added')}
        rows={rows.filter(({ kind }) => kind === 'NEW')}
        contentOf={(row) => <p className="text-[15px]">{detailsOf(row)}</p>}
      />
    </>
  );
}

function Count({ label, count }: { label: string; count: number }) {
  return (
    <div className="rounded-row border border-line bg-white px-4.5 py-3">
      <dt className="font-extrabold">{label}</dt>
      <dd className="text-4xl leading-[1.1] font-extrabold tabular-nums">
        {count}
      </dd>
    </div>
  );
}
