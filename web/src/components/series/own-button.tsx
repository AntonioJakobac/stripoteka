'use client';

import { useTranslations } from 'next-intl';
import { ShelfButton } from '@/components/shelves/shelf-button';
import { ShelfError } from '@/components/shelves/shelf-error';
import { useChangeShelf, useShelves } from '@/hooks/queries/use-shelves';
import type { KnownShelves } from '@/lib/known-shelves';

type Props = {
  editionId: number;
  title: string;
  known: KnownShelves;
  back: string;
};

export function OwnButton({ editionId, title, known, back }: Props) {
  const t = useTranslations('Series');
  const { owned } = useShelves(known)(editionId);
  const { change, waiting, error } = useChangeShelf(editionId);

  return (
    <>
      <ShelfButton
        on={owned}
        waiting={waiting}
        onToggle={() => change('owned', !owned)}
        aria-label={t('ownLabel', { title })}
        className="mr-4 min-h-11 flex-none px-4"
      >
        {owned && <span aria-hidden="true">✓ </span>}
        {t('own')}
      </ShelfButton>
      <ShelfError error={error} back={back} />
    </>
  );
}
