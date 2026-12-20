import type { ReactNode } from 'react';

type Props = {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'password';
  autoComplete: string;
  autoCapitalize?: 'none';
  placeholder?: string;
  hint?: string;
  error?: ReactNode;
  readOnly: boolean;
  onValueChange: (value: string) => void;
  onBlur: () => void;
  /** Stands inside the field, at its right end. */
  button?: ReactNode;
};

export function FormField({
  name,
  label,
  hint,
  error,
  button,
  onValueChange,
  ...input
}: Props) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;

  return (
    <div>
      <label htmlFor={name} className="mb-2 block font-extrabold">
        {label}
      </label>
      <div className="relative">
        <input
          {...input}
          id={name}
          name={name}
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={
            [error && errorId, hint && hintId].filter(Boolean).join(' ') ||
            undefined
          }
          onChange={(event) => onValueChange(event.target.value)}
          className={`h-13 w-full rounded-full border-3 border-ink bg-white pl-[22px] outline-offset-2 outline-lamp placeholder:text-ink/70 focus:outline-3 aria-invalid:border-armchair ${button ? 'pr-16' : 'pr-[22px]'}`}
        />
        {button}
      </div>
      <div className="ml-[22px] text-[15px]">
        <div aria-live="polite">
          {error && (
            <p id={errorId} className="mt-1.5 font-bold text-armchair-dark">
              {error}
            </p>
          )}
        </div>
        {hint && (
          <p id={hintId} className="mt-1.5">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
