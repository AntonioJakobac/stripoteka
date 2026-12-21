import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CoverStatus } from '@/hooks/forms/use-cover-form';
import type { AdminCover, AdminEdition } from '@/services/http/admin';
import { CoverForm } from './cover-form';
import { FormCard } from './form-card';

type Props = {
  edition: AdminEdition;
  status: CoverStatus;
  onStatus: (status: CoverStatus) => void;
};

/** Saved apart from the rest of the edition, so nothing typed in the other form is touched. */
export function EditionCover({ edition, status, onStatus }: Props) {
  const [cover, setCover] = useState(edition.cover);
  // A new round starts the form again, with what was just saved.
  const [round, setRound] = useState(0);
  const message = useRef<HTMLOutputElement>(null);

  const finish = (saved: AdminCover | null) => {
    flushSync(() => {
      setCover(saved);
      setRound(round + 1);
      onStatus('saved');
    });
    // The pressed button is gone with the old form.
    message.current?.focus();
  };

  return (
    <div className="mt-10">
      <FormCard title="Naslovna strana">
        {round > 0 && status === 'saved' && (
          <output
            ref={message}
            tabIndex={-1}
            className="block font-bold outline-none"
          >
            {cover ? 'Korica je sačuvana.' : 'Korica je uklonjena.'}
          </output>
        )}
        <CoverForm
          key={round}
          edition={edition}
          cover={cover}
          status={status}
          onStatus={onStatus}
          onSaved={finish}
        />
      </FormCard>
    </div>
  );
}
