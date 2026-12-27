import type { Metadata } from 'next';
import { RecordPage } from '@/components/admin/record-page';
import { SeriesForm } from '@/components/admin/series-form';
import { SERIES_RECORDS } from '@/lib/admin-records';
import { adminTitle } from '@/lib/admin-title';
import { recordForEditor } from '@/lib/require-editor';
import { adminPublishersApi, adminSeriesApi } from '@/services/http/admin';

const getSeries = recordForEditor(SERIES_RECORDS, async (cookie, id) => {
  const [series, publishers] = await Promise.all([
    adminSeriesApi.getById(cookie, id),
    adminPublishersApi.getList(cookie),
  ]);
  return { series, publishers };
});

export async function generateMetadata({
  params,
}: PageProps<'/admin/serijali/[id]'>): Promise<Metadata> {
  // Asked for here too, so a record that does not exist gets the title of the 404 page.
  await getSeries((await params).id);
  return adminTitle(SERIES_RECORDS, 'edit');
}

export default async function EditSeriesPage({
  params,
}: PageProps<'/admin/serijali/[id]'>) {
  const { series, publishers } = await getSeries((await params).id);

  return (
    <RecordPage kind={SERIES_RECORDS} name={series.name}>
      <SeriesForm series={series} publishers={publishers} />
    </RecordPage>
  );
}
