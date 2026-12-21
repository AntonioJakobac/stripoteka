import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  PayloadTooLargeException,
  Type,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { ApiErrorDto } from './api-error.dto.js';
import { apiError } from './api-error.js';

/** Nest stops reading a file that is too big; the form needs our code for it. */
export function fileTooBigFilter(error: ApiErrorDto): Type<ExceptionFilter> {
  @Catch(PayloadTooLargeException)
  class FileTooBigFilter extends BaseExceptionFilter {
    override catch(_: PayloadTooLargeException, host: ArgumentsHost) {
      super.catch(apiError(HttpStatus.BAD_REQUEST, [error]), host);
    }
  }
  return FileTooBigFilter;
}
