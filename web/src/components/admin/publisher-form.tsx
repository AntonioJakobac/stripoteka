'use client';

import { useTranslations } from 'next-intl';
import { FormField } from '@/components/form-field';
import { TextAreaField } from '@/components/text-area-field';
import { usePublisherForm } from '@/hooks/forms/use-publisher-form';
import { WEBSITE_EXAMPLE } from '@/hooks/use-error-texts';
import { PUBLISHER_RECORDS } from '@/lib/admin-records';
import { adminPublishersApi, type AdminPublisher } from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { FormCard } from './form-card';
import { RecordForm } from './record-form';

type Props = { publisher?: AdminPublisher };

export function PublisherForm({ publisher }: Props) {
  const t = useTranslations('RecordFields');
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
            label={t('name')}
            required
            autoComplete="off"
            defaultValue={publisher?.name}
          />
          <FormField
            {...field('website')}
            label={t('website')}
            type="url"
            autoComplete="off"
            placeholder={WEBSITE_EXAMPLE}
            defaultValue={publisher?.website ?? undefined}
          />
          <TextAreaField
            {...field('description')}
            label={t('description')}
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
