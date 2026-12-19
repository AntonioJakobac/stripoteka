# 0019: Broj pokušaja ograničava `@nestjs/throttler`

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** @nestjs/throttler

## Problem

Bez ograničenja neko može da isprobava lozinke dok ne pogodi, ili da napravi hiljade naloga.

## Odluka

Koristimo Nestov paket `@nestjs/throttler`, samo na registraciji i prijavi. Brojevi su podešavanja servera (`api/.env.example`), a pokušaji se pamte u memoriji servera.

## Druge mogućnosti

- **Brojanje u bazi ili Redis-u:** preživljava restart i radi za više servera. Mi imamo jedan server, a specifikacija dozvoljava da restart poništi brojanje.
- **Svoj kod:** mali posao, ali se lako pogreši u računanju vremena.

## Posledice

- Ako ikad bude više servera, brojanje mora da pređe na zajedničko mesto.
- Server adresu posetioca saznaje od sajta, i veruje joj samo kad zahtev stigne sa mrežne adrese sajta (`SITE_ADDRESS`). Kad izaberemo hosting, to podešavanje mora da se postavi, inače svi posetioci dele isto ograničenje.
