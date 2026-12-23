'use client';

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
  const { owned } = useShelves(known)(editionId);
  const { change, isPending, error } = useChangeShelf(editionId, known);

  return (
    <>
      <ShelfButton
        on={owned}
        waiting={isPending}
        onToggle={() => change('owned', !owned)}
        aria-label={`Imam ga: ${title}`}
        className="mr-4 min-h-11 flex-none px-4"
      >
        {owned && <span aria-hidden="true">✓ </span>}Imam ga
      </ShelfButton>
      <ShelfError error={error} back={back} />
    </>
  );
}
