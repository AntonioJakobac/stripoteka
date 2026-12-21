'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { whiteButtonClass } from '@/components/button-class';
import { FormField } from '@/components/form-field';
import type { FormValues } from '@/hooks/forms/use-form';
import { SAVE_AND_NEXT, useEditionForm } from '@/hooks/forms/use-edition-form';
import { EDITION_RECORDS } from '@/lib/admin-records';
import type {
  AdminEdition,
  AdminPublisherListItem,
  AdminSeriesListItem,
} from '@/services/http/admin';
import { AuthorRows } from './author-rows';
import { FieldRow, FormCard } from './form-card';
import { RecordForm } from './record-form';
import { SeriesChoice } from './series-choice';
import { WorkChoice } from './work-choice';

/** What the form offers to choose from. */
export type EditionChoices = {
  series: AdminSeriesListItem[];
  publishers: AdminPublisherListItem[];
  /** Only names, because the form sends a name and the server finds the author. */
  authors: string[];
};

type Props = {
  /** Missing for a new edition. */
  edition?: AdminEdition;
  initial: FormValues;
  choices: EditionChoices;
  onSavedForNext?: (edition: AdminEdition) => void;
  onEdit?: () => void;
  focusOnTitle?: boolean;
  /** While something else on the page is being sent. */
  locked?: boolean;
  onSending?: (sending: boolean) => void;
  /** What has to be finished before saving. Shown in place of sending. */
  obstacle?: string;
};

export function EditionForm({
  edition,
  initial,
  choices,
  onSavedForNext,
  onEdit,
  focusOnTitle = false,
  locked = false,
  onSending,
  obstacle,
}: Props) {
  const form = useEditionForm({ edition, initial, onSavedForNext });
  const {
    field,
    formProps,
    error,
    existingSlug,
    canSend,
    canSaveForNext,
    sending,
  } = form;
  const [stopped, setStopped] = useState(false);
  if (stopped && !obstacle) {
    setStopped(false);
  }
  const number = { autoComplete: 'off', inputMode: 'numeric' } as const;

  useEffect(() => onSending?.(sending), [onSending, sending]);

  // Without a scroll, because the message about saving is next to the buttons.
  useEffect(() => {
    if (focusOnTitle) {
      document.getElementById('title')?.focus({ preventScroll: true });
    }
  }, [focusOnTitle]);

  return (
    <RecordForm
      kind={EDITION_RECORDS}
      formProps={{
        ...formProps,
        onChange: onEdit,
        onSubmit: (event) => {
          setStopped(!!obstacle);
          if (obstacle) {
            event.preventDefault();
          } else {
            void formProps.onSubmit(event);
          }
        },
      }}
      canSend={canSend && !locked}
      error={
        (stopped && obstacle) ||
        (error && (
          <>
            {error}
            {existingSlug && (
              <>
                {' '}
                <Link href={`/strip/${existingSlug}`}>Otvori taj strip</Link>
              </>
            )}
          </>
        ))
      }
      otherButton={
        onSavedForNext && (
          <button
            type="submit"
            value={SAVE_AND_NEXT}
            disabled={!canSaveForNext}
            className={`${whiteButtonClass} min-h-14`}
          >
            Sačuvaj i unesi sledeći broj
          </button>
        )
      }
    >
      <FormCard title="Izdanje">
        <FormField
          {...field('title')}
          label="Naslov"
          required
          autoComplete="off"
        />
        <SeriesChoice form={form} choices={choices}>
          <FormField {...field('number')} {...number} label="Broj" />
        </SeriesChoice>
        <FieldRow>
          <FormField {...field('year')} {...number} label="Godina" />
          <FormField {...field('pageCount')} {...number} label="Broj strana" />
        </FieldRow>
      </FormCard>
      <FormCard
        title="Autori"
        text="Ista osoba može imati više uloga, svaka ide u svoj red."
      >
        <AuthorRows form={form} suggestions={choices.authors} />
      </FormCard>
      <FormCard
        title="Delo"
        text="Delo je originalna priča. Kad ista priča izađe ponovo, u drugom povezu ili kod drugog izdavača, poveži oba izdanja sa istim delom."
      >
        <WorkChoice form={form} current={edition?.work} />
      </FormCard>
    </RecordForm>
  );
}
