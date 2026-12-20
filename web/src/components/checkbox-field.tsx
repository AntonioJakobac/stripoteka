import type { FieldProps } from './field-frame';

type Props = Pick<FieldProps, 'name' | 'label' | 'onValueChange'> & {
  defaultChecked?: boolean;
};

export function CheckboxField({
  name,
  label,
  defaultChecked,
  onValueChange,
}: Props) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-full font-extrabold outline-offset-2 outline-lamp focus-within:outline-3">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        onChange={(event) => onValueChange(event.target.checked ? 'on' : '')}
        className="size-6 flex-none accent-armchair"
      />
      {label}
    </label>
  );
}
