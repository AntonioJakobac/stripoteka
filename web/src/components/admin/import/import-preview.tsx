import { buttonClass } from '@/components/button-class';
import { comicName, placeWordsFor, workText } from '@/lib/import-texts';
import { countOf, PAGE } from '@/lib/plural';
import type {
  ImportPreview as Preview,
  ImportRow,
} from '@/services/http/admin';
import { focusOnShow } from './focus-on-show';
import { ImportChanges } from './import-changes';
import { ImportNews } from './import-news';
import { ImportRows } from './import-rows';

type Props = {
  fileName: string;
  preview: Preview;
  importing: boolean;
  onConfirm: () => void;
};

const detailsOf = ({ publisherName, year, pageCount, authors }: ImportRow) =>
  [publisherName, year, pageCount !== null && countOf(pageCount, PAGE), authors]
    .filter(Boolean)
    .join(' · ');

export function ImportPreview({
  fileName,
  preview,
  importing,
  onConfirm,
}: Props) {
  const { added, changed, unchanged, rows } = preview;
  const words = placeWordsFor(fileName);
  const list = { label: words.label, nameOf: comicName };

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
            Pregled pre uvoza
          </h2>
          <p className="mt-1 mb-4">
            Fajl: <b>{fileName}</b>
          </p>
          <dl className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
            <Count label="Novi stripovi" count={added} />
            <Count label="Izmenjeni" count={changed} />
            <Count label="Bez izmena" count={unchanged} />
          </dl>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onConfirm}
              disabled={importing}
              className={`${buttonClass} min-h-14 px-8 text-lg`}
            >
              Uvezi
            </button>
            <output
              className={`flex-[1_1_260px] ${importing ? 'font-extrabold' : ''}`}
            >
              {importing
                ? 'Uvozim stripove…'
                : 'Ništa se ne upisuje dok ne klikneš „Uvezi“.'}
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
            Sve iz ovog fajla je već u katalogu.
          </h2>
          <p>
            Fajl: <b>{fileName}</b>
          </p>
        </section>
      )}
      <ImportNews preview={preview} />
      <ImportRows
        {...list}
        title="Delo"
        rows={rows.filter(({ work }) => work)}
        all
        contentOf={({ work }) => work && <p>{workText(work, words)}</p>}
      />
      <ImportRows
        {...list}
        title="Izmenjeni stripovi"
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
        title="Novi stripovi"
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
