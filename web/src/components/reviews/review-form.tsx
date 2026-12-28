import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { whiteButtonClass } from '@/components/button-class';
import { FormAlert } from '@/components/form-alert';
import { SubmitButton } from '@/components/submit-button';
import { TextAreaField } from '@/components/text-area-field';
import { useReviewForm } from '@/hooks/forms/use-review-form';
import { useChangeRating } from '@/hooks/queries/use-ratings';
import { useUnsavedWarning } from '@/hooks/use-unsaved-warning';

type Props = {
  editionId: number;
  workId: number;
  /** The saved one, when it is being changed. */
  review: string | null;
  isRated: boolean;
  onSaved: () => void;
  /** The text is no longer the saved one. */
  onWrite: () => void;
  onCancel: () => void;
};

export function ReviewForm({
  editionId,
  workId,
  review,
  isRated,
  onSaved,
  onWrite,
  onCancel,
}: Props) {
  const t = useTranslations('Reviews');
  const common = useTranslations('Common');
  const { changeAsync, waiting } = useChangeRating(editionId, workId);
  const { formProps, field, values, error, canSend, sending } = useReviewForm({
    review,
    isRated,
    send: async (text) => {
      await changeAsync({ kind: 'write', review: text });
      onSaved();
    },
  });
  const isChanged = (values.review ?? '') !== (review ?? '');
  useUnsavedWarning(isChanged);

  // Not in the event of the field, which misses what was typed before the page was ready.
  useEffect(() => {
    if (isChanged) {
      onWrite();
    }
  }, [isChanged, onWrite]);

  return (
    <form {...formProps} method="post" className="flex flex-col gap-4">
      <TextAreaField
        {...field}
        label={t('own')}
        placeholder={t('placeholder')}
        hint={isRated || error ? undefined : t('rateFirst')}
        rows={4}
        defaultValue={review ?? undefined}
      />
      <FormAlert>{error}</FormAlert>
      <div className="flex flex-wrap gap-4">
        <SubmitButton canSend={canSend && !waiting}>
          {review === null ? t('publish') : t('save')}
        </SubmitButton>
        {review !== null && (
          <button
            type="button"
            onClick={onCancel}
            disabled={sending}
            className={whiteButtonClass}
          >
            {common('cancel')}
          </button>
        )}
      </div>
    </form>
  );
}
