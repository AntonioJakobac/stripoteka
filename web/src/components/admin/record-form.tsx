import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ComponentProps, ReactNode } from 'react';
import { FormAlert } from '@/components/form-alert';
import { SubmitButton } from '@/components/submit-button';
import type { RecordKind } from '@/lib/admin-records';

type Props = {
  kind: RecordKind;
  formProps: ComponentProps<'form'>;
  error?: ReactNode;
  canSend: boolean;
  /** Stands next to the button that saves. */
  otherButton?: ReactNode;
  children: ReactNode;
};

export function RecordForm({
  kind,
  formProps,
  error,
  canSend,
  otherButton,
  children,
}: Props) {
  const common = useTranslations('Common');
  const records = useTranslations('Records');

  return (
    <form
      {...formProps}
      method="post"
      // Otherwise the back button brings back the choices from before saving.
      autoComplete="off"
      className="flex flex-col gap-6"
    >
      {children}
      <FormAlert>{error}</FormAlert>
      <div className="flex flex-wrap items-center gap-x-4.5 gap-y-4">
        <SubmitButton canSend={canSend}>
          {records(`${kind.id}.save`)}
        </SubmitButton>
        {otherButton}
        <Link href={kind.listPath} className="px-2 leading-11 font-extrabold">
          {common('cancel')}
        </Link>
      </div>
    </form>
  );
}
