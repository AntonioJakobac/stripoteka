# 0014: Sajt se testira u pravom browseru (Playwright)

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** @playwright/test (samo za razvoj)

## Problem

Pravila iz specifikacije opisuju ono što čovek vidi: link vodi na pravu stranicu, nepostojeća adresa vraća 404, ništa se ne pomera levo-desno na telefonu. To ne može da se proveri bez browsera.

## Odluka

Playwright otvara Chromium i prolazi kroz sajt. Testovi su u `web/tests/`, a ime svakog počinje brojem pravila iz specifikacije. Rade sa pravim serverom, pravom bazom i probnim podacima (`npm run seed`). Pokreću se i u CI, u proveri `web`.

Još jedan primerak sajta povezan je na server koji ne postoji, da bi se proverilo šta se vidi kad server ne radi.

## Druge mogućnosti

- **Lažni server sa izmišljenim odgovorima:** brži, ali ne vidi grešku između sajta i servera.
- **Cypress:** radi sličan posao, ali teže pokreće više servera odjednom.
- **Playwright MCP:** služi da Claude uživo klikće po sajtu. Ne ostavlja test koji može ponovo da se pokrene.

## Posledice

- Za testove mora da radi Docker sa bazom.
- Testovi proveravaju tačan sadržaj probnih podataka, pa se menjaju zajedno sa `api/src/seed/catalog.ts`.
- Testira se samo Chromium. Safari i Firefox se dodaju ako se pojavi razlog.
