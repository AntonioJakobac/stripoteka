import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { redButtonClass, whiteButtonClass } from '@/components/button-class';
import { FormAlert } from '@/components/form-alert';
import { useDeleteRecord } from '@/hooks/queries/use-catalog';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { useReady } from '@/hooks/use-ready';
import { CATALOG_STATUS_CODES, formErrorsFrom } from '@/lib/form-errors';

type Props = {
  api: Parameters<typeof useDeleteRecord>[0];
  id: number;
  /** On the first button. */
  label: string;
  question: string;
  yes: string;
  no: string;
  /** While something else is being sent. */
  locked?: boolean;
  onRemoving?: (removing: boolean) => void;
  onRemoved: () => void;
};

/** A button that asks once more before it removes something. */
export function ConfirmedRemoval({
  api,
  id,
  label,
  question,
  yes,
  no,
  locked = false,
  onRemoving,
  onRemoved,
}: Props) {
  const t = useTranslations('Removal');
  const ready = useReady();
  const { isKnown, textOf } = useErrorTexts();
  const questionId = useId();
  const [asking, setAsking] = useState(false);
  // Not from the mutation, which changes too late to stop a fast second click.
  const [removing, setRemoving] = useState(false);
  const answers = useRef<HTMLFieldSetElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const { mutate, reset, error } = useDeleteRecord(api, id);

  const [failure] = error
    ? formErrorsFrom(error, isKnown, () => false, CATALOG_STATUS_CODES)
    : [];

  // The pressed button disappears, so the focus has to go to what replaced it.
  const show = (next: boolean) => {
    flushSync(() => setAsking(next));
    (next ? answers : start).current?.focus();
  };

  const ask = () => {
    reset();
    show(true);
  };

  const remove = () => {
    setRemoving(true);
    onRemoving?.(true);
    mutate(undefined, {
      onSuccess: onRemoved,
      onError: () => {
        setRemoving(false);
        onRemoving?.(false);
        show(false);
      },
    });
  };

  return (
    <>
      <FormAlert>{textOf(failure?.code, 'action')}</FormAlert>
      {asking ? (
        <fieldset
          ref={answers}
          tabIndex={-1}
          disabled={removing || locked}
          aria-labelledby={questionId}
          className="min-w-0 outline-none"
        >
          <p id={questionId} className="mb-3.5">
            <b>{question}</b> {t('final')}
          </p>
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={remove} className={redButtonClass}>
              {yes}
            </button>
            <button
              type="button"
              onClick={() => show(false)}
              className={whiteButtonClass}
            >
              {no}
            </button>
          </div>
        </fieldset>
      ) : (
        <button
          ref={start}
          type="button"
          onClick={ask}
          disabled={!ready || locked}
          className={`${whiteButtonClass} self-start text-red!`}
        >
          {label}
        </button>
      )}
    </>
  );
}
