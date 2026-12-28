'use client';

import { useTranslations } from 'next-intl';
import { ConfirmedRemoval } from '@/components/confirmed-removal';
import { adminReviewsApi } from '@/services/http/admin';
import type { Review } from '@/services/http/editions';

type Props = Pick<Review, 'id' | 'shelfName' | 'review'>;

/** Only for editors. The rating stays. */
export function RemoveReview({ id, shelfName, review }: Props) {
  const t = useTranslations('Reviews');

  return (
    <ConfirmedRemoval
      api={{ remove: () => adminReviewsApi.remove(id, review) }}
      id={id}
      label={t('removeOther')}
      question={t('removeOtherQuestion', { name: shelfName })}
      // A whole new load, so the back button does not bring the review back.
      onRemoved={() => window.location.reload()}
    />
  );
}
