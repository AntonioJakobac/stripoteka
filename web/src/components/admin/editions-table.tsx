import { EDITION_RECORDS } from '@/lib/admin-records';
import type { AdminEditionListItem } from '@/services/http/admin';
import { RecordLink } from './record-link';
import { type Column, RecordsTable } from './records-table';

const onlyWide = 'max-md:hidden';
const number = 'text-right whitespace-nowrap tabular-nums';

const COLUMNS: Column<AdminEditionListItem>[] = [
  {
    name: 'Naslov',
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
  { name: 'Broj', className: number, cell: ({ number }) => number ?? '–' },
  {
    name: 'Godina',
    className: `${number} ${onlyWide}`,
    cell: ({ year }) => year ?? '–',
  },
  {
    name: 'Serijal',
    className: `w-[22%] ${onlyWide}`,
    cell: ({ series }) => series.name,
  },
  {
    name: 'Izdavač',
    className: `w-[20%] ${onlyWide}`,
    cell: ({ series }) => series.publisher.name,
  },
];

export function EditionsTable({
  editions,
}: {
  editions: AdminEditionListItem[];
}) {
  return <RecordsTable columns={COLUMNS} items={editions} />;
}
