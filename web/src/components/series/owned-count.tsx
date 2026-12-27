'use client';

import { useTranslations } from 'next-intl';
import { useShelves } from '@/hooks/queries/use-shelves';
import type { KnownShelves } from '@/lib/known-shelves';

type Props = {
  /** Only the editions with a number count. */
  editionIds: number[];
  known: KnownShelves;
};

export function OwnedCount({ editionIds, known }: Props) {
  const t = useTranslations('Series');
  const shelvesOf = useShelves(known);
  const total = editionIds.length;
  const owned = editionIds.filter((id) => shelvesOf(id).owned).length;

  return (
    <p aria-live="polite" className="mb-5 text-lg font-extrabold">
      {owned === total
        ? t('ownedAll', { owned, total })
        : t('ownedSome', { owned, total })}
    </p>
  );
}
