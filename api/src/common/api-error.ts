import { HttpException, HttpStatus } from '@nestjs/common';
import { ApiErrorDto, ApiErrorsDto } from './api-error.dto.js';

/** The site shows the Serbian text for each code, so the API never sends text. */
export const apiError = (status: HttpStatus, errors: ApiErrorDto[]) =>
  new HttpException({ errors } satisfies ApiErrorsDto, status);
