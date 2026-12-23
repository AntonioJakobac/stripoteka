import {
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { KnownShelves } from '@/lib/known-shelves';
import { type Shelf, type Shelves, shelvesApi } from '@/services/http/shelves';

const NO_SHELVES: Shelves = { owned: false, read: false, wanted: false };

/** What the visitor changed since the site was opened, by the id of the edition. */
type Changes = Record<number, { at: number; shelves: Shelves }>;

const CHANGES = ['shelf-changes'];

/**
 * Tells on which shelves an edition is.
 * The back button shows a page as the server first made it, so a later change wins over it.
 */
export function useShelves({ at, editions }: KnownShelves) {
  const { data: changes = {} } = useQuery<Changes>({
    queryKey: CHANGES,
    queryFn: skipToken,
    gcTime: Infinity,
  });

  return (editionId: number): Shelves => {
    const change = changes[editionId];
    return change && change.at > at
      ? change.shelves
      : (editions[editionId] ?? NO_SHELVES);
  };
}

export function useChangeShelf(editionId: number, { at }: KnownShelves) {
  const client = useQueryClient();
  const mutationKey = ['shelf', editionId];

  const { mutate, isPending, error } = useMutation({
    mutationKey,
    mutationFn: ({ shelf, on }: { shelf: Shelf; on: boolean }) =>
      on
        ? shelvesApi.add(shelf, editionId)
        : shelvesApi.remove(shelf, editionId),
    onSuccess: (shelves) =>
      client.setQueryData<Changes>(CHANGES, (changes) => ({
        ...changes,
        [editionId]: {
          // The clock of the visitor may be behind the clock of the server.
          at: Math.max(Date.now(), at + 1),
          shelves,
        },
      })),
  });

  return {
    isPending,
    error,
    change: (shelf: Shelf, on: boolean) => {
      // A double click is faster than the next drawing of the buttons.
      if (!client.isMutating({ mutationKey })) {
        mutate({ shelf, on });
      }
    },
  };
}
