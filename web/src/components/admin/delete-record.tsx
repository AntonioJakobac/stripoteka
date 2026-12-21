'use client';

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
  return (
    <section
      aria-label="Brisanje"
      className="mt-10 flex flex-col gap-4 rounded-card border-3 border-dashed border-ink px-5 py-5 md:px-6"
    >
      <ConfirmedRemoval
        api={api}
        id={record.id}
        label={`Obriši ${kind.one}`}
        question={`Obrisati ${kind.one} „${record.name}“?`}
        yes="Da, obriši"
        no="Ne briši"
        locked={locked}
        onRemoving={onRemoving}
        onRemoved={() => openAfterChange(kind.listPath)}
      />
    </section>
  );
}
