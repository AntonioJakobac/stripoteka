import type { ReactNode } from 'react';
import Link from 'next/link';
import { redButtonClass } from '@/components/button-class';
import { Container } from '@/components/container';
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
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              className="mr-2.5 inline-block size-4 align-[-2px]"
            >
              <path
                d="M8 2v12M2 8h12"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            </svg>
            {newRecord.newOne}
          </Link>
        )}
      </div>
      {children}
    </Container>
  );
}
