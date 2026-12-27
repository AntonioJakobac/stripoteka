import { useMessages, useTranslations } from 'next-intl';

/** Where the same code needs another text: „Ime“ of an author, not „Naziv“. */
export type ErrorPlace = 'author' | 'signUp' | 'action';

export const WEBSITE_EXAMPLE = 'https://primer.rs';

/** What the texts mention, but no translation may change. */
export const EXAMPLES = {
  website: WEBSITE_EXAMPLE,
  author: 'Vesna Murat:scenario',
  writer: 'scenario',
  artist: 'crtež',
  colorist: 'boja',
};

/** What the site says for each error code; the tables are in docs/specs. */
export function useErrorTexts() {
  const { Errors, ErrorsFor } = useMessages();
  const translate = useTranslations();

  /** The only place that decides whether a code from the server means anything to the site. */
  const isKnown = (code: unknown): code is keyof typeof Errors =>
    typeof code === 'string' && Object.hasOwn(Errors, code);

  /** Without a text for a code that is only for us, like the one of a cover that is being checked. */
  const textOf = (code: string | undefined, place?: ErrorPlace) => {
    if (!isKnown(code)) {
      return undefined;
    }
    const hasOwnText = place && Object.hasOwn(ErrorsFor[place], code);
    const key = hasOwnText ? `ErrorsFor.${place}.${code}` : `Errors.${code}`;
    // The type cannot follow a key that is put together.
    return translate(key as 'Errors.AUTHOR_FORMAT', EXAMPLES);
  };

  return { isKnown, textOf };
}
