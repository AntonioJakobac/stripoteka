# 0011: Server sam opisuje svoje adrese (OpenAPI)

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** @nestjs/swagger

## Problem

Sajt mora da zna koje podatke server šalje: kako se polje zove i da li može da bude prazno. Ako se to prepisuje ručno na dva mesta, pre ili kasnije se razlikuje.

## Odluka

`@nestjs/swagger` iz koda servera pravi opis svih adresa, u standardnom formatu OpenAPI. Komanda `npm run openapi` ga upisuje u `api/openapi.json`, koji je u git-u. Sajt od njega pravi svoje TypeScript tipove. Opis se pravi iz samih klasa (`*.dto.ts`), pa se ništa ne piše dvaput.

## Druge mogućnosti

- **Ručno pisani tipovi na sajtu:** bez paketa, ali niko ne javi kad se server promeni.
- **Sajt uvozi kod servera direktno:** vezuje dva projekta, a ne bi radilo za aplikaciju za telefon.

## Posledice

- U pull requestu se vidi svaka izmena onoga što server šalje.
- CI odbija pull request ako je neko promenio server, a zaboravio `npm run openapi`.
- Opis se pravi samo kroz `nest build`, jer tada radi dodatak podešen u `nest-cli.json`.
- Stranica sa dokumentacijom (Swagger UI) nije uključena, jer nam sada ne treba.
