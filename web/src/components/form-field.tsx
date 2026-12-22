import type { ReactNode } from 'react';
import {
  describedBy,
  fieldClass,
  FieldFrame,
  type FieldProps,
} from './field-frame';

type Props = FieldProps & {
  type?: 'text' | 'email' | 'password' | 'url';
  autoComplete: string;
  autoCapitalize?: 'none';
  inputMode?: 'numeric';
  placeholder?: string;
  /** The id of a <datalist> with suggestions. */
  list?: string;
  /** Stands inside the field, at its right end. */
  button?: ReactNode;
};

export function FormField({
  name,
  label,
  labelHidden,
  required,
  hint,
  error,
  button,
  onValueChange,
  ...input
}: Props) {
  const texts = { name, label, labelHidden, required, hint, error };

  return (
    <FieldFrame {...texts}>
      <input
        {...input}
        {...describedBy(texts)}
        spellCheck={false}
        onChange={(event) => onValueChange(event.target.value)}
        className={`${fieldClass} h-13 rounded-control pl-[22px] ${button ? 'pr-16' : 'pr-[22px]'}`}
      />
      {button}
    </FieldFrame>
  );
}
