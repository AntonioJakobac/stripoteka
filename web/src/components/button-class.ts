const shape =
  'inline-block min-h-11 rounded-control border px-5 leading-[46px] font-extrabold no-underline transition-[filter] duration-150 enabled:cursor-pointer not-disabled:hover:brightness-108 not-disabled:active:brightness-94 disabled:opacity-60 motion-reduce:transition-none';

export const buttonClass = `${shape} border-petrol bg-petrol text-white hover:text-white`;

export const whiteButtonClass = `${shape} border-field bg-white text-ink hover:text-ink`;

/** Only for the button that really deletes something. */
export const redButtonClass = `${shape} border-red bg-red text-white hover:text-white`;

/** On the dark header. */
export const headerButtonClass = `${shape} border-white bg-white text-petrol-dark hover:text-petrol-dark`;
