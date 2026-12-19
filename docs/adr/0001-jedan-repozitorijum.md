# 0001: Jedan repozitorijum za server i sajt

- **Datum:** 2026-12-18
- **Status:** prihvaćeno
- **Paketi:** nema

## Problem

Projekat ima server (`api/`) i sajt (`web/`). Treba odlučiti da li su u istom git repozitorijumu.

## Odluka

Sve je u jednom repozitorijumu, `stripoteka`: server, sajt, dokumenti i dizajn, svaki u svom folderu.

## Druge mogućnosti

- **Dva repozitorijuma:** funkcija koja dira i server i sajt tražila bi dva pull requesta koja moraju da se usklade.

## Posledice

- Jedna grana i jedan pull request mogu da obuhvate i server i sajt.
- Svaki folder ima svoj `package.json`, pa se `npm install` pokreće posebno u `api/` i u `web/`.
