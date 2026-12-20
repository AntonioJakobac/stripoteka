import { Container } from '@/components/container';
import { TitleWithEdit } from '@/components/title-with-edit';
import { ISSUE, pluralize } from '@/lib/plural';
import type { Series } from '@/services/http/series';

export function SeriesHeader({ series }: { series: Series }) {
  const { name, description, editions } = series;

  return (
    <section className="border-b-3 border-ink bg-petrol text-paper">
      <Container className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 py-11">
        <div className="min-w-0 flex-[1_1_min(100%,460px)]">
          <TitleWithEdit
            path={`/admin/serijali/${series.id}`}
            label="Izmeni serijal"
          >
            <h1 className="font-title text-[clamp(32px,5vw,60px)] leading-[1.05]">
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
          <span className="font-title text-[56px] leading-none font-normal text-lamp">
            {editions.length}
          </span>{' '}
          {pluralize(editions.length, ISSUE)} u katalogu
        </p>
      </Container>
      <div className="h-5 border-t-3 border-ink bg-lamp" />
    </section>
  );
}
