import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { FormAlert } from '@/components/form-alert';
import { SubmitButton } from '@/components/submit-button';
import type { RecordKind } from '@/lib/admin-records';

type Props = {
  kind: RecordKind;
  formProps: ComponentProps<'form'>;
  error?: string;
  canSend: boolean;
  children: ReactNode;
};

export function RecordForm({
  kind,
  formProps,
  error,
  canSend,
  children,
}: Props) {
  return (
    <form {...formProps} method="post" className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-card border-3 border-ink bg-white p-5 md:p-6">
        {children}
      </div>
      <FormAlert>{error}</FormAlert>
      <div className="flex flex-wrap items-center gap-x-4.5 gap-y-4">
        <SubmitButton canSend={canSend}>{`Sačuvaj ${kind.one}`}</SubmitButton>
        <Link href={kind.path} className="px-2 leading-11 font-extrabold">
          Odustani
        </Link>
      </div>
    </form>
  );
}
