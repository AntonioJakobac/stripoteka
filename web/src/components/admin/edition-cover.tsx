import { useTranslations } from 'next-intl';
import { useCallback, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { AdminCover, AdminEdition } from '@/services/http/admin';
import { CoverForm, type CoverStatus } from './cover-form';
import { FormCard } from './form-card';

type Props = {
  edition: AdminEdition;
  /** While the comic itself is being saved or deleted. */
  locked: boolean;
  onStatus: (status: CoverStatus) => void;
};

/**
 * What was saved after the page got its data. The back button opens the page with that same
 * old object, while a page that is loaded again brings a new one, with nothing to correct.
 */
const savedLater = new WeakMap<AdminEdition, { cover: AdminCover | null }>();

/** Saved apart from the rest of the edition, so nothing typed in the other form is touched. */
export function EditionCover({ edition, locked, onStatus }: Props) {
  const t = useTranslations('CoverForm');
  const [cover, setCover] = useState(
    (savedLater.get(edition) ?? edition).cover,
  );
  // A new round starts the form again, with what is saved.
  const [round, setRound] = useState(0);
  const [message, setMessage] = useState<string>();
  const messageRef = useRef<HTMLOutputElement>(null);
  const partRef = useRef<HTMLDivElement>(null);

  // The effect that calls this runs again whenever it changes.
  const report = useCallback(
    (status: CoverStatus) => {
      if (status !== 'saved') {
        setMessage(undefined);
      }
      onStatus(status);
    },
    [onStatus],
  );

  // The pressed button is gone with the old form, so the focus has to go somewhere.
  const finish = (saved: AdminCover | null) => {
    savedLater.set(edition, { cover: saved });
    flushSync(() => {
      setCover(saved);
      setRound(round + 1);
      setMessage(saved ? t('saved') : t('removed'));
    });
    messageRef.current?.focus();
  };

  const cancel = () => {
    flushSync(() => setRound(round + 1));
    partRef.current?.querySelector<HTMLElement>('[name=image]')?.focus();
  };

  return (
    <div ref={partRef} className="mt-10">
      <FormCard title={t('title')}>
        {message && (
          <output
            ref={messageRef}
            tabIndex={-1}
            className="block font-bold outline-none"
          >
            {message}
          </output>
        )}
        <CoverForm
          key={round}
          edition={edition}
          cover={cover}
          locked={locked}
          onStatus={report}
          onSaved={finish}
          onCancel={cancel}
        />
      </FormCard>
    </div>
  );
}
