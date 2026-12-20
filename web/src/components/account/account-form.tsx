import type { ComponentProps, ReactNode } from 'react';
import { redButtonClass } from '@/components/button-class';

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
      <div role="alert" className="empty:hidden">
        {error && (
          <p className="rounded-row border-3 border-armchair px-5 py-3 font-bold text-armchair-dark">
            {error}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={!canSend}
        // Keeps Firefox from bringing the button back enabled after a reload.
        // React's types do not know this attribute on a button.
        {...{ autoComplete: 'off' }}
        className={`${redButtonClass} min-h-14 font-title text-lg font-normal`}
      >
        {button}
      </button>
    </form>
  );
}
