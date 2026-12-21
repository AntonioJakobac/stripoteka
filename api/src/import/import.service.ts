import { HttpStatus, Injectable } from '@nestjs/common';
import { apiError } from '../common/api-error.js';
import { readRecords, refuseFile } from './import-file.js';
import { makePlan } from './import-plan.js';
import { readRow } from './import-row.js';
import { ImportSaver } from './import-saver.js';
import { ImportPreviewDto, ImportResultDto } from './import.dto.js';
import { ImportRepository, ImportTransaction } from './import.repository.js';

export type ImportFile = { originalname: string; buffer: Buffer };

@Injectable()
export class ImportService {
  constructor(private readonly repository: ImportRepository) {}

  async preview(file?: ImportFile): Promise<ImportPreviewDto> {
    const checked = checkFile(file);
    const { preview } = await this.repository.run((transaction) =>
      planFor(checked, transaction),
    );
    return preview;
  }

  async save(
    fingerprint: unknown,
    file?: ImportFile,
  ): Promise<ImportResultDto> {
    const checked = checkFile(file);
    return this.repository.run(async (transaction) => {
      const { rows, preview } = await planFor(checked, transaction);
      if (preview.fingerprint !== fingerprint) {
        throw apiError(HttpStatus.CONFLICT, [{ code: 'IMPORT_CHANGED' }]);
      }
      await new ImportSaver(transaction.writer).save(rows);
      return { added: preview.added, changed: preview.changed };
    });
  }
}

function checkFile(file?: ImportFile) {
  if (!file) {
    throw refuseFile([{ code: 'FILE_REQUIRED' }]);
  }
  const checked = readRecords(file.originalname, file.buffer).map(readRow);
  return {
    rows: checked.flatMap(({ row }) => row ?? []),
    errors: checked.flatMap(({ errors }) => errors),
  };
}

/** Errors inside the rows wait for the ones between them, so that all are seen at once. */
async function planFor(
  { rows, errors }: ReturnType<typeof checkFile>,
  transaction: ImportTransaction,
) {
  const wrongWorks = errors.flatMap(({ field, row }) =>
    field === 'delo' && row ? [row] : [],
  );
  const catalog = await transaction.readCatalog(rows);
  const plan = makePlan(rows, catalog, new Set(wrongWorks));
  const all = [...errors, ...plan.errors];
  if (all.length > 0) {
    throw refuseFile(all.toSorted((a, b) => (a.row ?? 0) - (b.row ?? 0)));
  }
  return plan;
}
