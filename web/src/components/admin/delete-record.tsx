'use client';

import { useTranslations } from 'next-intl';
import type { RecordKind } from '@/lib/admin-records';
import { openAfterChange } from '@/lib/open-after-change';
import type { AdminApi } from '@/services/http/admin';
import { ConfirmedRemoval } from './confirmed-removal';

type Props = {
  api: AdminApi<never, unknown, unknown>;
  kind: RecordKind;
  record: { id: number; name: string };
  locked?: boolean;
  onRemoving?: (removing: boolean) => void;
};

export function DeleteRecord({ api, kind, record, locked, onRemoving }: Props) {
  const t = useTranslations('Removal');
  const records = useTranslations('Records');

  return (
    <section
      aria-label={t('label')}
      className="mt-10 flex flex-col gap-4 rounded-card border border-dashed border-field px-5 py-5 md:px-6"
    >
      <ConfirmedRemoval
        api={api}
        id={record.id}
        label={records(`${kind.id}.delete`)}
        question={records(`${kind.id}.deleteQuestion`, { name: record.name })}
        yes={t('yes')}
        no={t('no')}
        locked={locked}
        onRemoving={onRemoving}
        onRemoved={() => openAfterChange(kind.listPath)}
      />
    </section>
  );
}
