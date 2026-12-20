import {
  ArgumentMetadata,
  HttpStatus,
  Injectable,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { apiError } from './api-error.js';

const isForm = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Checks `@Body({ schema })` and answers with the error codes from the schema. */
@Injectable()
export class FormPipe extends StandardSchemaValidationPipe {
  constructor() {
    super({
      exceptionFactory: (issues) =>
        apiError(
          HttpStatus.BAD_REQUEST,
          issues.map(({ path, message }) => ({
            // Like "title", or "authors.2.name" for a field inside another one.
            field: path
              ?.map((part) =>
                String(typeof part === 'object' ? part.key : part),
              )
              .join('.'),
            code: message,
          })),
        ),
    });
  }

  override transform<T>(value: T, metadata: ArgumentMetadata) {
    // Without this, a missing body would get zod's own text instead of our codes.
    const isBadForm = metadata.type === 'body' && !isForm(value);
    return super.transform(isBadForm ? ({} as T) : value, metadata);
  }
}
