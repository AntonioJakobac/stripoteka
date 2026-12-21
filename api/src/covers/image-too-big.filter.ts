import {
  ArgumentsHost,
  Catch,
  HttpStatus,
  PayloadTooLargeException,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import { apiError } from '../common/api-error.js';

/** Nest stops reading a file that is too big; the form needs our code for it. */
@Catch(PayloadTooLargeException)
export class ImageTooBigFilter extends BaseExceptionFilter {
  override catch(_: PayloadTooLargeException, host: ArgumentsHost) {
    super.catch(
      apiError(HttpStatus.BAD_REQUEST, [
        { field: 'image', code: 'IMAGE_TOO_BIG' },
      ]),
      host,
    );
  }
}
