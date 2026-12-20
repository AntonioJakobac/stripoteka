'use client';

import { EDITION_RECORDS } from '@/lib/admin-records';
import { valuesOf } from '@/lib/edition-values';
import { type AdminEdition, adminEditionsApi } from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { type EditionChoices, EditionForm } from './edition-form';

type Props = { edition: AdminEdition; choices: EditionChoices };

export function EditEdition({ edition, choices }: Props) {
  return (
    <>
      <EditionForm
        edition={edition}
        initial={valuesOf(edition)}
        choices={choices}
      />
      <DeleteRecord
        api={adminEditionsApi}
        kind={EDITION_RECORDS}
        record={{ id: edition.id, name: edition.title }}
      />
    </>
  );
}
