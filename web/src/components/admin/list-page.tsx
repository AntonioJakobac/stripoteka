import type { ReactNode } from 'react';
import Link from 'next/link';
import { redButtonClass } from '@/components/button-class';
import { Container } from '@/components/container';
import { PlusIcon } from '@/components/plus-icon';
import type { RecordKind } from '@/lib/admin-records';

type Props = {
  title: string;
  /** What the button next to the title adds. */
  newRecord?: RecordKind;
  children: ReactNode;
};

export function ListPage({ title, newRecord, children }: Props) {
  return (
    <Container className="pt-9 pb-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="font-title text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
          {title}
        </h1>
        {newRecord && (
          <Link href={`${newRecord.path}/novi`} className={redButtonClass}>
            <PlusIcon />
            {newRecord.newOne}
          </Link>
        )}
      </div>
      {children}
    </Container>
  );
}
