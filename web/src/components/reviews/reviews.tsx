import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Pager } from '@/components/pager';
import { profilePath } from '@/lib/profile-path';
import { signInPath } from '@/lib/sign-in-path';
import { getVisitor } from '@/lib/visitor';
import type { ReviewPage } from '@/services/http/editions';
import type { OwnRating } from '@/services/http/ratings';
import { NoReviews } from './no-reviews';
import { OwnReview } from './own-review';
import { RemoveReview } from './remove-review';
import { ReviewBubble } from './review-bubble';

type Props = {
  editionId: number;
  /** The address of the comic. */
  path: string;
  /** Missing when there is nobody to write one, or when we do not know what they wrote. */
  own?: OwnRating;
  /** Without the visitor's own. Missing when they could not be loaded. */
  reviews?: ReviewPage;
};

export async function Reviews({ editionId, path, own, reviews }: Props) {
  const visitor = await getVisitor();
  const t = await getTranslations('Reviews');
  const canRemove = (slug: string) =>
    typeof visitor === 'object' && visitor.isEditor && visitor.slug !== slug;

  return (
    <section
      id="utisci"
      aria-labelledby="reviews"
      className="min-w-0 flex-[999_1_min(100%,420px)]"
    >
      <h2
        id="reviews"
        className="mb-5 text-[clamp(24px,2.6vw,32px)] leading-[1.15] font-extrabold"
      >
        {t('title')}
      </h2>
      {own && typeof visitor === 'object' && (
        <OwnReview
          editionId={editionId}
          known={own}
          shelfName={visitor.shelfName}
          back={path}
        />
      )}
      {!reviews && <p>{t('broken')}</p>}
      {reviews?.items.length === 0 && <NoReviews own={own} />}
      {reviews && reviews.items.length > 0 && (
        <>
          <ul className="grid gap-5.5">
            {reviews.items.map(({ id, shelfName, slug, value, review }) => (
              <li key={id} className="min-w-0">
                <ReviewBubble name={shelfName} text={review}>
                  <p className="wrap-anywhere">
                    {t.rich('gives', {
                      name: shelfName,
                      value,
                      link: (text) => (
                        <Link
                          href={profilePath(slug)}
                          className="font-extrabold"
                        >
                          {text}
                        </Link>
                      ),
                    })}
                  </p>
                </ReviewBubble>
                {canRemove(slug) && (
                  <div className="mt-3 flex flex-col gap-3 sm:ml-20">
                    <RemoveReview
                      id={id}
                      shelfName={shelfName}
                      review={review}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
          <Pager
            page={reviews.page}
            lastPage={reviews.lastPage}
            pathOf={(page) =>
              `${path}${page > 1 ? `?utisci=${page}` : ''}#utisci`
            }
          />
        </>
      )}
      {visitor === 'guest' && (
        <p className="mt-7 rounded-bubble border border-dashed border-field px-5.5 py-3.5">
          {t.rich('invitation', {
            // Not a Link: someone who signed in in another tab has to get a new header too.
            link: (text) => (
              <a href={signInPath(path)} className="font-extrabold">
                {text}
              </a>
            ),
          })}
        </p>
      )}
    </section>
  );
}
