export const BROKEN = 'BROKEN';

/** What the site says for each error code; the tables are in docs/specs/nalog.md and admin-unos.md. */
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
  NAME_LENGTH: 'Naziv ima od 1 do 100 znakova.',
  NAME_TAKEN: 'To već postoji u katalogu.',
  NO_LETTERS: 'Upiši bar jedno slovo ili cifru.',
  LATIN_ONLY: 'Koristi latinicu.',
  PUBLISHER_REQUIRED: 'Izaberi izdavača.',
  ALT_NAMES: 'Najviše 10 naziva, svaki do 100 znakova.',
  DESCRIPTION_LENGTH: 'Opis ima najviše 2000 znakova.',
  WEBSITE_INVALID: 'Upiši celu adresu, npr. https://primer.rs',
  NOT_FOUND: 'To je u međuvremenu obrisano. Izaberi drugo.',
  HAS_SERIES: 'Ne može da se obriše dok ima serijale.',
  HAS_EDITIONS: 'Ne može da se obriše dok ima stripove.',
  SIGNED_OUT:
    'Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.',
  NOT_EDITOR: 'Više nemaš pravo da menjaš katalog.',
  GONE: 'Ovo je u međuvremenu obrisano.',
  [BROKEN]: 'Nešto je puklo, probaj ponovo',
};
