import { type SeriesForm, seriesSchema } from '@stripoteka/schemas';
import { SERIES_RECORDS } from '@/lib/admin-records';
import { adminSeriesApi } from '@/services/http/admin';
import type { FormValues } from './use-form';
import { useRecordForm } from './use-record-form';

const read = (values: FormValues) => ({
  ...values,
  publisherId: Number(values.publisherId),
  altNames: values.altNames?.split('\n'),
  finished: !!values.finished,
});

export const useSeriesForm = (id?: number) =>
  useRecordForm<SeriesForm>({
    api: adminSeriesApi,
    kind: SERIES_RECORDS,
    id,
    schema: seriesSchema,
    read,
    // Two publishers may have series with the same name.
    related: ['publisherId', 'name'],
  });
