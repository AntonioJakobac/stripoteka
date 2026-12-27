import { useTranslations } from 'next-intl';
import { EDITION_RECORDS } from '@/lib/admin-records';
import type { AdminEditionListItem } from '@/services/http/admin';
import { RecordLink } from './record-link';
import { type Column, RecordsTable } from './records-table';

const onlyWide = 'max-md:hidden';
const number = 'text-right whitespace-nowrap tabular-nums';

export function EditionsTable({
  editions,
}: {
  editions: AdminEditionListItem[];
}) {
  const t = useTranslations('RecordFields');
  const common = useTranslations('Common');
  const columns: Column<AdminEditionListItem>[] = [
    {
      name: t('title'),
      className: 'md:w-[38%]',
      cell: ({ id, title, series, year }) => (
        <>
          <RecordLink path={`${EDITION_RECORDS.path}/${id}`} name={title} />
          <span className="block text-[15px] leading-snug md:hidden">
            {[series.name, series.publisher.name, year]
              .filter((part) => part !== null)
              .join(', ')}
          </span>
        </>
      ),
    },
    {
      name: t('number'),
      className: number,
      cell: ({ number }) => number ?? '–',
    },
    {
      name: common('yearLabel'),
      className: `${number} ${onlyWide}`,
      cell: ({ year }) => year ?? '–',
    },
    {
      name: t('series'),
      className: `w-[22%] ${onlyWide}`,
      cell: ({ series }) => series.name,
    },
    {
      name: common('publisher'),
      className: `w-[20%] ${onlyWide}`,
      cell: ({ series }) => series.publisher.name,
    },
  ];

  return <RecordsTable columns={columns} items={editions} />;
}
