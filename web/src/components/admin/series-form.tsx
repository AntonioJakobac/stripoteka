'use client';

import { CheckboxField } from '@/components/checkbox-field';
import { FormField } from '@/components/form-field';
import { SelectField } from '@/components/select-field';
import { TextAreaField } from '@/components/text-area-field';
import { useSeriesForm } from '@/hooks/forms/use-series-form';
import { SERIES_RECORDS } from '@/lib/admin-records';
import {
  adminSeriesApi,
  type AdminPublisherListItem,
  type AdminSeries,
} from '@/services/http/admin';
import { DeleteRecord } from './delete-record';
import { FormCard } from './form-card';
import { RecordForm } from './record-form';

type Props = { series?: AdminSeries; publishers: AdminPublisherListItem[] };

export function SeriesForm({ series, publishers }: Props) {
  const { formProps, field, error, canSend } = useSeriesForm(series?.id);

  return (
    <>
      <RecordForm
        kind={SERIES_RECORDS}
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
            defaultValue={series?.name}
          />
          <SelectField
            {...field('publisherId')}
            label="Izdavač"
            required
            placeholder="Izaberi izdavača"
            options={publishers}
            defaultValue={series && String(series.publisher.id)}
          />
          <CheckboxField
            {...field('finished')}
            label="Serijal je završen"
            defaultChecked={series?.finished}
          />
          <TextAreaField
            {...field('altNames')}
            label="Drugi nazivi"
            hint="Svaki u svom redu, najviše 10."
            rows={4}
            defaultValue={series?.altNames.join('\n')}
          />
          <TextAreaField
            {...field('description')}
            label="Opis"
            rows={5}
            defaultValue={series?.description ?? undefined}
          />
        </FormCard>
      </RecordForm>
      {series && (
        <DeleteRecord
          api={adminSeriesApi}
          kind={SERIES_RECORDS}
          record={series}
        />
      )}
    </>
  );
}
