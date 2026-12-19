'use client';

import { buttonClass } from '@/components/button-class';
import { MessagePage } from '@/components/message-page';

export default function ErrorPage({ retry }: { retry: () => void }) {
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
