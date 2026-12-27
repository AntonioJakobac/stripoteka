import { useTranslations } from 'next-intl';
import { whiteButtonClass } from '@/components/button-class';
import { FormAlert } from '@/components/form-alert';
import { SubmitButton } from '@/components/submit-button';
import { TextAreaField } from '@/components/text-area-field';
import { useReviewForm } from '@/hooks/forms/use-review-form';

type Props = {
  /** The saved one, when it is being changed. */
  review: string | null;
  isRated: boolean;
  /** While the rating is being saved. */
  waiting: boolean;
  send: (review: string) => Promise<void>;
  onWrite: () => void;
  onCancel: () => void;
};

export function ReviewForm({
  review,
  isRated,
  waiting,
  send,
  onWrite,
  onCancel,
}: Props) {
  const t = useTranslations('Reviews');
  const common = useTranslations('Common');
  const { formProps, field, error, canSend, sending } = useReviewForm({
    review,
    isRated,
    send,
  });

  return (
    <form {...formProps} method="post" className="flex flex-col gap-4">
      <TextAreaField
        {...field}
        onValueChange={(text) => {
          onWrite();
          field.onValueChange(text);
        }}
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
