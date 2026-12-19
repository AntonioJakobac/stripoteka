import { ArgumentsHost, BadRequestException, Catch } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

/**
 * Nest answers a body that is not JSON with a piece of that body, which may be a
 * password. Our own form errors come from apiError(), so they do not pass here.
 */
@Catch(BadRequestException)
export class BadRequestFilter extends BaseExceptionFilter {
  override catch(_: BadRequestException, host: ArgumentsHost) {
    super.catch(new BadRequestException(), host);
  }
}
