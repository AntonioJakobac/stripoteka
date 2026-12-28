'use client';

import { useTranslations } from 'next-intl';
import { useRatingSummary } from '@/hooks/queries/use-ratings';
import type { OwnRating, RatingSummary } from '@/services/http/ratings';

type Props = { rating: RatingSummary; own?: OwnRating };

export function RatingSentence({ rating, own }: Props) {
  const t = useTranslations('Rating');
  const { average, count } = useRatingSummary(rating, own);

  return (
    average !== null && (
      <p className="mt-5 text-lg">
        {t.rich('summary', { average, count, b: (text) => <b>{text}</b> })}
      </p>
    )
  );
}
