# 0007: Next.js u najmanjoj varijanti

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** next, react, react-dom; za razvoj typescript, @types/*, oxlint, oxlint-tsgolint i prettier

## Problem

Next.js generator podrazumevano dodaje primere, sličice i `AGENTS.md`. Uz to `next dev` sam ponovo pravi `AGENTS.md` kad se obriše.

## Odluka

Next.js 16.5.3 u najmanjoj varijanti (`--empty`). U `next.config.ts` stoje `agentRules: false` i `agentUpgrade: false`, pa se `AGENTS.md` ne pravi. Provera koda je ista kao u `api/`: oxlint i Prettier.

## Druge mogućnosti

- **ESLint ili Biome**, koje nudi generator: imali bismo dva različita alata u istom projektu.

## Posledice

- Sajt radi na portu 3001, jer server koristi 3000.
- Opcije `cacheComponents` i `partialPrefetching`, koje generator uključuje, izbačene su. O keširanju odlučujemo kad stranice budu čitale podatke sa servera.
- Playwright se dodaje uz prvu pravu stranicu.
