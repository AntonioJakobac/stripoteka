'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { redButtonClass, whiteButtonClass } from '@/components/button-class';
import { FormAlert } from '@/components/form-alert';
import { useDeleteRecord } from '@/hooks/queries/use-catalog';
import { useReady } from '@/hooks/use-ready';
import type { RecordKind } from '@/lib/admin-records';
import { errorTexts } from '@/lib/error-texts';
import { CATALOG_STATUS_CODES, formErrorsFrom } from '@/lib/form-errors';
import { openAfterChange } from '@/lib/open-after-change';
import type { AdminApi } from '@/services/http/admin';

type Props = {
  api: AdminApi<never, unknown, unknown>;
  kind: RecordKind;
  record: { id: number; name: string };
};

const texts: typeof errorTexts = {
  ...errorTexts,
  SIGNED_OUT:
    'Prijava je istekla. Prijavi se u novoj kartici, pa probaj ponovo.',
};

const textOf = (error: unknown) =>
  texts[formErrorsFrom(error, () => false, CATALOG_STATUS_CODES)[0].code];

export function DeleteRecord({ api, kind, record }: Props) {
  const ready = useReady();
  const [asking, setAsking] = useState(false);
  // Not from the mutation, which changes too late to stop a fast second click.
  const [removing, setRemoving] = useState(false);
  const question = useRef<HTMLFieldSetElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const { mutate, reset, error } = useDeleteRecord(api, record.id);

  // The pressed button disappears, so the focus has to go to what replaced it.
  const show = (next: boolean) => {
    flushSync(() => setAsking(next));
    (next ? question : start).current?.focus();
  };

  const ask = () => {
    reset();
    show(true);
  };

  const remove = () => {
    setRemoving(true);
    mutate(undefined, {
      onSuccess: () => openAfterChange(kind.path),
      onError: () => {
        setRemoving(false);
        show(false);
      },
    });
  };

  return (
    <section
      aria-label="Brisanje"
      className="mt-10 flex flex-col gap-4 rounded-card border-3 border-dashed border-ink px-5 py-5 md:px-6"
    >
      <FormAlert>{error && textOf(error)}</FormAlert>
      {asking ? (
        <fieldset
          ref={question}
          tabIndex={-1}
          disabled={removing}
          aria-labelledby="delete-question"
          className="min-w-0 outline-none"
        >
          <p id="delete-question" className="mb-3.5">
            <b>
              Obrisati {kind.one} „{record.name}“?
            </b>{' '}
            Ovo ne može da se vrati.
          </p>
          <div className="flex flex-wrap gap-4">
            <button type="button" onClick={remove} className={redButtonClass}>
              Da, obriši
            </button>
            <button
              type="button"
              onClick={() => show(false)}
              className={whiteButtonClass}
            >
              Ne briši
            </button>
          </div>
        </fieldset>
      ) : (
        <button
          ref={start}
          type="button"
          onClick={ask}
          disabled={!ready}
          className={`${whiteButtonClass} self-start text-armchair-dark!`}
        >
          Obriši {kind.one}
        </button>
      )}
    </section>
  );
}
