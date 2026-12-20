import { Container } from '@/components/container';
import { TitleWithEdit } from '@/components/title-with-edit';
import { EDITION, pluralize, SERIES } from '@/lib/plural';
import type { Publisher } from '@/services/http/publishers';

export function PublisherHeader({ publisher }: { publisher: Publisher }) {
  const { name, description, website, series } = publisher;
  const editionCount = series.reduce((sum, item) => sum + item.editionCount, 0);

  return (
    <section className="dots-armchair border-b-3 border-ink text-white">
      <Container className="flex flex-wrap items-center gap-x-10 gap-y-7 py-12">
        <div className="min-w-0 flex-[1.6_1_min(100%,420px)]">
          <p className="font-extrabold">Izdavač</p>
          <TitleWithEdit
            path={`/admin/izdavaci/${publisher.id}`}
            label="Izmeni izdavača"
          >
            <h1 className="mt-1 font-title text-[clamp(32px,4.6vw,54px)] leading-[1.05]">
              {name}
            </h1>
          </TitleWithEdit>
          {description && (
            <p className="mt-3 max-w-[60ch] text-lg whitespace-pre-line">
              {description}
            </p>
          )}
          {website && (
            <a
              href={website}
              className="mt-3 inline-block leading-11 font-extrabold hover:text-lamp"
            >
              Sajt izdavača
            </a>
          )}
        </div>
        <dl className="grid max-w-85 flex-[1_1_260px] grid-cols-2 gap-5 rounded-card border-3 border-ink bg-paper px-6 py-4 text-ink shadow-panel">
          <Stat
            count={series.length}
            label={pluralize(series.length, SERIES)}
          />
          <Stat count={editionCount} label={pluralize(editionCount, EDITION)} />
        </dl>
      </Container>
    </section>
  );
}

function Stat({ count, label }: { count: number; label: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-[15px]">{label}</dt>
      <dd className="font-title text-[26px] leading-tight">{count}</dd>
    </div>
  );
}
