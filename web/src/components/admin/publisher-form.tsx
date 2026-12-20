'use client';

import { FormField } from '@/components/form-field';
import { TextAreaField } from '@/components/text-area-field';
import { usePublisherForm } from '@/hooks/forms/use-publisher-form';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminPublishersApi, type AdminPublisher } from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { FormCard } from './form-card';
import { RecordForm } from './record-form';

type Props = { publisher?: AdminPublisher };

export function PublisherForm({ publisher }: Props) {
  const { formProps, field, error, canSend } = usePublisherForm(publisher?.id);

  return (
    <>
      <RecordForm
        kind={PUBLISHER_RECORDS}
        formProps={formProps}
        error={error}
        canSend={canSend}
      >
        <FormCard>
          <FormField
            {...field('name')}
            label="Naziv"
            required
            autoComplete="off"
            defaultValue={publisher?.name}
          />
          <FormField
            {...field('website')}
            label="Sajt"
            type="url"
            autoComplete="off"
            placeholder="https://primer.rs"
            defaultValue={publisher?.website ?? undefined}
          />
          <TextAreaField
            {...field('description')}
            label="Opis"
            rows={5}
            defaultValue={publisher?.description ?? undefined}
          />
        </FormCard>
      </RecordForm>
      {publisher && (
        <DeleteRecord
          api={adminPublishersApi}
          kind={PUBLISHER_RECORDS}
          record={publisher}
        />
      )}
    </>
  );
}
