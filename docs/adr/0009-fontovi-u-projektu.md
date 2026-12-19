# 0009: Fontovi se čuvaju u projektu

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** nema

## Problem

Next.js ume sam da skine fontove sa Google-a. „Dela Gothic One“ je japanski font i dolazi u preko 120 delova, pa je pri pokretanju sajta deo preuzimanja istekao i font se nije učitao kako treba.

## Odluka

U `web/src/app/fonts/` čuvamo samo delove sa latinicom (i slovima č, ć, ž, š, đ) za tri fonta: šest fajlova, oko 140 KB. Opisani su u `web/src/app/fonts.css`.

## Druge mogućnosti

- **`next/font/google`:** manje fajlova u projektu, ali build zavisi od interneta i skida stotinak delova koje ne koristimo.

## Posledice

- Build radi i bez interneta, a posetiočev browser ne šalje zahteve Google-u.
- Uz fontove stoje njihove licence (OFL) i moraju tu da ostanu.
- Ćirilica nije uključena, jer sajt prikazuje samo latinicu.
