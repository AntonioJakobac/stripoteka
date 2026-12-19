export class ApiErrorDto {
  /** Missing when the error is not about one field. */
  field?: string;
  code: string;
}

export class ApiErrorsDto {
  errors: ApiErrorDto[];
}
