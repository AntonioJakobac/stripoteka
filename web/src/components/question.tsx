import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { redButtonClass, whiteButtonClass } from '@/components/button-class';
import { focusOnShow } from '@/lib/focus-on-show';

type Props = {
  text: string;
  /** Stands after the question. */
  note?: string;
  yes?: string;
  no?: string;
  locked?: boolean;
  onYes: () => void;
  onNo: () => void;
};

/** Asks before something is deleted. It takes the focus from the button that opened it. */
export function Question({
  text,
  note,
  yes,
  no,
  locked = false,
  onYes,
  onNo,
}: Props) {
  const t = useTranslations('Removal');
  const id = useId();

  return (
    <fieldset
      ref={focusOnShow}
      tabIndex={-1}
      disabled={locked}
      aria-labelledby={id}
      className="min-w-0 outline-none"
    >
      <p id={id} className="mb-3.5">
        <b>{text}</b> {note}
      </p>
      <div className="flex flex-wrap gap-4">
        <button type="button" onClick={onYes} className={redButtonClass}>
          {yes ?? t('yes')}
        </button>
        <button type="button" onClick={onNo} className={whiteButtonClass}>
          {no ?? t('no')}
        </button>
      </div>
    </fieldset>
  );
}
