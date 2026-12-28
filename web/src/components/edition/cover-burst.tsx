'use client';

import { useTranslations } from 'next-intl';
import { Burst } from '@/components/burst';
import { useRatingSummary } from '@/hooks/queries/use-ratings';
import type { OwnRating, RatingSummary } from '@/services/http/ratings';

type Props = { rating: RatingSummary; own?: OwnRating; className: string };

/** The average on the cover. Hidden from screen readers, because `RatingSentence` says it too. */
export function CoverBurst({ rating, own, className }: Props) {
  const t = useTranslations('Rating');
  const { average } = useRatingSummary(rating, own);

  return (
    average !== null && (
      <div
        aria-hidden="true"
        data-testid="average"
        className={`pointer-events-none w-22 md:w-28 ${className}`}
      >
        <Burst value={t('average', { average })} />
      </div>
    )
  );
}
