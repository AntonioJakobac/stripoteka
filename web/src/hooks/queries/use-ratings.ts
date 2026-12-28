import {
  skipToken,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/services/http/api-base';
import {
  type OwnRating,
  type RatingSummary,
  ratingsApi,
} from '@/services/http/ratings';

/** What the visitor changed since the site was opened, by the id of the story. */
type Changes = Record<number, OwnRating>;

const CHANGES = ['rating-changes'];

export function useRatingChanges() {
  const { data: changes = {} } = useQuery<Changes>({
    queryKey: CHANGES,
    queryFn: skipToken,
    gcTime: Infinity,
  });
  return changes;
}

/**
 * What the visitor thinks of a story, or nothing when the server did not say.
 * The back button shows a page as the server first made it, so a later change wins over it.
 */
export function useOwnRating<Known extends OwnRating | undefined>(
  known: Known,
): Known | OwnRating {
  const changes = useRatingChanges();
  const change = known && changes[known.workId];
  return known && change && change.asOf >= known.asOf ? change : known;
}

/** What all readers think, together with what the visitor has just changed. */
export const useRatingSummary = (
  rating: RatingSummary,
  known: OwnRating | undefined,
) => useOwnRating(known)?.rating ?? rating;

export type RatingChange =
  | { kind: 'rate'; value: number }
  | { kind: 'unrate'; withReview: boolean }
  | { kind: 'write'; review: string }
  | { kind: 'erase' };

function send(editionId: number, change: RatingChange) {
  switch (change.kind) {
    case 'rate':
      return ratingsApi.setValue(editionId, change.value);
    case 'unrate':
      return ratingsApi.remove(editionId, change.withReview);
    case 'write':
      return ratingsApi.setReview(editionId, change.review);
    case 'erase':
      return ratingsApi.removeReview(editionId);
  }
}

function isSaved({ value, review }: OwnRating, change: RatingChange) {
  switch (change.kind) {
    case 'rate':
      return value === change.value;
    case 'unrate':
      return value === null;
    case 'write':
      return review === change.review;
    case 'erase':
      return review === null;
  }
}

/** The server refuses a change when the rating or the review is not what this page shows. */
export const isConflict = (error: unknown) =>
  error instanceof ApiError && error.status === 409;

/** For the buttons and for the form together: while one is being saved, the other waits. */
export function useChangeRating(editionId: number, workId: number) {
  const client = useQueryClient();
  const router = useRouter();
  const mutationKey = ['rating', workId];
  // Counts a change from another page too, when it is still being saved.
  const waiting = useIsMutating({ mutationKey }) > 0;

  const remember = (own: OwnRating) => {
    client.setQueryData<Changes>(CHANGES, (changes) => ({
      ...changes,
      [own.workId]: own,
    }));
    // An editor has moved the edition to another story, so this page shows the wrong one.
    if (own.workId !== workId) {
      router.refresh();
    }
  };

  const save = async (change: RatingChange) => {
    try {
      return await send(editionId, change);
    } catch (error) {
      const { status = 500 } = error instanceof ApiError ? error : {};
      if (status >= 400 && status < 500 && !isConflict(error)) {
        throw error;
      }
      // When this fails too, its error is thrown, so after a conflict the page always knows the new state.
      const own = await ratingsApi.getOwn(editionId);
      if (isConflict(error)) {
        remember(own);
      }
      // Only the answer may be lost, or another tab has already done the same.
      if (isSaved(own, change)) {
        return own;
      }
      // The review that stopped it is already gone, so there is nothing to ask about.
      if (
        isConflict(error) &&
        change.kind === 'unrate' &&
        own.review === null
      ) {
        throw new Error('The review is gone', { cause: error });
      }
      throw error;
    }
  };

  const { mutate, mutateAsync, error, reset } = useMutation({
    mutationKey,
    mutationFn: save,
    onSuccess: remember,
  });

  return {
    waiting,
    error,
    forgetError: reset,
    changeAsync: mutateAsync,
    change: (change: RatingChange, options?: Parameters<typeof mutate>[1]) => {
      // A double click is faster than the next drawing of the buttons.
      if (!client.isMutating({ mutationKey })) {
        mutate(change, options);
      }
    },
  };
}
