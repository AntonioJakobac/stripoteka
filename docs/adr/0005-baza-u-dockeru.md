# 0005: Lokalna baza u Docker-u

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** nema (Docker image postgres:18)

## Problem

Za razvoj treba PostgreSQL na računaru, u istoj verziji za svakoga ko radi na projektu.

## Odluka

PostgreSQL 18 radi u Docker-u, opisan u `api/docker-compose.yml`. Pokreće se komandom `docker compose up -d`. Lozinka je u `api/.env`, koji nije u git-u.

## Druge mogućnosti

- **Instalacija PostgreSQL-a na Windows:** svako bi imao svoju verziju i podešavanja, a teže je obrisati sve i krenuti ispočetka.

## Posledice

- Docker Desktop mora da radi pre nego što se pokrene server.
- Podaci ostaju u Docker volume-u i kad se baza ugasi.

Detaljnije: [../lekcije/docker-postgres-prisma.md](../lekcije/docker-postgres-prisma.md).
