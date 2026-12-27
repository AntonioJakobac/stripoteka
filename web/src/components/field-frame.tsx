import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

/** What every kind of field gets from `useForm` and from its form. */
export type FieldProps = {
  name: string;
  label: string;
  /** For screen readers only, when the place of the field already says what it is. */
  labelHidden?: boolean;
  required?: boolean;
  hint?: string;
  error?: ReactNode;
  defaultValue?: string;
  readOnly: boolean;
  onValueChange: (value: string) => void;
  onBlur: () => void;
};

export const fieldClass =
  'w-full border border-field bg-white outline-offset-2 outline-petrol placeholder:text-ink/70 focus:outline-3 aria-invalid:border-red';

type Texts = Pick<
  FieldProps,
  'name' | 'label' | 'labelHidden' | 'hint' | 'error' | 'required'
>;

/** Attributes that connect the input with the texts in its frame. */
export const describedBy = ({ name, hint, error, required }: Texts) => ({
  id: name,
  name,
  'aria-required': required,
  'aria-invalid': !!error,
  'aria-describedby':
    [error && `${name}-error`, hint && `${name}-hint`]
      .filter(Boolean)
      .join(' ') || undefined,
});

/** The label above an input, and its error and hint below. */
export function FieldFrame({
  name,
  label,
  labelHidden,
  required,
  hint,
  error,
  children,
}: Texts & { children: ReactNode }) {
  const t = useTranslations('Fields');

  return (
    <div>
      <label
        htmlFor={name}
        className={labelHidden ? 'sr-only' : 'mb-2 block font-extrabold'}
      >
        {label}
        {required && (
          <span className="text-[15px] font-normal"> {t('required')}</span>
        )}
      </label>
      <div className="relative">{children}</div>
      <div className="ml-[22px] text-[15px]">
        <div aria-live="polite">
          {error && (
            <p id={`${name}-error`} className="mt-1.5 font-bold text-red">
              {error}
            </p>
          )}
        </div>
        {hint && (
          <p id={`${name}-hint`} className="mt-1.5">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
