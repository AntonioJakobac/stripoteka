import {
  describedBy,
  fieldClass,
  FieldFrame,
  type FieldProps,
} from './field-frame';

type Props = FieldProps & {
  placeholder: string;
  options: { id: number | string; name: string }[];
};

export function SelectField({
  name,
  label,
  labelHidden,
  required,
  hint,
  error,
  placeholder,
  options,
  defaultValue,
  readOnly,
  onValueChange,
  onBlur,
}: Props) {
  const texts = { name, label, labelHidden, required, hint, error };

  return (
    <FieldFrame {...texts}>
      <select
        {...describedBy(texts)}
        defaultValue={defaultValue}
        // A select cannot be read-only.
        disabled={readOnly}
        onBlur={onBlur}
        onChange={(event) => onValueChange(event.target.value)}
        className={`${fieldClass} h-13 cursor-pointer appearance-none truncate rounded-control pr-12 pl-[22px]`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name}
          </option>
        ))}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        className="pointer-events-none absolute top-4.5 right-5 size-4"
      >
        <path
          d="M2 5l6 6 6-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </FieldFrame>
  );
}
