import type { ReactNode } from 'react';

export type Column<Item> = {
  name: string;
  cell: (item: Item) => ReactNode;
  className?: string;
};

type Props<Item> = { columns: Column<Item>[]; items: Item[] };

/** The first column names the row, for screen readers too. */
export function RecordsTable<Item extends { id: number }>({
  columns,
  items,
}: Props<Item>) {
  const [first, ...others] = columns;

  return (
    <table className="w-full border-separate border-spacing-0 overflow-clip rounded-card border-3 border-ink bg-white">
      <thead>
        <tr className="bg-sky text-left">
          {columns.map(({ name, className = '' }) => (
            <th
              key={name}
              scope="col"
              className={`border-b-3 border-ink px-[18px] py-2.5 font-extrabold ${className}`}
            >
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="[&>tr:not(:last-child)>*]:border-b-2 [&>tr>*]:border-paper">
        {items.map((item) => (
          <tr key={item.id}>
            <th
              scope="row"
              className={`px-[18px] py-3.5 text-left font-normal ${first.className ?? ''}`}
            >
              {first.cell(item)}
            </th>
            {others.map(({ name, cell, className = '' }) => (
              <td key={name} className={`px-[18px] py-3.5 ${className}`}>
                {cell(item)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
