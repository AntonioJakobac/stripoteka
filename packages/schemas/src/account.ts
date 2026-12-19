import { z } from 'zod';

const SHELF_NAME = /^[a-z0-9čćžšđ]+(?:[ -]+[a-z0-9čćžšđ]+)*$/i;

const normalizedEmail = (missingCode: string) =>
  z.string(missingCode).trim().toLowerCase();

// Lengths are checked after pipe(): zod also measures arrays, which would give a
// field that is not text the same error twice.

/** Each error message is the code from the table in docs/specs/nalog.md. */
export const signUpSchema = z.object({
  shelfName: z
    .string('SHELF_NAME_LENGTH')
    .normalize()
    .trim()
    .overwrite((name) => name.replace(/\s+/g, ' '))
    .pipe(
      z
        .string()
        .min(3, { error: 'SHELF_NAME_LENGTH', abort: true })
        .max(30, { error: 'SHELF_NAME_LENGTH', abort: true })
        .regex(SHELF_NAME, 'SHELF_NAME_CHARACTERS'),
    ),
  email: normalizedEmail('EMAIL_INVALID')
    .pipe(z.string().max(254, 'EMAIL_INVALID'))
    .pipe(z.email('EMAIL_INVALID')),
  password: z
    .string('PASSWORD_LENGTH')
    .pipe(z.string().min(8, 'PASSWORD_LENGTH').max(128, 'PASSWORD_LENGTH')),
});

/** Checks only that nothing is empty, so every other mistake gets the same answer. */
export const signInSchema = z.object({
  email: normalizedEmail('EMAIL_REQUIRED').pipe(
    z.string().min(1, 'EMAIL_REQUIRED'),
  ),
  password: z
    .string('PASSWORD_REQUIRED')
    .pipe(z.string().min(1, 'PASSWORD_REQUIRED')),
});

export type SignUp = z.infer<typeof signUpSchema>;
export type SignIn = z.infer<typeof signInSchema>;
