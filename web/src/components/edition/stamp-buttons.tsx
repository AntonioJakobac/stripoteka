'use client';

import { useTranslations } from 'next-intl';
import { ShelfButton } from '@/components/shelves/shelf-button';
import { ShelfError } from '@/components/shelves/shelf-error';
import { useChangeShelf, useShelves } from '@/hooks/queries/use-shelves';
import type { KnownShelves } from '@/lib/known-shelves';
import { SHELVES } from '@/lib/shelves';

type Props = { editionId: number; known: KnownShelves; back: string };

export function StampButtons({ editionId, known, back }: Props) {
  const t = useTranslations('Edition');
  const shelfLabel = useTranslations('Shelves');
  const shelves = useShelves(known)(editionId);
  const { change, waiting, error } = useChangeShelf(editionId);

  return (
    <section aria-labelledby="stamps" className="mt-6">
      <h2 id="stamps" className="mb-2.5 text-lg font-extrabold">
        {t('stamps')}
      </h2>
      <div className="flex flex-wrap gap-2.5">
        {SHELVES.map((shelf) => (
          <ShelfButton
            key={shelf}
            on={shelves[shelf]}
            waiting={waiting}
            onToggle={() => change(shelf, !shelves[shelf])}
            className="min-h-13 px-5"
          >
            {shelfLabel(shelf)}
          </ShelfButton>
        ))}
        <ShelfError error={error} back={back} />
      </div>
    </section>
  );
}
