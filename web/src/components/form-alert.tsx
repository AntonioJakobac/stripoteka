import type { ReactNode } from 'react';

/** Always on the page, so screen readers notice when a message appears in it. */
export function FormAlert({ children }: { children?: ReactNode }) {
  return (
    <div role="alert" className="empty:hidden">
      {children && (
        <p className="rounded-row border-2 border-red bg-white px-5 py-3 font-bold text-red">
          {children}
        </p>
      )}
    </div>
  );
}
