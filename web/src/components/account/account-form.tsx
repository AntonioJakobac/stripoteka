import type { ComponentProps, ReactNode } from 'react';
import { FormAlert } from '@/components/form-alert';
import { SubmitButton } from '@/components/submit-button';

type Props = {
  formProps: ComponentProps<'form'>;
  error?: string;
  button: string;
  canSend: boolean;
  children: ReactNode;
};

export function AccountForm({
  formProps,
  error,
  button,
  canSend,
  children,
}: Props) {
  return (
    <form {...formProps} method="post" className="flex flex-col gap-4.5">
      {children}
      <FormAlert>{error}</FormAlert>
      <SubmitButton canSend={canSend}>{button}</SubmitButton>
    </form>
  );
}
