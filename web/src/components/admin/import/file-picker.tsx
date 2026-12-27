import { useTranslations } from 'next-intl';
import { buttonClass } from '@/components/button-class';
import { useFileDrop } from '@/hooks/use-file-drop';

type Props = {
  /** The file that is chosen now. */
  fileName?: string;
  error?: string;
  locked: boolean;
  onChoose: (file: File) => void;
};

export function FilePicker({ fileName, error, locked, onChoose }: Props) {
  const t = useTranslations('Import');
  const { over, dropProps } = useFileDrop(onChoose, locked);

  return (
    <div className="min-w-0 flex-[1_1_320px]">
      <label
        {...dropProps}
        className={`flex min-h-50 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-card border border-dashed border-field p-5 text-center outline-offset-2 outline-petrol focus-within:outline-3 has-disabled:cursor-default has-disabled:opacity-60 ${over ? 'bg-sand' : 'bg-white'}`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-11 fill-none stroke-ink stroke-[2.2]"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6M8 13h8M8 17h5" />
        </svg>
        <span className="max-w-full font-extrabold wrap-anywhere">
          {fileName ?? t('drop')}
        </span>
        <span className={buttonClass}>
          {fileName ? t('chooseOther') : t('choose')}
        </span>
        <input
          type="file"
          accept=".csv,.json,text/csv,application/json"
          disabled={locked}
          aria-invalid={!!error}
          aria-describedby={error && 'file-error'}
          onChange={({ target }) => {
            const [file] = target.files ?? [];
            if (file) {
              onChoose(file);
            }
            // Otherwise choosing the same file again would not be a change.
            target.value = '';
          }}
          className="sr-only"
        />
      </label>
      <div aria-live="polite">
        {error && (
          <p
            id="file-error"
            className="mt-2.5 ml-[22px] text-[15px] font-bold text-red"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
