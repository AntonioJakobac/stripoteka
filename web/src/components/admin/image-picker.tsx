import type { ReactNode } from 'react';
import { whiteButtonClass } from '@/components/button-class';
import { useFileDrop } from '@/hooks/use-file-drop';

type Props = {
  /** The image to show. Without it, there is a frame to drop one in. */
  children?: ReactNode;
  error?: string;
  locked: boolean;
  onChoose: (file: File) => void;
};

export function ImagePicker({ children, error, locked, onChoose }: Props) {
  const { over, dropProps } = useFileDrop(onChoose, locked);

  return (
    <div {...dropProps} className="flex w-full max-w-60 min-w-0 flex-col gap-4">
      {children ? (
        <div className={over ? 'outline-3 outline-offset-2 outline-lamp' : ''}>
          {children}
        </div>
      ) : (
        <div
          className={`grid aspect-[5/7] place-content-center justify-items-center gap-3 rounded-row border-3 border-dashed border-ink p-5 text-center font-extrabold ${over ? 'bg-lamp' : 'bg-paper'}`}
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-12 fill-none stroke-ink stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <circle cx="9" cy="9" r="2" />
            <path d="m21 15-5-5L5 21" />
          </svg>
          Prevuci sliku ovde
        </div>
      )}
      <label
        className={`${whiteButtonClass} cursor-pointer text-center outline-offset-2 outline-lamp focus-within:outline-3 has-disabled:cursor-default has-disabled:opacity-60 has-disabled:shadow-none`}
      >
        {children ? 'Izaberi drugu sliku' : 'Izaberi sliku'}
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png,image/webp"
          disabled={locked}
          aria-invalid={!!error}
          aria-describedby={error ? 'image-error image-hint' : 'image-hint'}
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
      <div className="text-[15px]">
        <div aria-live="polite">
          {error && (
            <p id="image-error" className="mb-1.5 font-bold text-armchair-dark">
              {error}
            </p>
          )}
        </div>
        <p id="image-hint">
          JPG, PNG ili WebP do 10 MB, najmanje 1000 px po visini.
        </p>
      </div>
    </div>
  );
}
