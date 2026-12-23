'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { buttonClass } from '@/components/button-class';
import { MessagePage } from '@/components/message-page';

type Props = {
  /** Loads the page again. */
  retry: () => void;
  /** Only shows the page again, with the data it already has. */
  reset: () => void;
};

export default function ErrorPage({ retry, reset }: Props) {
  const query = useSearchParams().toString();
  const failedQuery = useRef(query);

  // Next clears the error only when the path changes, and another search is on the same path.
  useEffect(() => {
    if (query !== failedQuery.current) {
      failedQuery.current = query;
      reset();
    }
  }, [query, reset]);

  return (
    <>
      <title>Nešto je puklo | Stripoteka</title>
      <MessagePage
        title="Nešto je puklo, probaj ponovo"
        text="Stranica trenutno ne može da se učita. Obično proradi za koji minut."
      >
        <button type="button" onClick={() => retry()} className={buttonClass}>
          Probaj ponovo
        </button>
      </MessagePage>
    </>
  );
}
