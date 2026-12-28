import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { whiteButtonClass } from '@/components/button-class';
import { FormAlert } from '@/components/form-alert';
import { Question } from '@/components/question';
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
  yes?: string;
  no?: string;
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
  const [asking, setAsking] = useState(false);
  // Not from the mutation, which changes too late to stop a fast second click.
  const [removing, setRemoving] = useState(false);
  const start = useRef<HTMLButtonElement>(null);
  const { mutate, reset, error } = useDeleteRecord(api, id);

  const [failure] = error
    ? formErrorsFrom(error, isKnown, () => false, CATALOG_STATUS_CODES)
    : [];

  // The pressed button disappears, so the focus has to go to what replaced it.
  const close = () => {
    flushSync(() => setAsking(false));
    start.current?.focus();
  };

  const ask = () => {
    reset();
    setAsking(true);
  };

  const remove = () => {
    setRemoving(true);
    onRemoving?.(true);
    mutate(undefined, {
      onSuccess: onRemoved,
      onError: () => {
        setRemoving(false);
        onRemoving?.(false);
        close();
      },
    });
  };

  return (
    <>
      <FormAlert>{textOf(failure?.code, 'action')}</FormAlert>
      {asking ? (
        <Question
          text={question}
          note={t('final')}
          yes={yes}
          no={no}
          locked={removing || locked}
          onYes={remove}
          onNo={close}
        />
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
