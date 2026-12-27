import { useTranslations } from 'next-intl';
import { Container } from '@/components/container';
import { TitleWithEdit } from '@/components/title-with-edit';
import type { Series } from '@/services/http/series';

export function SeriesHeader({ series }: { series: Series }) {
  const t = useTranslations('Series');
  const editLabel = useTranslations('EditLink');
  const { name, description, editions } = series;

  return (
    <section className="border-b border-line bg-sand">
      <Container className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 py-11">
        <div className="min-w-0 flex-[1_1_min(100%,460px)]">
          <TitleWithEdit
            path={`/admin/serijali/${series.id}`}
            label={editLabel('series')}
          >
            <h1 className="font-extrabold text-[clamp(32px,5vw,60px)] leading-[1.05]">
              {name}
            </h1>
          </TitleWithEdit>
          {description && (
            <p className="mt-4 max-w-[58ch] text-lg whitespace-pre-line">
              {description}
            </p>
          )}
        </div>
        <p className="flex items-center gap-3.5 font-extrabold">
          <span className="text-[56px] leading-none text-petrol">
            {editions.length}
          </span>{' '}
          {t('countLabel', { count: editions.length })}
        </p>
      </Container>
    </section>
  );
}
