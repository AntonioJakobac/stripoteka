'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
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
  const t = useTranslations('Broken');
  const common = useTranslations('Common');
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
      <title>{`${t('pageTitle')} | Stripoteka`}</title>
      <MessagePage title={t('title')} text={t('text')}>
        <button type="button" onClick={() => retry()} className={buttonClass}>
          {common('retry')}
        </button>
      </MessagePage>
    </>
  );
}
