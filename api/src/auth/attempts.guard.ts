import { ExecutionContext, HttpStatus, Injectable } from '@nestjs/common';
import {
  hours,
  minutes,
  ThrottlerGuard,
  ThrottlerModuleOptions,
  ThrottlerOptions,
} from '@nestjs/throttler';
import { signInSchema } from '@stripoteka/schemas';
import { Request } from 'express';
import { hash } from 'node:crypto';
import { apiError } from '../common/api-error.js';
import { readSettings } from '../settings.js';

/** The limit runs before the form is checked, so it reads the email on its own. */
function emailKey(context: ExecutionContext) {
  const { body } = context.switchToHttp().getRequest<Request>();
  const { email } = (body ?? {}) as { email?: unknown };
  return hash('sha256', signInSchema.shape.email.safeParse(email).data ?? '');
}

export function attemptLimits(): ThrottlerModuleOptions {
  const { signInsPerAddress, signInsPerEmail, signUpsPerAddress } =
    readSettings();
  // Without a block duration, only the attempts from the last `ttl` count.
  const throttlers: ThrottlerOptions[] = [
    {
      name: 'signIn',
      ttl: minutes(15),
      limit: signInsPerAddress,
      blockDuration: 0,
    },
    {
      name: 'signInEmail',
      ttl: minutes(15),
      limit: signInsPerEmail,
      blockDuration: 0,
      generateKey: (context, address) => `${address} ${emailKey(context)}`,
    },
    {
      name: 'signUp',
      ttl: hours(1),
      limit: signUpsPerAddress,
      blockDuration: 0,
    },
  ];
  return { throttlers, setHeaders: false };
}

@Injectable()
export class AttemptsGuard extends ThrottlerGuard {
  protected override throwThrottlingException(): Promise<void> {
    throw apiError(HttpStatus.TOO_MANY_REQUESTS, [
      { code: 'TOO_MANY_ATTEMPTS' },
    ]);
  }
}
