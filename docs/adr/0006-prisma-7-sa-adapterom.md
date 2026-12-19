# 0006: Prisma 7 sa adapterom za PostgreSQL

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** prisma, @prisma/client i @prisma/adapter-pg, sve 7.10.1

## Problem

Prisma je izabrana u [0002](0002-osnovne-tehnologije.md). `npm` podrazumevano donosi probnu verziju 8 (8.0.0-rc) alata `prisma`, dok je `@prisma/client` na verziji 7.10.1.

## Odluka

Koristimo stabilnu 7.10.1 za sva tri paketa. `@prisma/adapter-pg` je obavezan, jer Prisma 7 više nema ugrađenu vezu sa bazom.

## Druge mogućnosti

- **Prisma 8 rc:** probna verzija, ne slaže se sa klijentom.
- **Paket `dotenv`** za čitanje `.env`: nije potreban, jer Node to ume sam (`process.loadEnvFile()`).

## Posledice

- Kad se instalira ili diže Prisma, sva tri paketa moraju biti na istoj verziji.
- `npx prisma init` se ne pokreće, jer u projekat ubacuje skill-ove.
- Prelazak na verziju 8, kad postane stabilna, biće nova odluka.
