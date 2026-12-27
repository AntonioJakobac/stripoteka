import { type ReviewForm, reviewSchema } from '@stripoteka/schemas';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { useForm } from './use-form';

type Options = {
  /** The saved one, when it is being changed. */
  review: string | null;
  isRated: boolean;
  send: (review: string) => Promise<void>;
};

export function useReviewForm({ review, isRated, send }: Options) {
  const { textOf } = useErrorTexts();
  const { field, formError, ...form } = useForm<ReviewForm>({
    schema: reviewSchema,
    initial: review === null ? {} : { review },
    statusCodes: { 401: 'SIGNED_OUT' },
    send: (data) => send(data.review),
  });
  const props = field('review');

  return {
    ...form,
    canSend: form.canSend && isRated,
    // Once the story is rated, this error is solved.
    error: formError === 'NOT_RATED' && isRated ? undefined : textOf(formError),
    field: { ...props, error: textOf(props.error) },
  };
}
