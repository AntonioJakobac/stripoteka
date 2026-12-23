'use client';

import { useShelves } from '@/hooks/queries/use-shelves';
import type { KnownShelves } from '@/lib/known-shelves';
import { ISSUE_OF, pluralize } from '@/lib/plural';

type Props = {
  /** Only the editions with a number count. */
  editionIds: number[];
  known: KnownShelves;
};

export function OwnedCount({ editionIds, known }: Props) {
  const shelvesOf = useShelves(known);
  const total = editionIds.length;
  const owned = editionIds.filter((id) => shelvesOf(id).owned).length;

  return (
    <p aria-live="polite" className="mb-5 text-lg font-extrabold">
      {owned === total
        ? `Imaš sve, ${owned} od ${total}!`
        : `Imaš ${owned} od ${total} ${pluralize(total, ISSUE_OF)}`}
    </p>
  );
}
