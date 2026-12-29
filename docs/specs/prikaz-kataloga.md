# Prikaz kataloga

- **Status:** odobreno
- **Grane:** `feature/catalog-api`, pa `feature/catalog-web`
- **Ekrani:** `StripGost`, `Serijal`, `Izdavac`, `Zaglavlje`, `Podnozje`, `TelStrip` i `TelSerijal` u `dizajn/prototip/`

## Šta i za koga

Svako, i bez naloga, može da otvori stranicu izdavača, serijala i stripa, i da klikom ide sa jedne na drugu. Katalog za sada puni komanda sa izmišljenim stripovima, jer admin deo dolazi kasnije.

## Šta ne radimo sada

| Deo dizajna | Kada dolazi |
| --- | --- |
| Dugme „Prijavi se“ i poziv na prijavu | sa funkcijom Nalog, da link ne vodi u prazno |
| Polje za pretragu u zaglavlju | sa Pretragom |
| „Imam ga“, hrbati i procenat kompletnosti | sa Policama |
| Ocene, utisci i zvezda sa prosekom | sa Ocenama i utiscima |
| Prave slike korica | sa Admin delom; do tada je prazna korica sa naslovom |
| „Zaviri unutra“ i „Ako ti je ovo leglo“ | nisu u planu prve verzije |
| Filter „Izlaze / Završeni“ i „Najnovije“ kod izdavača | kad katalog poraste |

Podaci koje dizajn prikazuje, a baza ih nema, izostavljaju se: crno-belo ili kolor, vrsta poveza, sedište izdavača i godina osnivanja.

## Pravila

**Stranica stripa**, `/strip/<slug>`

1. Prikazuje naslov, serijal, broj, izdavača, godinu, broj strana i opis priče. Serijal i izdavač su linkovi.
2. Autori su podeljeni po ulozi: scenario, crtež, boja. Više autora iste uloge odvaja zarez.
3. Podatak koji nije upisan se ne prikazuje, ni njegov naziv. Nigde ne piše „nepoznato“ ni „null“.
4. Ako isto delo ima i druga izdanja, prikazuju se pod „Ista priča, druga izdanja“: naslov, izdavač i godina, sa linkom. Otvoreno izdanje nije na tom spisku. Ako drugih nema, nema ni tog dela.

**Stranica serijala**, `/serijal/<slug>`

5. Prikazuje naziv, opis, izdavača (link), da li serijal izlazi ili je završen i koliko izdanja ima u katalogu.
6. Izdanja su poređana po broju. Ona bez broja su na kraju, po godini pa po naslovu.
7. Klik na izdanje otvara stranicu stripa.

**Stranica izdavača**, `/izdavac/<slug>`

8. Prikazuje naziv, opis, link ka sajtu izdavača, i koliko serijala i izdanja ima u katalogu.
9. Serijali su poređani po azbučnom redu naše latinice (c, č, ć, d, dž, đ…). Uz svaki stoji da li izlazi i koliko ima izdanja, jer se broje i ona bez broja.

**Početna**, `/`

10. Na dnu prikazuje spisak svih serijala, istim redom kao pravilo 9, sa imenom izdavača. Ostatak strane opisuje [Početna](pocetna.md).

**Svuda**

11. Broj i imenica se slažu: 1 izdanje, 2 izdanja, 5 izdanja, 11 izdanja, 21 izdanje.
12. Adresa koja ne postoji prikazuje „Nema te stranice“ sa linkom na početnu i vraća 404.
13. Kad server ne radi, sajt prikazuje „Nešto je puklo, probaj ponovo“ sa dugmetom, bez tehničkih detalja.
14. Serijal bez izdanja i izdavač bez serijala prikazuju kratku poruku, ne praznu stranicu.
15. Korica je prazna korica sa naslovom, dok strip ne dobije sliku sa dozvolom ([Admin: korice](admin-korice.md)).
16. Svaka stranica ima svoj naslov i opis za Google, npr. „Svetionik koji ne spava, Kapetan Bura 12 | Stripoteka“.
17. Stranice rade na telefonu širine 390 px, bez pomeranja levo-desno.

## Ko šta sme

Svi vide isto: posetilac, korisnik i urednik. Server u ovoj funkciji ima samo adrese za čitanje, nijednu za upis.

## Server

| Adresa | Vraća |
| --- | --- |
| `GET /series` | sve serijale, sa izdavačem i brojem izdanja |
| `GET /series/:slug` | serijal, izdavača i njegova izdanja |
| `GET /publishers/:slug` | izdavača i njegove serijale |
| `GET /editions/:slug` | izdanje, autore, serijal, izdavača i druga izdanja istog dela |

Nepostojeći slug vraća 404. Ako korica nema dozvolu, server ne šalje njenu putanju.

**Izmena baze:** novo neobavezno polje `description` u tabelama `Work` (opis priče) i `Series` (opis serijala). Dizajn ih prikazuje, a u tabelama ih nema. Opis priče ide na delo, pa ga dele sva njena izdanja.

**Probni podaci:** `npm run seed` upisuje izmišljene stripove iz dizajna (Plavi vagon, Kapetan Bura, Orbita 9…). Može da se pokrene više puta bez duplikata i odbija da radi u produkciji. Među podacima su namerno i teži slučajevi: izdanje bez broja, bez autora, delo sa dva izdanja, serijal bez izdanja i dugačak naslov.

## Novi paketi

| Paket | Gde | Zašto |
| --- | --- | --- |
| `@nestjs/swagger` | `api/` | Server sam opisuje svoje adrese i podatke (već izabrano u tehničkom dokumentu) |
| `openapi-typescript` | `web/`, za razvoj | Od tog opisa pravi TypeScript tipove za sajt |
| `@playwright/test` | `web/`, za razvoj | Testovi koji klikću kroz sajt u pravom browseru (već izabrano u tehničkom dokumentu) |

Svaki dobija ADR.

## Koraci

Prvi pull request, server:

1. Polja `description`, migracija i probni podaci.
2. Četiri adrese, sa unit i e2e testovima. Probni „Hello World!“ se briše.
3. OpenAPI opis.

Drugi pull request, sajt:

4. Tipovi iz OpenAPI opisa, zaglavlje, podnožje i prazna korica.
5. Stranice stripa, serijala i izdavača, pa privremena početna.
6. Playwright testovi za pravila 1 do 17, i njihovo pokretanje u CI.
