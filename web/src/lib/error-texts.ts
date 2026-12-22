export const BROKEN = 'BROKEN';

/** What the site says for each error code; the tables are in docs/specs. */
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
  TITLE_LENGTH: 'Naslov ima od 1 do 200 znakova.',
  SERIES_REQUIRED: 'Izaberi serijal.',
  WORK_REQUIRED: 'Izaberi delo.',
  NUMBER_RANGE: 'Broj je ceo, od 0 do 9999.',
  YEAR_RANGE: 'Godina je od 1900 do 2100.',
  PAGE_COUNT_RANGE: 'Broj strana je od 1 do 5000.',
  AUTHORS_COUNT: 'Najviše 20 autora.',
  AUTHOR_REPEATED: 'Ovaj autor već ima tu ulogu.',
  ROLE_INVALID: 'Izaberi ulogu.',
  EDITION_EXISTS: 'Taj strip već postoji u ovom serijalu.',
  WORK_CHANGED:
    'Strip je u međuvremenu prebačen na drugo delo. Otvori formu ponovo.',
  WORK_RATED: 'Priča ima ocene, a ovo joj je jedino izdanje.',
  ON_SHELF: 'Ne može da se obriše, jer je na nečijoj polici.',
  NAME_LENGTH: 'Naziv ima od 1 do 100 znakova.',
  NAME_TAKEN: 'To već postoji u katalogu.',
  NO_LETTERS: 'Upiši bar jedno slovo ili cifru.',
  LATIN_ONLY: 'Koristi latinicu.',
  PUBLISHER_REQUIRED: 'Izaberi izdavača.',
  ALT_NAMES: 'Najviše 10 naziva, svaki do 100 znakova.',
  DESCRIPTION_LENGTH: 'Opis ima najviše 2000 znakova.',
  WEBSITE_INVALID: 'Upiši celu adresu, npr. https://primer.rs',
  IMAGE_REQUIRED: 'Izaberi sliku.',
  IMAGE_INVALID: 'Slika mora da bude ispravan JPG, PNG ili WebP.',
  IMAGE_TOO_BIG: 'Slika sme da ima najviše 10 MB.',
  IMAGE_SIZE:
    'Slika mora da bude visoka bar 1000 px, sa stranama do 8000 px, a jedna strana najviše tri puta duža od druge.',
  SOURCE_LENGTH: 'Izvor ima od 1 do 200 znakova.',
  COVER_CHANGED: 'Korica je u međuvremenu promenjena. Otvori formu ponovo.',
  NOT_FOUND: 'To je u međuvremenu obrisano. Izaberi drugo.',
  HAS_SERIES: 'Ne može da se obriše dok ima serijale.',
  HAS_EDITIONS: 'Ne može da se obriše dok ima stripove.',
  FILE_REQUIRED: 'Izaberi fajl.',
  FILE_TYPE: 'Fajl mora da bude CSV ili JSON.',
  FILE_TOO_BIG: 'Fajl sme da ima najviše 2 MB.',
  FILE_ENCODING: 'Fajl nije u UTF-8 zapisu. U Excelu izaberi „CSV UTF-8“.',
  FILE_BROKEN: 'Fajl ne može da se pročita.',
  FILE_EMPTY: 'U fajlu nema nijednog stripa.',
  TOO_MANY_ROWS: 'Fajl sme da ima najviše 1000 stripova.',
  AUTHOR_FORMAT:
    'Autor se piše kao „Vesna Murat:scenario“, a uloge su scenario, crtež i boja.',
  WORK_AMBIGUOUS: 'Više dela ima taj naslov. Ovaj strip unesi kroz formu.',
  IMPORT_CHANGED: 'Katalog je u međuvremenu promenjen. Proveri fajl ponovo.',
  IMPORT_UNKNOWN: 'Ne znamo da li je uvoz uspeo. Proveri fajl ponovo.',
  SIGNED_OUT:
    'Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.',
  NOT_EDITOR: 'Više nemaš pravo da menjaš katalog.',
  GONE: 'Ovo je u međuvremenu obrisano.',
  [BROKEN]: 'Nešto je puklo, probaj ponovo',
};

/** For the name of an author, who has a name and not a title. */
export const authorTexts: typeof errorTexts = {
  ...errorTexts,
  NAME_LENGTH: 'Ime ima od 1 do 100 znakova.',
};

/** For what is not saving, like deleting and searching. */
export const actionTexts: typeof errorTexts = {
  ...errorTexts,
  SIGNED_OUT:
    'Prijava je istekla. Prijavi se u novoj kartici, pa probaj ponovo.',
};
