# 0017: Pravila za forme su zajedničke zod šeme

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** zod

## Problem

Pravilo kao „ime ima od 3 do 30 znakova“ treba i sajtu, da odmah pokaže grešku, i serveru, jer samo on stvarno štiti podatke. Napisano na dva mesta, pre ili kasnije se razlikuje. Admin deo donosi još mnogo formi.

## Odluka

Pravila za ono što sajt šalje pišu se jednom, kao zod šeme u novom folderu `packages/schemas`. Server i sajt ih uvoze kao paket `@stripoteka/schemas`. TypeScript tipovi nastaju iz šema, a poruka greške je kod (npr. `EMAIL_INVALID`), jer je srpski tekst na sajtu.

Da bi se folderi međusobno uvozili, ceo repozitorijum je npm workspace: `package.json` u korenu nabraja `packages/*`, `api` i `web`.

Ovde **ne** idu tipovi onoga što server vraća. Njih sajt i dalje dobija iz `openapi.json` ([ADR 0011](0011-openapi-opis-servera.md), [ADR 0013](0013-tipovi-iz-openapi-opisa.md)).

## Druge mogućnosti

- **`class-validator` na serveru:** uobičajen u Nest-u, ali radi samo tamo, pa bi sajt imao svoja pravila. Traži i drugi paket, `class-transformer`.
- **Pravila samo na serveru:** nema ponavljanja, ali korisnik grešku vidi tek posle slanja.

## Posledice

- Paketi se instaliraju jednom, komandom `npm install` u korenu, a lock fajl je jedan. Ovo zamenjuje posledicu iz [ADR 0001](0001-jedan-repozitorijum.md) o posebnoj instalaciji u `api/` i `web/`.
- `npm install` pravi i build šema. Posle izmene šeme treba pokrenuti `npm run build` u `packages/schemas`, inače server i sajt vide staru.
- Stranica sa formom je veća za oko 30 KB.
