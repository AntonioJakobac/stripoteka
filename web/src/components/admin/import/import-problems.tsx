import { useTranslations } from 'next-intl';
import type { ImportProblem } from '@/lib/import-problems';
import { placeIn } from '@/lib/import-texts';
import { focusOnShow } from '@/lib/focus-on-show';
import { PlaceTag } from './place-tag';

const SHOWN = 100;

type Props = { fileName: string; problems: ImportProblem[] };

/** Everything that is wrong with the file, instead of a preview. */
export function ImportProblems({ fileName, problems }: Props) {
  const t = useTranslations('ImportProblems');
  const places = useTranslations('Import');
  const place = placeIn(fileName);
  const count =
    problems.length > SHOWN
      ? t('countOfShown', { count: problems.length, shown: SHOWN })
      : t('count', { count: problems.length });
  const shown = problems.slice(0, SHOWN);

  if (problems.some(({ isWholeFile }) => isWholeFile)) {
    return (
      <section
        ref={focusOnShow}
        tabIndex={-1}
        aria-label={t('title')}
        className="mt-6 rounded-row border-2 border-red bg-white px-5 py-3 outline-none"
      >
        {problems.length > SHOWN && <p className="mb-1 font-bold">{count}</p>}
        <ul className="grid gap-1 font-bold text-red">
          {shown.map(({ row, text }, index) => (
            <li key={index}>
              {row === undefined
                ? text
                : places(`${place}.problem`, { row, problem: text })}
            </li>
          ))}
        </ul>
        <p className="mt-2">{t('wholeFile')}</p>
      </section>
    );
  }

  return (
    <section aria-labelledby="import-problems" className="mt-8">
      <h2
        id="import-problems"
        ref={focusOnShow}
        tabIndex={-1}
        className="mb-1.5 text-2xl leading-tight font-extrabold text-red outline-none"
      >
        {t('title')}
      </h2>
      <p className="mb-4 max-w-[70ch]">
        <b>{count}</b> {t('text')}
      </p>
      <ul className="overflow-clip rounded-card border-2 border-red bg-white">
        {shown.map(({ row, column, text }, index) => (
          <li
            key={index}
            className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-line px-5 py-3 not-last:border-b"
          >
            <span className="min-w-[190px] max-w-full">
              {row !== undefined && (
                <PlaceTag>{places(`${place}.label`, { row })}</PlaceTag>
              )}
              {column && (
                <code className="inline-block max-w-full rounded-control border border-field bg-paper px-2.5 font-spine text-base leading-6 font-extrabold">
                  <span className="sr-only">{t('column')} </span>
                  {column}
                </code>
              )}
            </span>
            <span className="min-w-0 flex-[1_1_300px] font-bold text-red">
              {text}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
