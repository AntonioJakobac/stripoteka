# 0010: Automatske provere na GitHub-u i zaštita grane `main`

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** nema (GitHub Actions: `actions/checkout` i `actions/setup-node`)

## Problem

Build, lint i testove pokreće onaj ko piše kod. Ako neko zaboravi, pokvaren kod može da uđe u `main`. Pravilo „ne push-uj na `main`“ stoji samo u `CLAUDE.md`, pa ga ništa ne sprečava.

## Odluka

- **CI:** GitHub na svakom pull requestu sam proverava format, lint, build i testove, posebno za `api/` i za `web/`. Opisan je u `.github/workflows/ci.yml`. Za testove servera dobija praznu PostgreSQL bazu, koja nestaje kad se provera završi.
- **Zaštita `main`:** izmena ulazi samo kroz pull request. Direktan push, `--force` i brisanje grane GitHub odbija svima, i vlasniku.

## Druge mogućnosti

- **Samo lokalne provere:** zavise od toga da li ih se neko setio.
- **Obavezno odobrenje drugog člana:** na projektu je jedan čovek, a GitHub ne dozvoljava da odobriš svoj pull request.

## Posledice

- Greška se vidi pre merge-a, kao crveni X na pull requestu.
- Kad se doda nova vrsta provere (npr. Playwright), dopisuje se u `ci.yml`.
- Repozitorijum je javan, pa je oboje besplatno.
