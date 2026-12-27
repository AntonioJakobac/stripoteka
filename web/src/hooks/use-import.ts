import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { CATALOG_STATUS_CODES, formErrorsFrom } from '@/lib/form-errors';
import {
  type ImportProblem,
  importProblemsFrom,
  importProblemText,
} from '@/lib/import-problems';
import { placeIn } from '@/lib/import-texts';
import type { ImportPreview, ImportResult } from '@/services/http/admin';
import { usePreviewImport, useSaveImport } from './queries/use-catalog';
import { useErrorTexts } from './use-error-texts';

const MAX_BYTES = 2 * 1024 * 1024;

export type ImportStep =
  /** `code` says why the chosen file was not sent. */
  | { kind: 'empty'; code?: string }
  | { kind: 'checking'; file: File }
  /** `code` says why the import was refused, although the preview still holds. */
  | { kind: 'checked'; file: File; preview: ImportPreview; code?: string }
  | { kind: 'importing'; file: File; preview: ImportPreview }
  | { kind: 'refused'; file: File; problems: ImportProblem[] }
  | { kind: 'failed'; file: File; code: string }
  | { kind: 'done'; result: ImportResult };

function problemOf({ name, size }: File) {
  if (!/\.(csv|json)$/i.test(name)) {
    return 'FILE_TYPE';
  }
  return size > MAX_BYTES ? 'FILE_TOO_BIG' : undefined;
}

/** Where an editor is with a file: choosing it, checking it, or importing it. */
export function useImport() {
  const [step, setStep] = useState<ImportStep>({ kind: 'empty' });
  const { mutateAsync: preview } = usePreviewImport();
  const { mutateAsync: save } = useSaveImport();
  const router = useRouter();
  const { isKnown, textOf } = useErrorTexts();
  const t = useTranslations('Import');
  const problemTexts = useTranslations('ImportProblems');
  const [isSent, setIsSent] = useState(false);

  const codeOf = (error: unknown) =>
    formErrorsFrom(error, isKnown, () => false, CATALOG_STATUS_CODES)[0].code;
  const problemsIn = (error: unknown, { name }: File) =>
    importProblemsFrom(error, (item) =>
      importProblemText(item, placeIn(name), {
        t,
        problems: problemTexts,
        textOf,
      }),
    );

  // Otherwise the back button shows the list without the new comics. Done on leaving,
  // since a failed refresh would replace the result of the import with an error page.
  useEffect(
    () => (isSent ? () => router.refresh() : undefined),
    [isSent, router],
  );

  const check = async (file: File) => {
    setStep({ kind: 'checking', file });
    try {
      setStep({ kind: 'checked', file, preview: await preview(file) });
    } catch (error) {
      const problems = problemsIn(error, file);
      setStep(
        problems
          ? { kind: 'refused', file, problems }
          : { kind: 'failed', file, code: codeOf(error) },
      );
    }
  };

  const choose = async (file: File) => {
    const code = problemOf(file);
    if (code) {
      setStep({ kind: 'empty', code });
      return;
    }
    setStep({ kind: 'checking', file });
    let copy: File;
    try {
      // Kept in memory, so what is imported is what was checked, even if the file changes.
      copy = new File([await file.arrayBuffer()], file.name);
    } catch {
      setStep({ kind: 'empty', code: 'FILE_BROKEN' });
      return;
    }
    await check(copy);
  };

  const confirm = async (file: File, shown: ImportPreview) => {
    setStep({ kind: 'importing', file, preview: shown });
    setIsSent(true);
    try {
      const { fingerprint } = shown;
      setStep({ kind: 'done', result: await save({ file, fingerprint }) });
    } catch (error) {
      const problems = problemsIn(error, file);
      const code = codeOf(error);
      if (problems) {
        setStep({ kind: 'refused', file, problems });
      } else if (code === 'SIGNED_OUT' || code === 'NOT_EDITOR') {
        setStep({ kind: 'checked', file, preview: shown, code });
      } else {
        const isChanged = code === 'IMPORT_CHANGED';
        setStep({
          kind: 'failed',
          file,
          // Without a clear answer, the comics may have been saved.
          code: isChanged ? code : 'IMPORT_UNKNOWN',
        });
      }
    }
  };

  return { step, check, choose, confirm };
}
