import { ApiError } from '@/services/http/api-base';

export const BROKEN = 'BROKEN';

export type FormError = { field?: string; code: string; slug?: string };

/** What an answer without our own codes means, by its status. */
export type StatusCodes = Record<number, string>;

export const CATALOG_STATUS_CODES: StatusCodes = {
  401: 'SIGNED_OUT',
  403: 'NOT_EDITOR',
  404: 'GONE',
};

/** The errors to show after a failed request. Anything unclear is one BROKEN error. */
export function formErrorsFrom(
  error: unknown,
  isKnown: (code: unknown) => boolean,
  hasField: (name: string) => boolean,
  statusCodes: StatusCodes = {},
): FormError[] {
  const { errors, status = 0 } =
    error instanceof ApiError ? error : new ApiError('');
  const understood =
    Array.isArray(errors) &&
    errors.length > 0 &&
    errors.every(
      (item: Partial<FormError> | null) =>
        isKnown(item?.code) && (!item?.field || hasField(item.field)),
    );
  return understood
    ? (errors as FormError[])
    : [{ code: statusCodes[status] ?? BROKEN }];
}
