# 0022: CSV fajlove za uvoz čita `csv-parse`

- **Datum:** 2026-12-21
- **Status:** prihvaćeno
- **Paketi:** csv-parse

## Problem

Urednik uvozi stripove iz CSV fajla, najčešće sačuvanog iz Excel-a. U takvom fajlu ćelija pod navodnicima sme da ima zarez, tačku-zarez, navodnik i novi red. Ručno deljenje po zarezima i redovima to ne ume, a sopstveni čitač bi bio dug i pun retkih slučajeva.

## Odluka

Server koristi `csv-parse`. Paket nema svojih zavisnosti i javlja u kom redu je fajl pokvaren. Server sam bira znak između kolona (zarez ili tačka-zarez) po prvom redu, a `csv-parse` čita ostalo. JSON fajlove čita ugrađeni `JSON.parse`, bez paketa.

## Druge mogućnosti

- **Sopstveni čitač:** bez novog paketa, ali navodnici i ćelije u više redova traže mnogo koda i testova.
- **`papaparse`:** poznat i dobar, ali je pravljen pre svega za browser i ne javlja broj reda u grešci tako jednostavno.
- **Samo JSON:** nema potrebe za paketom, ali urednici podatke vode u tabelama, pa bi svaki fajl morali da pretvaraju.

## Posledice

- Ako `csv-parse` promeni način rada u novoj glavnoj verziji, testovi uvoza to pokazuju pre nego što stigne do korisnika.
- Fajl se čita ceo u memoriju. Zato je ograničen na 2 MB i 1000 stripova.
