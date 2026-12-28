'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { whiteButtonClass } from '@/components/button-class';
import { Question } from '@/components/question';
import { ShelfError } from '@/components/shelves/shelf-error';
import { useChangeRating, useOwnRating } from '@/hooks/queries/use-ratings';
import { useReady } from '@/hooks/use-ready';
import type { OwnRating } from '@/services/http/ratings';
import { ReviewBubble } from './review-bubble';
import { ReviewForm } from './review-form';

type Props = {
  editionId: number;
  known: OwnRating;
  shelfName: string;
  back: string;
};

export function OwnReview({ editionId, known, shelfName, back }: Props) {
  const t = useTranslations('Reviews');
  const ready = useReady();
  const { value, review } = useOwnRating(known);
  const { change, waiting, error, forgetError } = useChangeRating(
    editionId,
    known.workId,
  );
  // What is typed must stay, whatever happens to the rating or to the saved review.
  const [writing, setWriting] = useState(false);
  // A new round starts with an empty form.
  const [round, setRound] = useState(0);
  // The id of the story, because an editor can move the edition to another one.
  const [askingAbout, setAskingAbout] = useState<number | null>(null);
  const section = useRef<HTMLElement>(null);

  // The question goes away with the review, and must not come back with the next one.
  if (askingAbout !== null && review === null) {
    setAskingAbout(null);
  }

  // The pressed button is gone, so the focus goes to what holds the new content.
  const finish = () => {
    forgetError();
    setWriting(false);
    setRound(round + 1);
    section.current?.focus();
  };

  const edit = () => {
    forgetError();
    flushSync(() => setWriting(true));
    document.getElementById('review')?.focus();
  };

  const closeQuestion = () => {
    setAskingAbout(null);
    section.current?.focus();
  };

  const content = () => {
    if (writing || (review === null && value !== null)) {
      return (
        <ReviewForm
          key={round}
          editionId={editionId}
          workId={known.workId}
          review={review}
          isRated={value !== null}
          onSaved={finish}
          onWrite={() => setWriting(true)}
          onCancel={finish}
        />
      );
    }
    if (review === null) {
      return <p className="font-extrabold">{t('rateFirst')}</p>;
    }
    return (
      <>
        <ReviewBubble name={shelfName} text={review}>
          <h3 className="font-extrabold">{t('own')}</h3>
        </ReviewBubble>
        <div className="mt-4 sm:ml-20">
          {askingAbout === known.workId ? (
            <Question
              text={t('removeOwn')}
              locked={waiting}
              onYes={() => {
                closeQuestion();
                change({ kind: 'erase' });
              }}
              onNo={closeQuestion}
            />
          ) : (
            <div className="flex flex-wrap gap-4">
              <button
                type="button"
                onClick={edit}
                disabled={!ready || waiting}
                className={whiteButtonClass}
              >
                {t('edit')}
              </button>
              <button
                type="button"
                onClick={() => {
                  forgetError();
                  setAskingAbout(known.workId);
                }}
                disabled={!ready || waiting}
                className={`${whiteButtonClass} text-red!`}
              >
                {t('remove')}
              </button>
            </div>
          )}
          <ShelfError error={error} back={back} />
        </div>
      </>
    );
  };

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={t('own')}
      className="mb-8 outline-none"
    >
      {content()}
    </section>
  );
}
