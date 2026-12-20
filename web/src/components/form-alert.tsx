import type { ReactNode } from 'react';

/** Always on the page, so screen readers notice when a message appears in it. */
export function FormAlert({ children }: { children?: ReactNode }) {
  return (
    <div role="alert" className="empty:hidden">
      {children && (
        <p className="rounded-row border-3 border-armchair bg-white px-5 py-3 font-bold text-armchair-dark">
          {children}
        </p>
      )}
    </div>
  );
}
