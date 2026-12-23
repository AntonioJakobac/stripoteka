import {
  skipToken,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { KnownShelves } from '@/lib/known-shelves';
import { ApiError } from '@/services/http/api-base';
import {
  type DatedShelves,
  type Shelf,
  type Shelves,
  shelvesApi,
} from '@/services/http/shelves';

const NO_SHELVES: Shelves = { owned: false, read: false, wanted: false };

/** What the visitor changed since the site was opened, by the id of the edition. */
type Changes = Record<number, DatedShelves>;

const CHANGES = ['shelf-changes'];

function useChanges() {
  const { data: changes = {} } = useQuery<Changes>({
    queryKey: CHANGES,
    queryFn: skipToken,
    gcTime: Infinity,
  });
  return changes;
}

/**
 * Tells on which shelves an edition is.
 * The back button shows a page as the server first made it, so a later change wins over it.
 * Both times come from our servers, because the clock of the visitor can be wrong.
 */
export function useShelves({ at, editions }: KnownShelves) {
  const changes = useChanges();

  return (editionId: number): Shelves => {
    const change = changes[editionId];
    return change && change.asOf >= at
      ? change
      : (editions[editionId] ?? NO_SHELVES);
  };
}

/** For a page whose counts and gaps only the server knows: loads it again when it is older than a change. */
export function useRefreshAfterChange(at: number) {
  const router = useRouter();
  const isOld = Object.values(useChanges()).some(({ asOf }) => asOf >= at);

  useEffect(() => {
    if (isOld) {
      router.refresh();
    }
  }, [isOld, at, router]);
}

type Change = { shelf: Shelf; on: boolean };

async function save(editionId: number, { shelf, on }: Change) {
  try {
    return await (on
      ? shelvesApi.add(shelf, editionId)
      : shelvesApi.remove(shelf, editionId));
  } catch (error) {
    const { status = 500 } = error instanceof ApiError ? error : {};
    if (status >= 400 && status < 500) {
      throw error;
    }
    // Only the answer may be lost, with the change already saved.
    const shelves = await shelvesApi
      .getForEdition(editionId)
      .catch(() => undefined);
    if (shelves?.[shelf] !== on) {
      throw error;
    }
    return shelves;
  }
}

export function useChangeShelf(editionId: number) {
  const client = useQueryClient();
  const mutationKey = ['shelf', editionId];
  // Counts a change from another page too, when it is still being saved.
  const waiting = useIsMutating({ mutationKey }) > 0;

  const { mutate, error } = useMutation({
    mutationKey,
    mutationFn: (change: Change) => save(editionId, change),
    onSuccess: (shelves) =>
      client.setQueryData<Changes>(CHANGES, (changes) => ({
        ...changes,
        [editionId]: shelves,
      })),
  });

  return {
    waiting,
    error,
    change: (shelf: Shelf, on: boolean) => {
      // A double click is faster than the next drawing of the buttons.
      if (!client.isMutating({ mutationKey })) {
        mutate({ shelf, on });
      }
    },
  };
}
