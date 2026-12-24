import type { ReactNode } from 'react';

type Props = { title: string; text?: ReactNode };

export function EmptyList({ title, text }: Props) {
  return (
    <div className="rounded-card border border-dashed border-field px-6 py-10 text-center">
      <h2 className="font-extrabold text-2xl leading-tight">{title}</h2>
      {text && <p className="mt-1.5">{text}</p>}
    </div>
  );
}
