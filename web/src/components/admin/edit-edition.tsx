'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EDITION_RECORDS } from '@/lib/admin-records';
import { valuesOf } from '@/lib/edition-values';
import { type AdminEdition, adminEditionsApi } from '@/services/http/admin';
import type { CoverStatus } from './cover-form';
import { DeleteRecord } from './delete-record';
import { EditionCover } from './edition-cover';
import { type EditionChoices, EditionForm } from './edition-form';

type Props = { edition: AdminEdition; choices: EditionChoices };

export function EditEdition({ edition, choices }: Props) {
  const t = useTranslations('EditionForm');
  const [coverStatus, setCoverStatus] = useState<CoverStatus>('saved');
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  return (
    <>
      <EditionForm
        edition={edition}
        initial={valuesOf(edition)}
        choices={choices}
        locked={deleting || coverStatus === 'sending'}
        onSending={setSaving}
        // Saving opens another page, and the cover would be lost without a word.
        obstacle={coverStatus === 'unsaved' ? t('coverUnsaved') : undefined}
      />
      <EditionCover
        edition={edition}
        locked={saving || deleting}
        onStatus={setCoverStatus}
      />
      <DeleteRecord
        api={adminEditionsApi}
        kind={EDITION_RECORDS}
        record={{ id: edition.id, name: edition.title }}
        locked={saving || coverStatus === 'sending'}
        onRemoving={setDeleting}
      />
    </>
  );
}
