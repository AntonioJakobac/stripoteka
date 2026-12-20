import type { AdminEdition } from '@/services/http/admin';
import { type Column, RecordsTable } from './records-table';

const onlyWide = 'max-md:hidden';
const number = 'text-right whitespace-nowrap tabular-nums';

const COLUMNS: Column<AdminEdition>[] = [
  {
    name: 'Naslov',
    className: 'md:w-[38%]',
    cell: ({ title, series, year }) => (
      <>
        <span className="font-extrabold">{title}</span>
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

export function EditionsTable({ editions }: { editions: AdminEdition[] }) {
  return <RecordsTable columns={COLUMNS} items={editions} />;
}
