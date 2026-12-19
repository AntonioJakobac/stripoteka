import type { ReactNode } from 'react';

type Props = { label: string; children: ReactNode };

/** A label with its value, inside a <dl>. */
export function Fact({ label, children }: Props) {
  return (
    <div>
      <dt className="text-[15px]">{label}</dt>
      <dd className="font-extrabold break-words">{children}</dd>
    </div>
  );
}
