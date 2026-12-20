import { HttpException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

const CODES = {
  P2002: 'duplicate',
  P2003: 'linked',
  P2025: 'missing',
} as const;

type Refusal = (typeof CODES)[keyof typeof CODES];

/** Why the database refused a write, or undefined when something else went wrong. */
export function refusalOf(error: unknown): Refusal | undefined {
  return error instanceof Prisma.PrismaClientKnownRequestError
    ? CODES[error.code as keyof typeof CODES]
    : undefined;
}

/**
 * Waits for a write and answers with the given error when the database refuses it.
 * Asking the database first would not be enough: someone may change it in between.
 */
export async function orRefuse<T>(
  write: Promise<T>,
  answers: Partial<Record<Refusal, HttpException>>,
): Promise<T> {
  try {
    return await write;
  } catch (error) {
    const refusal = refusalOf(error);
    throw (refusal && answers[refusal]) ?? error;
  }
}
