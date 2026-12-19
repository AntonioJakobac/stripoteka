# 0003: Sopstvena prijava, sesije u bazi

- **Datum:** 2026-12-18
- **Status:** paket zamenjen sa [0018](0018-nestjs-authentication.md); sopstvena prijava i sesije u bazi i dalje važe
- **Paketi:** passport (dodaje se kad se bude radio nalog)

## Problem

Police, ocene i utisci traže nalog. Treba odlučiti ko čuva naloge i prijavu.

## Odluka

Prijava je naša, u NestJS-u: email i lozinka, sesije u bazi. Sve je kod nas i besplatno, a Google nalog se kasnije dodaje istom bibliotekom.

## Druge mogućnosti

- **Gotov spoljni servis za prijavu:** manje posla, ali podaci o nalozima su kod drugog, a cena može da raste sa brojem korisnika.

## Posledice

- Sami smo odgovorni za sigurnost: lozinke se čuvaju samo šifrovane, a u bazi stoji samo hash tokena sesije.
- Za zaboravljenu lozinku treba servis za slanje mejlova. On još nije izabran.
