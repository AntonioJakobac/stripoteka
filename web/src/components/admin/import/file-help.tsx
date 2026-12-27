import { useTranslations } from 'next-intl';
import { ArrowIcon } from '@/components/arrow-icon';
import { whiteButtonClass } from '@/components/button-class';
import { EXAMPLES } from '@/hooks/use-error-texts';

const REQUIRED = { publisher: 'izdavac', series: 'serijal', title: 'naslov' };
const WORK = 'delo';
const OPTIONAL = ['broj', 'godina', 'strana', 'autori', WORK];
const AUTHORS = `${EXAMPLES.author}|Damir Lukin:${EXAMPLES.artist}`;

const FILES = [
  { file: 'stripoteka-primer.csv', name: 'csvExample' },
  { file: 'stripoteka-primer.json', name: 'jsonExample' },
] as const;

const columnClass =
  'rounded-control border border-field px-3 font-spine text-base leading-7 font-extrabold';

export function FileHelp({ open }: { open: boolean }) {
  const t = useTranslations('FileHelp');

  return (
    <details
      open={open}
      className="group min-w-0 flex-[999_1_min(100%,420px)] rounded-card border border-line bg-white px-5 md:px-6"
    >
      <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2.5 rounded-control text-xl leading-tight font-extrabold outline-petrol focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 group-open:rotate-90"
        >
          <path
            d="M5 2l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {t('title')}
      </summary>
      <div className="grid gap-3.5 pt-1 pb-6">
        <p>{t('format')}</p>
        <div>
          <p className="mb-2 font-extrabold">{t('columns')}</p>
          <div className="flex flex-wrap gap-2">
            {Object.values(REQUIRED).map((name) => (
              <code key={name} className={`${columnClass} bg-sand`}>
                {name}
              </code>
            ))}
            {OPTIONAL.map((name) => (
              <code key={name} className={columnClass}>
                {name}
              </code>
            ))}
          </div>
          <p className="mt-2 text-[15px]">{t('required', REQUIRED)}</p>
        </div>
        <div>
          <p className="mb-2 font-extrabold">{t('authors')}</p>
          <code className="block rounded-row border border-line bg-paper px-4 py-2.5 font-spine font-extrabold">
            {AUTHORS}
          </code>
          <p className="mt-2 text-[15px]">{t('roles', EXAMPLES)}</p>
        </div>
        <p>{t.rich('work', { work: WORK, b: (text) => <b>{text}</b> })}</p>
        <p>{t('existing')}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          {FILES.map(({ file, name }) => (
            <a
              key={file}
              href={`/${file}`}
              download
              className={`${whiteButtonClass} bg-sand!`}
            >
              <ArrowIcon direction="down" />
              {t(name)}
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}
