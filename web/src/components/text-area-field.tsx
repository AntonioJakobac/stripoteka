import {
  describedBy,
  fieldClass,
  FieldFrame,
  type FieldProps,
} from './field-frame';

type Props = FieldProps & { rows: number; placeholder?: string };

export function TextAreaField({
  name,
  label,
  labelHidden,
  required,
  hint,
  error,
  onValueChange,
  ...textArea
}: Props) {
  const texts = { name, label, labelHidden, required, hint, error };

  return (
    <FieldFrame {...texts}>
      <textarea
        {...textArea}
        {...describedBy(texts)}
        onChange={(event) => onValueChange(event.target.value)}
        className={`${fieldClass} block resize-y rounded-card px-[19px] py-3`}
      />
    </FieldFrame>
  );
}
