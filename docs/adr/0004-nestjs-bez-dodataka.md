# 0004: NestJS bez dodataka iz generatora

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** izbačeni @nestjs/observe i @nestjs/mau; zadržani vitest i oxlint

## Problem

NestJS generator je uz projekat dodao i stvari koje nismo tražili.

## Odluka

- **Izbačeno:** `@nestjs/observe` (šalje podatke o radu servera na spoljni sajt), `@nestjs/mau` i komanda `deploy` (njihov hosting), skill-ovi, `AGENTS.md` i README.
- **Zadržano:** Vitest za testove i oxlint za proveru koda. Dolaze već podešeni i brzi su. Uključeno je i pravilo protiv `any`.

## Druge mogućnosti

- **Jest i ESLint** umesto Vitest-a i oxlint-a: tražili bi dodatno podešavanje, bez koristi za nas.

## Posledice

- Pre svakog generatora proveravamo u privremenom folderu šta dodaje.
- Praćenje rada servera biramo pred betu.

Detaljnije: [../lekcije/nestjs-dodaci.md](../lekcije/nestjs-dodaci.md).
