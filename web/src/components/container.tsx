import type { ReactNode } from 'react';

type Props = { className?: string; children: ReactNode };

export function Container({ className = '', children }: Props) {
  return (
    <div
      className={`mx-auto w-full max-w-[1240px] px-[max(16px,4%)] ${className}`}
    >
      {children}
    </div>
  );
}
