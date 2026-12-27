'use client';

import { useTranslations } from 'next-intl';
import { useOwnRating } from '@/hooks/queries/use-ratings';
import type { OwnRating } from '@/services/http/ratings';

/** Nothing when the visitor's own review is the only one. */
export function NoReviews({ own: known }: { own?: OwnRating }) {
  const t = useTranslations('Reviews');
  const own = useOwnRating(known);

  if (own && own.review !== null) {
    return null;
  }
  return <p>{own ? t('noneBeFirst') : t('none')}</p>;
}
