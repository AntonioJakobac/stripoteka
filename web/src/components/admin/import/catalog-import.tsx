'use client';

import { useTranslations } from 'next-intl';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { useImport } from '@/hooks/use-import';
import { useReady } from '@/hooks/use-ready';
import { FileHelp } from './file-help';
import { FilePicker } from './file-picker';
import { ImportDone } from './import-done';
import { ImportFailure } from './import-failure';
import { ImportPreview } from './import-preview';
import { ImportProblems } from './import-problems';

export function CatalogImport() {
  const t = useTranslations('Import');
  const ready = useReady();
  const { textOf } = useErrorTexts();
  const { step, check, choose, confirm } = useImport();
  const isBusy = step.kind === 'checking' || step.kind === 'importing';

  return (
    <>
      <div className="flex flex-wrap items-start gap-6">
        <FilePicker
          fileName={'file' in step ? step.file.name : undefined}
          error={
            step.kind === 'empty' ? textOf(step.code, 'action') : undefined
          }
          locked={!ready || isBusy}
          onChoose={(file) => void choose(file)}
        />
        <FileHelp open={step.kind === 'empty'} />
      </div>
      {/* Always on the page, so screen readers notice when the text appears in it. */}
      <output className="block">
        {step.kind === 'checking' && (
          <span className="mt-6 flex items-center gap-3 rounded-row border border-line bg-white px-5 py-3 font-extrabold">
            <Spinner />
            {t('checking')}
          </span>
        )}
      </output>
      {step.kind === 'done' && <ImportDone result={step.result} />}
      {step.kind === 'refused' && (
        <ImportProblems fileName={step.file.name} problems={step.problems} />
      )}
      {step.kind === 'failed' && (
        <ImportFailure
          text={textOf(step.code, 'action')}
          onRetry={() => void check(step.file)}
        />
      )}
      {step.kind === 'checked' && step.code && (
        <ImportFailure text={textOf(step.code, 'action')} />
      )}
      {(step.kind === 'checked' || step.kind === 'importing') && (
        <ImportPreview
          fileName={step.file.name}
          preview={step.preview}
          importing={step.kind === 'importing'}
          onConfirm={() => void confirm(step.file, step.preview)}
        />
      )}
    </>
  );
}

function Spinner() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6 animate-spin fill-none stroke-[3.5] motion-reduce:animate-none"
    >
      <circle cx="12" cy="12" r="9" className="stroke-sand" />
      <path
        d="M12 3a9 9 0 0 1 9 9"
        strokeLinecap="round"
        className="stroke-ink"
      />
    </svg>
  );
}
