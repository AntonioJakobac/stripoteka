import { HttpStatus } from '@nestjs/common';
import { apiError } from './api-error.js';

export const nameTaken = () =>
  apiError(HttpStatus.CONFLICT, [{ field: 'name', code: 'NAME_TAKEN' }]);

/** Other records still belong to this one, so it cannot be deleted. */
export const stillHas = (code: 'HAS_SERIES' | 'HAS_EDITIONS') =>
  apiError(HttpStatus.CONFLICT, [{ code }]);

/** The form points to a record that someone has deleted in the meantime. */
export const choiceGone = (field: string) =>
  apiError(HttpStatus.BAD_REQUEST, [{ field, code: 'NOT_FOUND' }]);
