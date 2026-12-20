import { HttpStatus } from '@nestjs/common';
import { apiError } from './api-error.js';

export const nameTaken = (field = 'name') =>
  apiError(HttpStatus.CONFLICT, [{ field, code: 'NAME_TAKEN' }]);

export const editionExists = (slug: string) =>
  apiError(HttpStatus.CONFLICT, [{ code: 'EDITION_EXISTS', slug }]);

/** Something still depends on this record, so it cannot be deleted. */
export const stillHas = (
  code: 'HAS_SERIES' | 'HAS_EDITIONS' | 'ON_SHELF' | 'WORK_RATED',
) => apiError(HttpStatus.CONFLICT, [{ code }]);

/** The form points to a record that someone has deleted in the meantime. */
export const choiceGone = (field: string) =>
  apiError(HttpStatus.BAD_REQUEST, [{ field, code: 'NOT_FOUND' }]);
