# 0025: Stranicu pretrage pravi server sajta

- **Datum:** 2026-12-23
- **Status:** prihvaćeno
- **Paketi:** nema novih

## Problem

[ADR 0016](0016-gde-sajt-drzi-podatke.md) kaže da pretraga uzima podatke u browseru, kroz React Query. To je pisano pre specifikacije, dok nismo znali da li se rezultati menjaju dok korisnik kuca. Specifikacija je odlučila drugačije: pretraga počinje na Enter ili dugme, a svaki rezultat ima svoju adresu.

## Odluka

`/pretraga` radi kao stranice kataloga i spisak u admin delu: upit je u adresi (`?q=…&strana=2`), a stranicu pravi server sajta. Ostatak ADR 0016 važi i dalje. Pretraga dela unutar forme za strip ostaje na React Query-ju, jer se rezultati menjaju dok se kuca.

## Druge mogućnosti

- **React Query:** dobar je za rezultate dok se kuca. Ovde bi adresu, dugme „nazad“ i osvežavanje morali sami da uskladimo sa podacima.

## Posledice

- Pretraga radi i pre nego što se JavaScript učita, i bez njega.
- Ako kasnije dodamo predloge dok se kuca, oni će ići kroz React Query.
