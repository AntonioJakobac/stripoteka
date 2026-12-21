import Link from 'next/link';
import { Cover } from '@/components/cover';
import { TitleWithEdit } from '@/components/title-with-edit';
import type { Edition } from '@/services/http/editions';
import { EditionFacts } from './edition-facts';
import { SignInInvitation } from './sign-in-invitation';

export function EditionHeader({ edition }: { edition: Edition }) {
  const { id, slug, title, number, description, series, cover } = edition;

  return (
    <section className="flex flex-wrap border-b-3 border-ink">
      <div className="dots-sky grid flex-[1_1_340px] place-items-center px-8 pt-8 pb-10 md:pt-14 md:pb-16">
        <div className="w-full max-w-52 md:max-w-90">
          <div className="shadow-panel">
            <Cover
              cover={cover}
              title={title}
              alt={`Korica stripa ${title}`}
              sizes="(min-width: 768px) 360px, 208px"
            />
          </div>
          {cover && (
            <p className="mt-6 w-fit bg-paper px-2.5 py-0.5 text-[15px] wrap-anywhere">
              Izvor: {cover.source}
            </p>
          )}
        </div>
      </div>
      <div className="min-w-0 flex-[1.4_1_min(100%,480px)] px-[max(16px,4%)] py-6 md:py-12">
        <Link href={`/serijal/${series.slug}`} className="font-extrabold">
          {number === null ? series.name : `${series.name}, broj ${number}`}
        </Link>
        <TitleWithEdit path={`/admin/stripovi/${id}`} label="Izmeni strip">
          <h1 className="mt-2 mb-3 font-title text-[clamp(28px,4.2vw,52px)] leading-[1.08] text-balance">
            {title}
          </h1>
        </TitleWithEdit>
        {description && (
          <p className="max-w-[60ch] text-lg whitespace-pre-line">
            {description}
          </p>
        )}
        <SignInInvitation back={`/strip/${slug}`} />
        <EditionFacts edition={edition} />
      </div>
    </section>
  );
}
