import {
  describedBy,
  fieldClass,
  FieldFrame,
  type FieldProps,
} from './field-frame';

type Props = FieldProps & { rows: number };

export function TextAreaField({
  name,
  label,
  required,
  hint,
  error,
  onValueChange,
  ...textArea
}: Props) {
  const texts = { name, label, required, hint, error };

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
