# 0002: Next.js, NestJS, PostgreSQL i Prisma

- **Datum:** 2026-12-18
- **Status:** prihvaćeno
- **Paketi:** next, react, @nestjs/*, prisma

## Problem

Treba izabrati tehnologije za sajt, server i bazu.

## Odluka

- **Next.js** za sajt: stranice se prave na serveru, pa ih Google nalazi, a React kasnije pomaže i za aplikaciju za telefon.
- **NestJS** za server: jasna podela na module.
- **PostgreSQL** za bazu: dobro čuva povezane podatke i ima ugrađenu pretragu teksta.
- **Prisma** za rad sa bazom: šema na jednom mestu, migracije i tipovi za TypeScript.

Sve se piše u TypeScript-u.

## Druge mogućnosti

Nisu bile zapisane kad je odluka doneta.

## Posledice

- Jedan jezik za ceo projekat.
- Server je odvojen od sajta, pa će ga kasnije koristiti i aplikacija za telefon.
