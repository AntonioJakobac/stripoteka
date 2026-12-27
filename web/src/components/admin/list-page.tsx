import type { ReactNode } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/button-class';
import { Container } from '@/components/container';
import { PlusIcon } from '@/components/plus-icon';
import type { RecordKind } from '@/lib/admin-records';

type Props = {
  title: string;
  /** What the button next to the title adds. */
  newRecord?: RecordKind;
  /** Stands before the button for a new record. */
  otherButton?: ReactNode;
  children: ReactNode;
};

export function ListPage({ title, newRecord, otherButton, children }: Props) {
  const records = useTranslations('Records');

  return (
    <Container className="pt-9 pb-16">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 className="font-extrabold text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
          {title}
        </h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 empty:hidden">
          {otherButton}
          {newRecord && (
            <Link href={`${newRecord.path}/novi`} className={buttonClass}>
              <PlusIcon />
              {records(`${newRecord.id}.newOne`)}
            </Link>
          )}
        </div>
      </div>
      {children}
    </Container>
  );
}
