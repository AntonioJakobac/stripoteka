import Form from 'next/form';
import { MAX_SEARCH_LENGTH } from '@/lib/search-query';

export function HeaderSearch() {
  return (
    <search className="min-w-0 max-lg:order-last max-lg:basis-full lg:max-w-100 lg:flex-[1_1_220px]">
      <Form
        action="/pretraga"
        className="flex rounded-control border border-field bg-white text-ink outline-offset-2 outline-white focus-within:outline-3"
      >
        <label htmlFor="header-q" className="sr-only">
          Pretraži katalog
        </label>
        <input
          id="header-q"
          name="q"
          type="search"
          maxLength={MAX_SEARCH_LENGTH}
          placeholder="Strip, serijal, autor ili izdavač"
          className="h-12 min-w-0 flex-1 pr-3 pl-5 outline-none placeholder:text-ink/70"
        />
        <button
          type="submit"
          aria-label="Traži u katalogu"
          className="grid w-14 flex-none cursor-pointer place-items-center rounded-r-[9px] border-l border-line bg-petrol-dark text-white hover:bg-petrol"
        >
          <svg
            aria-hidden
            width="22"
            height="22"
            viewBox="0 0 22 22"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          >
            <circle cx="9.5" cy="9.5" r="6.5" />
            <path d="M14.5 14.5l5 5" />
          </svg>
        </button>
      </Form>
    </search>
  );
}
