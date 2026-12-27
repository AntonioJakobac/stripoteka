import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Container } from '@/components/container';
import type { RecordKind } from '@/lib/admin-records';

type Props = {
  kind: RecordKind;
  /** The name of the record that is being changed. Missing for a new one. */
  name?: string;
  children: ReactNode;
};

export function RecordPage({ kind, name, children }: Props) {
  const t = useTranslations('Admin');
  const records = useTranslations('Records');

  return (
    <Container className="pt-9 pb-16">
      <p className="font-bold">
        <Link href={kind.listPath}>{records(`${kind.id}.list`)}</Link> /{' '}
        {name === undefined ? t('newCrumb') : t('editCrumb')}
      </p>
      <h1 className="mt-0.5 mb-6 font-extrabold text-[clamp(32px,4.2vw,52px)] leading-[1.08]">
        {name ?? records(`${kind.id}.newOne`)}
      </h1>
      <div className="max-w-[860px]">{children}</div>
    </Container>
  );
}
