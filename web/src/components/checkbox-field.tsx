import type { FieldProps } from './field-frame';

type Props = Pick<
  FieldProps,
  'name' | 'label' | 'readOnly' | 'onValueChange'
> & {
  defaultChecked?: boolean;
};

export function CheckboxField({
  name,
  label,
  defaultChecked,
  readOnly,
  onValueChange,
}: Props) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-control font-extrabold outline-offset-2 outline-petrol focus-within:outline-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        // A checkbox cannot be read-only.
        disabled={readOnly}
        onChange={(event) => onValueChange(event.target.checked ? 'on' : '')}
        className="size-6 flex-none accent-petrol"
      />
      {label}
    </label>
  );
}
