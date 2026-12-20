export const BROKEN = 'BROKEN';

/** What the site says for each error code; the table is in docs/specs/nalog.md. */
export const errorTexts: Record<string, string> = {
  SHELF_NAME_LENGTH: 'Ime ima od 3 do 30 znakova.',
  SHELF_NAME_CHARACTERS:
    'Koristi latinicu, cifre, razmak i crticu. Na početku i kraju mora biti slovo ili cifra.',
  SHELF_NAME_TAKEN: 'To ime je zauzeto. Probaj drugo.',
  EMAIL_INVALID: 'Upiši ispravan email.',
  EMAIL_TAKEN: 'Već postoji nalog sa ovim emailom.',
  EMAIL_REQUIRED: 'Upiši email.',
  PASSWORD_LENGTH: 'Lozinka ima od 8 do 128 znakova.',
  PASSWORD_REQUIRED: 'Upiši lozinku.',
  WRONG_CREDENTIALS: 'Email ili lozinka nisu tačni.',
  TOO_MANY_ATTEMPTS: 'Previše pokušaja. Probaj ponovo za 15 minuta.',
  [BROKEN]: 'Nešto je puklo, probaj ponovo',
};
