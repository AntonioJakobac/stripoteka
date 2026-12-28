import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Cover } from '@/components/cover';
import { TitleWithEdit } from '@/components/title-with-edit';
import type { KnownShelves } from '@/lib/known-shelves';
import type { Edition } from '@/services/http/editions';
import type { OwnRating } from '@/services/http/ratings';
import { CoverBurst } from './cover-burst';
import { CoverStamps } from './cover-stamps';
import { EditionFacts } from './edition-facts';
import { RatingButtons } from './rating-buttons';
import { RatingSentence } from './rating-sentence';
import { SignInInvitation } from './sign-in-invitation';
import { StampButtons } from './stamp-buttons';

type Props = {
  edition: Edition;
  /** Missing when there is nobody to show the buttons to. */
  known?: KnownShelves;
  /** The same, for the rating. */
  own?: OwnRating;
};

export function EditionHeader({ edition, known, own }: Props) {
  const { id, slug, title, number, description, series, cover, rating } =
    edition;

  const t = useTranslations('Edition');
  const common = useTranslations('Common');
  const editLabel = useTranslations('EditLink');
  const path = `/strip/${slug}`;

  return (
    <section className="flex flex-wrap border-b border-line">
      <div className="bg-sand grid flex-[1_1_340px] place-items-center px-8 pt-8 pb-10 md:pt-14 md:pb-16">
        {/* The stamps share a cell with the image, so the source under it does not move them. */}
        <div className="grid w-full max-w-52 grid-cols-1 md:max-w-90">
          <Cover
            cover={cover}
            title={title}
            alt={t('coverAlt', { title })}
            sizes="(min-width: 768px) 360px, 208px"
            frameClass="col-start-1 row-start-1 shadow-cover"
            withSource
          />
          <CoverBurst
            rating={rating}
            own={own}
            className="relative col-start-1 row-start-1 -mb-5.5 -ml-5.5 self-end"
          />
          {known && (
            <CoverStamps
              editionId={id}
              known={known}
              className="relative col-start-1 row-start-1 -mr-3.5 mb-7.5 self-end"
            />
          )}
        </div>
      </div>
      <div className="min-w-0 flex-[1.4_1_min(100%,480px)] px-[max(16px,4%)] py-6 md:py-12">
        <Link href={`/serijal/${series.slug}`} className="font-extrabold">
          {number === null
            ? series.name
            : common('issue', { series: series.name, number })}
        </Link>
        <TitleWithEdit
          path={`/admin/stripovi/${id}`}
          label={editLabel('edition')}
        >
          <h1 className="mt-2 mb-3 font-extrabold text-[clamp(28px,4.2vw,52px)] leading-[1.08] text-balance">
            {title}
          </h1>
        </TitleWithEdit>
        {description && (
          <p className="max-w-[60ch] text-lg whitespace-pre-line">
            {description}
          </p>
        )}
        <RatingSentence rating={rating} own={own} />
        <SignInInvitation back={path} />
        {known && <StampButtons editionId={id} known={known} back={path} />}
        {own && <RatingButtons editionId={id} known={own} back={path} />}
        <EditionFacts edition={edition} />
      </div>
    </section>
  );
}
