import type { ReactNode } from 'react';

type Props = {
  /** Who wrote it, for the letter in the circle. */
  name: string;
  /** Stands above the text. */
  children: ReactNode;
  text: string;
};

export function ReviewBubble({ name, children, text }: Props) {
  return (
    <div className="flex items-start gap-5.5">
      <span
        aria-hidden="true"
        className="grid size-14.5 flex-none place-items-center rounded-full border border-line bg-sand text-[22px] leading-none font-extrabold"
      >
        {Array.from(name)[0]?.toLocaleUpperCase('sr-Latn')}
      </span>
      <div className="relative min-w-0 flex-1 rounded-bubble border border-line bg-white px-5.5 py-4">
        <svg
          aria-hidden="true"
          viewBox="0 0 26 28"
          className="absolute top-4 -left-6 h-7 w-6.5"
        >
          <path
            d="M24 2 L2 8 L24 24"
            strokeLinejoin="round"
            className="fill-white stroke-line"
          />
          <path d="M23.5 3.5V23" strokeWidth="5" className="stroke-white" />
        </svg>
        {children}
        <p
          dir="auto"
          className="mt-1 text-lg wrap-anywhere whitespace-pre-line"
        >
          {text}
        </p>
      </div>
    </div>
  );
}
