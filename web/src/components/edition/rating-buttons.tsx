'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Burst } from '@/components/burst';
import { Question } from '@/components/question';
import { ShelfError } from '@/components/shelves/shelf-error';
import {
  isConflict,
  useChangeRating,
  useOwnRating,
} from '@/hooks/queries/use-ratings';
import { useReady } from '@/hooks/use-ready';
import type { OwnRating } from '@/services/http/ratings';

/** What each rating is called, from 1 to 5. */
const WORDS = ['awful', 'weak', 'good', 'great', 'best'] as const;

type Props = { editionId: number; known: OwnRating; back: string };

export function RatingButtons({ editionId, known, back }: Props) {
  const t = useTranslations('Rating');
  const ready = useReady();
  const { value, review } = useOwnRating(known);
  const { change, waiting, error } = useChangeRating(editionId, known.workId);
  const [asking, setAsking] = useState(false);
  const [seenReview, setSeenReview] = useState(review);
  const buttons = useRef<HTMLDivElement>(null);

  // The question goes away with the review, and must not come back with the next one.
  // Only at the change: after a refusal, `asking` may be set just before the review is known.
  if (review !== seenReview) {
    setSeenReview(review);
    if (review === null) {
      setAsking(false);
    }
  }

  const choose = (chosen: number) => {
    if (waiting) {
      return;
    }
    if (chosen !== value) {
      setAsking(false);
      change({ kind: 'rate', value: chosen });
    } else if (review !== null) {
      setAsking(true);
    } else {
      change(
        { kind: 'unrate', withReview: false },
        // It was written somewhere else, and this page has only now found out.
        { onError: (refusal) => setAsking(isConflict(refusal)) },
      );
    }
  };

  // The pressed button is gone, so the focus goes back to the rating.
  const close = () => {
    setAsking(false);
    buttons.current?.querySelector<HTMLElement>('[aria-pressed=true]')?.focus();
  };

  return (
    <section aria-labelledby="rating" className="mt-7">
      <h2 id="rating" className="mb-2 text-lg font-extrabold">
        {t('question')}
      </h2>
      <div
        ref={buttons}
        className="-ml-0.5 flex flex-wrap items-center gap-x-0.5"
      >
        {WORDS.map((word, index) => {
          const number = index + 1;
          return (
            <button
              key={word}
              type="button"
              aria-label={t('label', { value: number })}
              aria-pressed={number === value}
              disabled={!ready}
              // `disabled` would take the focus away from someone who uses the keyboard.
              aria-disabled={waiting}
              onClick={() => choose(number)}
              className="size-13 sm:size-15 rounded-control p-0.5 outline-petrol focus-visible:outline-3 enabled:cursor-pointer disabled:opacity-60 aria-disabled:cursor-default aria-disabled:opacity-60"
            >
              <Burst value={String(number)} empty={number > (value ?? 0)} />
            </button>
          );
        })}
        <span
          aria-live="polite"
          className="ml-2.5 text-[26px] font-extrabold text-petrol"
        >
          {value !== null && t(WORDS[value - 1])}
        </span>
      </div>
      {asking && review !== null && (
        <div className="mt-3">
          <Question
            text={t('removeWithReview')}
            locked={waiting}
            onYes={() => {
              close();
              change({ kind: 'unrate', withReview: true });
            }}
            onNo={close}
          />
        </div>
      )}
      <ShelfError error={isConflict(error) ? null : error} back={back} />
    </section>
  );
}
