# 0024: Pretraga poredi sveden tekst i prašta jednu grešku po reči

- **Datum:** 2026-12-23
- **Status:** prihvaćeno
- **Paketi:** nema novih

## Problem

Strip treba da se nađe i kad se kuca bez kvačica („setac“ za „Šetač“), ćirilicom ili sa jednim pogrešnim slovom. Tehnički dokument je za greške predviđao `pg_trgm`, dodatak PostgreSQL-a koji meri koliko su dva teksta slična.

Izmerili smo ga na našim rečima. Reč se nalazi kad je sličnost bar 0,3:

| Ukucano | Traži se | Sličnost |
| --- | --- | --- |
| „orbtia“ | „orbita“ | 0,27 |
| „buka“ | „bura“ | 0,25 |

Dakle, obične greške u kratkim rečima ne nalazi.

## Odluka

- **Sveden tekst:** funkcija `fold` pravi isti oblik od naziva i od upita: mala slova, latinica, bez kvačica. Nazivi se čuvaju svedeni u polju `searchText`, koje server popunjava pri svakom upisu.
- **„Đ“ i „dj“ postaju „d“,** jer se bez kvačica kuca i „djordje“ i „dorde“. U adresama stranica đ i dalje postaje dj.
- **Pogrešno slovo:** tek kad nema nijednog rezultata, svaka reč od bar 4 slova sme da ima jednu grešku. Server uzme sve različite reči iz kataloga i poredi ih svojom funkcijom, `isOneMistakeAway`.

## Druge mogućnosti

- **`pg_trgm` sa nižom granicom:** našao bi ove reči, ali i mnogo pogrešnih, a teško je objasniti i testirati zašto je nešto nađeno.
- **`fuzzystrmatch`, drugi dodatak PostgreSQL-a:** broji greške, ali dva zamenjena slova računa kao dve.
- **Meilisearch:** posebna aplikacija koju treba pokretati i puniti, previše za prvu verziju.

## Posledice

- Posle migracije i posle svake izmene funkcije `fold` mora da se pokrene `npm run search-text`. Bez toga se stari stripovi ne nalaze.
- Pretraga prolazi kroz ceo katalog. Samo brojanje rezultata za dve reči, izmereno na 20.000 izmišljenih stripova, traje oko 0,7 sekundi. Kad katalog poraste, prvo treba dodati indekse.
- Dve greške u istoj reči se ne praštaju.
