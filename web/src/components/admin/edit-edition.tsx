'use client';

import { useState } from 'react';
import type { CoverStatus } from '@/hooks/forms/use-cover-form';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { valuesOf } from '@/lib/edition-values';
import { type AdminEdition, adminEditionsApi } from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { EditionCover } from './edition-cover';
import { type EditionChoices, EditionForm } from './edition-form';

type Props = { edition: AdminEdition; choices: EditionChoices };

export function EditEdition({ edition, choices }: Props) {
  const [coverStatus, setCoverStatus] = useState<CoverStatus>('saved');

  return (
    <>
      <EditionForm
        edition={edition}
        initial={valuesOf(edition)}
        choices={choices}
        locked={coverStatus === 'sending'}
        // Saving opens another page, and the chosen image would be lost without a word.
        obstacle={
          coverStatus === 'unsaved'
            ? 'Korica nije sačuvana. Sačuvaj je ili poništi izbor.'
            : undefined
        }
      />
      <EditionCover
        edition={edition}
        status={coverStatus}
        onStatus={setCoverStatus}
      />
      <DeleteRecord
        api={adminEditionsApi}
        kind={EDITION_RECORDS}
        record={{ id: edition.id, name: edition.title }}
        locked={coverStatus === 'sending'}
      />
    </>
  );
}
