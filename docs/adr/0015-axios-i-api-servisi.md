# 0015: Sajt zove server kroz API servise (axios)

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** axios

## Problem

Svi pozivi servera su bili u jednom fajlu, `web/src/lib/api.ts`. Sa prijavom, policama i ocenama taj fajl bi stalno rastao. Uz to je sam otvarao stranicu „Nema te stranice“, pa ne bi mogao da se koristi u browseru.

## Odluka

Svaki deo servera dobija svoj servis u `web/src/services/http/`, npr. `series.ts`. Svi nasleđuju `ApiBase` iz `api-base.ts`, koji jedini zna za axios: adresu servera, čekanje od 5 sekundi i pretvaranje greške u `ApiError`.

Servis ne zna ko ga zove. Stranice ga zovu kroz `pageData` ili `pageDataBySlug` iz `web/src/lib/page-data.ts`. Drugi je za stranice koje možda ne postoje: za 404 otvara „Nema te stranice“.

Ovo zamenjuje deo [ADR 0013](0013-tipovi-iz-openapi-opisa.md) o `fetch`-u i fajlu `api.ts`. Pravljenje tipova iz opisa servera ostaje isto.

## Druge mogućnosti

- **Običan `fetch` u `ApiBase`:** bez novog paketa, ali čekanje, greške i slanje podataka moramo sami da napišemo.
- **Jedan fajl za sve pozive:** dovoljno za četiri adrese, nepregledno za ceo sajt.

## Posledice

- Za novi deo servera dodaje se jedan fajl, a ostali se ne menjaju.
- Next prati samo `fetch`. Zato `pageData` izričito traži da se stranica pravi na svaki zahtev; bez toga bi početna ostala onakva kakva je bila pri build-u.
