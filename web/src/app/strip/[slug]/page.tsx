import type { Metadata } from 'next';
import Link from 'next/link';
import { BlankCover } from '@/components/blank-cover';
import { Container } from '@/components/container';
import { Fact } from '@/components/fact';
import { type AuthorRole, type EditionAuthor, getEdition } from '@/lib/api';

const ROLES: [AuthorRole, string][] = [
  ['WRITER', 'Scenario'],
  ['ARTIST', 'Crtež'],
  ['COLORIST', 'Boja'],
];

const namesByRole = (authors: EditionAuthor[], role: AuthorRole) =>
  authors
    .filter((author) => author.role === role)
    .map(({ name }) => name)
    .join(', ');

export async function generateMetadata({
  params,
}: PageProps<'/strip/[slug]'>): Promise<Metadata> {
  const { title, number, series, publisher, description } = await getEdition(
    (await params).slug,
  );
  const issue = number === null ? series.name : `${series.name} ${number}`;
  return {
    title: `${title}, ${issue}`,
    description:
      description ?? `${title}, ${issue}. Izdavač: ${publisher.name}.`,
  };
}

export default async function ComicPage({
  params,
}: PageProps<'/strip/[slug]'>) {
  const edition = await getEdition((await params).slug);
  const { title, number, year, pageCount, description, series, publisher } =
    edition;

  return (
    <>
      <section className="flex flex-wrap border-b-3 border-ink">
        <div className="dots-sky grid flex-[1_1_340px] place-items-center px-8 pt-8 pb-10 md:pt-14 md:pb-16">
          <div className="w-full max-w-52 shadow-panel md:max-w-90">
            <BlankCover title={title} />
          </div>
        </div>
        <div className="min-w-0 flex-[1.4_1_min(100%,480px)] px-[max(16px,4%)] py-6 md:py-12">
          <Link href={`/serijal/${series.slug}`} className="font-extrabold">
            {number === null ? series.name : `${series.name}, broj ${number}`}
          </Link>
          <h1 className="mt-2 mb-3 font-title text-[clamp(28px,4.2vw,52px)] leading-[1.08] text-balance break-words">
            {title}
          </h1>
          {description && <p className="max-w-[60ch] text-lg">{description}</p>}
          <dl className="mt-7 grid grid-cols-[repeat(auto-fit,minmax(min(40%,170px),1fr))] gap-6 border-t-3 border-ink pt-3">
            {ROLES.map(([role, label]) => {
              const names = namesByRole(edition.authors, role);
              return (
                names && (
                  <Fact key={role} label={label}>
                    {names}
                  </Fact>
                )
              );
            })}
            <Fact label="Izdavač">
              <Link href={`/izdavac/${publisher.slug}`}>{publisher.name}</Link>
            </Fact>
            {year !== null && <Fact label="Godina">{year}.</Fact>}
            {pageCount !== null && <Fact label="Strana">{pageCount}</Fact>}
          </dl>
        </div>
      </section>

      {edition.otherEditions.length > 0 && (
        <Container className="py-12">
          <h2 className="mb-5 font-title text-2xl leading-tight">
            Ista priča, druga izdanja
          </h2>
          <ul className="max-w-2xl">
            {edition.otherEditions.map((other) => (
              <li
                key={other.slug}
                className="flex items-center gap-4 border-t-3 border-ink py-4"
              >
                <div className="w-18 flex-none">
                  <BlankCover title={other.title} />
                </div>
                <div className="min-w-0">
                  <Link
                    href={`/strip/${other.slug}`}
                    className="font-extrabold"
                  >
                    {other.title}
                  </Link>
                  <p>
                    {other.publisher.name}
                    {other.year !== null && `, ${other.year}.`}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Container>
      )}
    </>
  );
}
