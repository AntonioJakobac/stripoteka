import { useTranslations } from 'next-intl';
import { whiteButtonClass } from '@/components/button-class';
import { focusOnShow } from '@/lib/focus-on-show';

type Props = {
  text?: string;
  /** Checks the same file again. Missing while its preview still holds. */
  onRetry?: () => void;
};

export function ImportFailure({ text, onRetry }: Props) {
  const t = useTranslations('Import');

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-row border-2 border-red bg-white px-5 py-3">
      <p
        ref={focusOnShow}
        tabIndex={-1}
        className="flex-[1_1_280px] font-bold text-red outline-none"
      >
        {text}
      </p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={whiteButtonClass}>
          {t('checkAgain')}
        </button>
      )}
    </div>
  );
}
