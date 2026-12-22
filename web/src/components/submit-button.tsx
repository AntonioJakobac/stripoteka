import { buttonClass } from './button-class';

type Props = { canSend: boolean; children: string };

export function SubmitButton({ canSend, children }: Props) {
  return (
    <button
      type="submit"
      disabled={!canSend}
      // Keeps Firefox from bringing the button back enabled after a reload.
      // React's types do not know this attribute on a button.
      {...{ autoComplete: 'off' }}
      className={`${buttonClass} min-h-14 px-7 text-lg`}
    >
      {children}
    </button>
  );
}
