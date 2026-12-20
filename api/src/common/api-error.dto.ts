export class ApiErrorDto {
  /** Missing when the error is not about one field. */
  field?: string;
  code: string;
  /** The page address of the record that is in the way, for a link. */
  slug?: string;
}

export class ApiErrorsDto {
  errors: ApiErrorDto[];
}
