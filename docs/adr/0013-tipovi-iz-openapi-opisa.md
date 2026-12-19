# 0013: Sajt pravi tipove iz opisa servera

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** openapi-typescript (samo za razvoj)

## Problem

Server ima opis svojih odgovora u `api/openapi.json` ([ADR 0011](0011-openapi-opis-servera.md)). Sajtu trebaju isti podaci kao TypeScript tipovi, da build javi grešku kad koristi polje koje ne postoji ili zaboravi da neko polje može da bude prazno.

## Odluka

`openapi-typescript` od tog opisa pravi `web/src/lib/api-types.ts`, komandom `npm run api-types`. Fajl je u git-u i ne menja se ručno. Server pozivamo običnim `fetch`-om, iz jednog fajla: `web/src/lib/api.ts`.

## Druge mogućnosti

- **Alat koji pravi i funkcije za pozivanje servera (npr. orval):** više koda i podešavanja nego što traže četiri adrese.
- **Ručno pisani tipovi:** niko ne javi kad se server promeni.

## Posledice

- Posle izmene servera pokreću se `npm run openapi` u `api/` i `npm run api-types` u `web/`. CI odbija pull request ako je neko od toga preskočeno.
- Tipovi važe dok se kod piše. Dok sajt radi, niko ne proverava da li je server zaista poslao taj oblik.
