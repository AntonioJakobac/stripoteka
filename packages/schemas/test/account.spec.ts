import { describe, expect, test } from 'vitest';
import { signInSchema, signUpSchema } from '../src/index.js';

type Schema = typeof signUpSchema | typeof signInSchema;

const validSignIn = { email: 'jelena@primer.rs', password: 'lozinka123' };
const validSignUp = { shelfName: 'Čika Đorđe', ...validSignIn };

/** Every error as "field: CODE", so a second error on a field is seen too. */
const errorsOf = (schema: Schema, input: unknown) =>
  (schema.safeParse(input).error?.issues ?? []).map(
    (issue) => `${issue.path.join('.')}: ${issue.message}`,
  );

const signUpErrors = (change: object) =>
  errorsOf(signUpSchema, { ...validSignUp, ...change });
const signUp = (change: object) =>
  signUpSchema.parse({ ...validSignUp, ...change });

const emailOfLength = (length: number) =>
  'a'.repeat(length - '@primer.rs'.length) + '@primer.rs';

describe('sign-up: shelf name', () => {
  test.each([
    ['3 characters', 'Ana', 'Ana'],
    ['30 characters', 'a'.repeat(30), 'a'.repeat(30)],
    ['every letter with a diacritic', 'čćžšđ ČĆŽŠĐ', 'čćžšđ ČĆŽŠĐ'],
    ['digits at both ends', '1 strip 2', '1 strip 2'],
    ['a hyphen', 'Ana-Marija', 'Ana-Marija'],
    ['spaces at the ends', '  Ana  ', 'Ana'],
    ['several spaces in a row', 'Ana   Marija', 'Ana Marija'],
    ['30 after tidying', ` A   ${'a'.repeat(28)} `, `A ${'a'.repeat(28)}`],
    ['30 letter + mark pairs', 's\u030c'.repeat(30), 'š'.repeat(30)],
  ])('rule 2: accepts and tidies %s', (_, shelfName, expected) => {
    expect(signUp({ shelfName }).shelfName).toBe(expected);
  });

  test.each([
    ['empty', ''],
    ['only spaces', '     '],
    ['2 characters', 'An'],
    ['2 after trimming', ' An '],
    ['2 letter + mark pairs', 's\u030c'.repeat(2)],
    ['31 characters', 'a'.repeat(31)],
    ['both too short and wrong characters', '!'],
    ['both too long and wrong characters', '!'.repeat(31)],
  ])('rule 2: rejects the length of %s', (_, shelfName) => {
    const errors = signUpErrors({ shelfName });
    expect(errors).toEqual(['shelfName: SHELF_NAME_LENGTH']);
  });

  test.each([
    ['Cyrillic', 'Јелена'],
    ['one Cyrillic letter that looks Latin', 'Jelenа'],
    ['other Latin letters', 'Jürgen'],
    ['a digraph character', 'ǆez'],
    ['an underscore', 'ana_marija'],
    ['an emoji', 'Ana 😀'],
    ['an invisible character', 'Ana\u200bMarija'],
    ['a hyphen at the start', '-Ana'],
    ['a hyphen at the end', 'Ana-'],
    ['a hyphen at the end, before a space', 'Ana - '],
    ['only hyphens', '---'],
  ])('rule 2: rejects %s', (_, shelfName) => {
    const errors = signUpErrors({ shelfName });
    expect(errors).toEqual(['shelfName: SHELF_NAME_CHARACTERS']);
  });
});

describe('email', () => {
  test.each([
    ['sign-up', signUpSchema],
    ['sign-in', signInSchema],
  ])('rule 5: %s trims and lowercases the email', (_, schema) => {
    const input = { ...validSignUp, email: ' Jelena@Primer.rs ' };
    expect(schema.parse(input).email).toBe('jelena@primer.rs');
  });

  test('rule 5: accepts 254 characters, measured after trimming', () => {
    const email = emailOfLength(254);
    expect(signUp({ email: `  ${email}  ` }).email).toBe(email);
  });

  test.each([
    ['empty', ''],
    ['no @', 'jelena'],
    ['no domain', 'jelena@'],
    ['no dot in the domain', 'jelena@primer'],
    ['a space inside', 'a b@primer.rs'],
    ['255 characters', emailOfLength(255)],
    ['255 characters and no @', 'a'.repeat(255)],
  ])('rule 5: rejects %s', (_, email) => {
    expect(signUpErrors({ email })).toEqual(['email: EMAIL_INVALID']);
  });
});

describe('sign-up: password', () => {
  test.each([
    ['8 characters', 'a'.repeat(8)],
    ['128 characters', 'a'.repeat(128)],
    ['only spaces', ' '.repeat(8)],
    ['spaces at the ends and in a row', '  Tajna   Reč  '],
    ['letter + mark pairs', 's\u030c'.repeat(8)],
  ])('rule 6: accepts and does not change %s', (_, password) => {
    expect(signUp({ password }).password).toBe(password);
  });

  test.each([0, 7, 129])('rule 6: rejects %i characters', (length) => {
    const errors = signUpErrors({ password: 'a'.repeat(length) });
    expect(errors).toEqual(['password: PASSWORD_LENGTH']);
  });
});

describe('sign-in', () => {
  test.each([
    ['an email that is not valid', { email: 'jelena' }],
    ['an email that is too long', { email: emailOfLength(255) }],
    ['a 1 character password', { password: 'x' }],
    ['a 129 character password', { password: 'a'.repeat(129) }],
    ['a password of spaces, unchanged', { password: '  ' }],
  ])('rule 9: lets through %s', (_, change) => {
    const input = { ...validSignIn, ...change };
    expect(signInSchema.parse(input)).toEqual(input);
  });

  test.each([
    ['empty email', { email: '' }, 'email: EMAIL_REQUIRED'],
    ['email of spaces', { email: '   ' }, 'email: EMAIL_REQUIRED'],
    ['empty password', { password: '' }, 'password: PASSWORD_REQUIRED'],
  ])('rule 9: rejects %s', (_, change, error) => {
    const errors = errorsOf(signInSchema, { ...validSignIn, ...change });
    expect(errors).toEqual([error]);
  });
});

describe('error table: missing fields and fields that are not text', () => {
  const notText = [
    ['missing', undefined],
    ['null', null],
    ['a number', 12345678],
    ['an empty list', []],
    ['a list', ['lozinka123']],
    ['an object', { a: 1 }],
  ];

  test.each(notText)('rules 2, 5, 6: sign-up, %s', (_, value) => {
    const input = { shelfName: value, email: value, password: value };
    expect(errorsOf(signUpSchema, input)).toEqual([
      'shelfName: SHELF_NAME_LENGTH',
      'email: EMAIL_INVALID',
      'password: PASSWORD_LENGTH',
    ]);
  });

  test.each(notText)('rule 9: sign-in, %s', (_, value) => {
    const input = { email: value, password: value };
    expect(errorsOf(signInSchema, input)).toEqual([
      'email: EMAIL_REQUIRED',
      'password: PASSWORD_REQUIRED',
    ]);
  });
});
