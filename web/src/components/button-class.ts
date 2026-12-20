const shape =
  'inline-block min-h-11 rounded-full border-3 border-ink px-5 leading-[42px] font-extrabold no-underline transition-[translate,box-shadow] duration-100 enabled:cursor-pointer motion-reduce:transition-none';

const press =
  'not-disabled:hover:-translate-0.5 not-disabled:active:translate-1 not-disabled:active:shadow-none disabled:opacity-60 disabled:shadow-none';

export const buttonClass = `${shape} ${press} bg-ink text-lamp shadow-[4px_4px_0_var(--color-armchair)] hover:text-lamp`;

export const whiteButtonClass = `${shape} ${press} bg-white text-ink shadow-button hover:text-ink`;

export const redButtonClass = `${shape} ${press} bg-armchair text-white shadow-button hover:text-white`;
