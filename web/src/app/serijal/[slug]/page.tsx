import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/container';
import { Fact } from '@/components/fact';
import { getSeries } from '@/lib/api';
import { countOf, ISSUE, pluralize } from '@/lib/plural';

export async function generateMetadata({
  params,
}: PageProps<'/serijal/[slug]'>): Promise<Metadata> {
  const { name, description, publisher, editions } = await getSeries(
    (await params).slug,
  );
  return {
    title: name,
    description:
      description ??
      `${name}, ${countOf(editions.length, ISSUE)} u katalogu. Izdavač: ${publisher.name}.`,
  };
}

export default async function SeriesPage({
  params,
}: PageProps<'/serijal/[slug]'>) {
  const { name, description, finished, publisher, editions } = await getSeries(
    (await params).slug,
  );

  return (
    <>
      <section className="border-b-3 border-ink bg-petrol text-paper">
        <Container className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 py-11">
          <div className="min-w-0 flex-[1_1_min(100%,460px)]">
            <h1 className="font-title text-[clamp(32px,5vw,60px)] leading-[1.05] break-words">
              {name}
            </h1>
            {description && (
              <p className="mt-4 max-w-[58ch] text-lg">{description}</p>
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

      <Container className="flex flex-wrap items-start gap-x-14 gap-y-10 pt-8 pb-14">
        <section className="min-w-0 flex-[999_1_min(100%,560px)]">
          <h2 className="mb-5 font-title text-[clamp(26px,3vw,36px)] leading-tight">
            Izdanja
          </h2>
          {editions.length > 0 ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,330px),1fr))] gap-3">
              {editions.map(({ slug, number, title, year }) => (
                <li key={slug}>
                  <Link
                    href={`/strip/${slug}`}
                    className="flex h-full min-h-18 items-center gap-3.5 rounded-row border-3 border-ink bg-white px-4 py-3 no-underline"
                  >
                    {number !== null && (
                      <span className="min-w-12 flex-none text-center font-title text-[26px] text-armchair">
                        {number}
                      </span>
                    )}
                    <span className="min-w-0 leading-tight break-words">
                      <span className="font-extrabold">{title}</span>
                      {year !== null && (
                        <span className="block text-[15px]">{year}.</span>
                      )}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>U katalogu još nema izdanja ovog serijala.</p>
          )}
        </section>
        <dl className="grid flex-[1_1_290px] gap-3 rounded-card border-3 border-ink bg-powder p-6">
          <Fact label="Izdavač">
            <Link href={`/izdavac/${publisher.slug}`}>{publisher.name}</Link>
          </Fact>
          <Fact label="Izlaženje">
            {finished ? 'Serijal je završen' : 'Serijal izlazi'}
          </Fact>
        </dl>
      </Container>
    </>
  );
}
