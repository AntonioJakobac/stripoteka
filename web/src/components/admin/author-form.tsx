'use client';

import { useTranslations } from 'next-intl';
import { FormField } from '@/components/form-field';
import { useAuthorForm } from '@/hooks/forms/use-author-form';
import { AUTHOR_RECORDS } from '@/lib/admin-records';
import { adminAuthorsApi, type AdminAuthor } from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { FormCard } from './form-card';
import { RecordForm } from './record-form';

type Props = { author?: AdminAuthor };

export function AuthorForm({ author }: Props) {
  const t = useTranslations('RecordFields');
  const { formProps, field, error, canSend } = useAuthorForm(author?.id);

  return (
    <>
      <RecordForm
        kind={AUTHOR_RECORDS}
        formProps={formProps}
        error={error}
        canSend={canSend}
      >
        <FormCard>
          <FormField
            {...field('name')}
            label={t('authorName')}
            required
            autoComplete="off"
            defaultValue={author?.name}
          />
        </FormCard>
      </RecordForm>
      {author && (
        <DeleteRecord
          api={adminAuthorsApi}
          kind={AUTHOR_RECORDS}
          record={author}
        />
      )}
    </>
  );
}
