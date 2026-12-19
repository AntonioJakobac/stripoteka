# 0012: Upiti u bazu su u repository sloju

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** nijedan

## Problem

Servis je radio dva posla: pisao upite u bazu i primenjivao pravila (404, redosled, skrivanje korica bez dozvole). Upiti su dugački, pa se pravila među njima teško vide.

## Odluka

Svaki modul dobija repository klasu. Kontroler zove servis, servis zove repository, a samo repository zove Prismu.

- **Repository** zna kako se podatak čita i upisuje, npr. `findBySlug(slug)`. Vraća ono što je u bazi, ili `null`.
- **Servis** zna pravila i pravi odgovor za sajt. Ne koristi Prismu direktno.

Repository je obična klasa. Nema interfejsa ni zajedničke osnovne klase, jer imamo jednu bazu.

## Druge mogućnosti

- **Prisma direktno u servisu:** manje fajlova, i Prisma već skriva SQL, ali se upiti i pravila mešaju.
- **Interfejs za svaki repository:** olakšava zamenu baze, koju ne planiramo.

## Posledice

- Svaki modul ima jedan fajl više.
- Pravila iz servisa mogu da se testiraju bez baze, sa lažnim repository-jem.
- Kad jedna radnja menja više tabela odjednom (transakcija), cela je u jednoj metodi repository-ja.
- Probni podaci (`src/seed/`) i e2e testovi i dalje koriste Prismu direktno, jer nisu deo servera.
