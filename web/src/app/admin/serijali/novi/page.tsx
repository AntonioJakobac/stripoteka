import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { SeriesForm } from '@/components/admin/series-form';
import { SERIES_RECORDS } from '@/lib/admin-records';
import { requireEditor } from '@/lib/require-editor';
import { adminPublishersApi } from '@/services/http/admin';

export const metadata: Metadata = { title: 'Novi serijal, urednički panel' };

export default async function NewSeriesPage() {
  const cookie = await requireEditor(`${SERIES_RECORDS.path}/novi`);
  const publishers = await adminPublishersApi.getList(cookie);

  return (
    <RecordPage kind={SERIES_RECORDS}>
      <SeriesForm publishers={publishers} />
    </RecordPage>
  );
}
