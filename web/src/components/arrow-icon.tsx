const PATHS = {
  up: 'M8 11V2M4 6l4-4 4 4M2 14h12',
  down: 'M8 2v9M4 7l4 4 4-4M2 14h12',
};

/** Stands before the text of a button that takes a file in or gives one out. */
export function ArrowIcon({ direction }: { direction: keyof typeof PATHS }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mr-2.5 inline-block size-4 align-[-2px]"
    >
      <path
        d={PATHS[direction]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
