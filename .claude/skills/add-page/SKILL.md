---
name: add-page
description: Koraci za dodavanje ili veću izmenu stranice na sajtu (web/). Koristi ga kad treba nova adresa u web/src/app/ ili nova forma.
---

# Nova stranica na sajtu

Pravila su u `web/CLAUDE.md`; ovde je samo redosled. Uzor za javnu stranicu je `web/src/app/serijal/[slug]/page.tsx`, a za stranicu sa formom `web/src/app/prijava/page.tsx`.

1. **Specifikacija i dizajn.** Nađi stranicu u `docs/specs/<funkcija>.md` i ekran u `dizajn/prototip/`. Ako ekran nije nacrtan ili nešto nije odlučeno, pitaj pre koda.
2. **Podaci.** Adresa na serveru mora već da postoji (skill `add-endpoint`). Ako `src/lib/api-types.ts` kasni, pokreni `npm run api-types`. Dodaj metodu u servis u `src/services/http/`.
3. **Stranica** u `src/app/<adresa>/page.tsx`: podaci kroz `pageData` ili `pageDataBySlug`, naslov i opis, i delovi iz `src/components/`. Svaki tekst ide u `messages/sr.json`. Pre nove komponente pogledaj da li slična već postoji.
4. **Ko gleda.** Ako se stranica razlikuje za prijavljenog, koristi `getVisitor()` i pokrij sva tri slučaja: prijavljen, `guest` i `unknown`.
5. **Forma**, ako postoji: šema iz `@stripoteka/schemas`, hook za poziv u `src/hooks/queries/`, hook za formu u `src/hooks/forms/` i tekst za svaki kod greške u `messages/sr.json`, pod `Errors`.
6. **Pogledaj je** u browseru na širokom ekranu i na 390 px, i uporedi sa dizajnom. Probaj dugačak tekst, prazne podatke i samo tastaturu.
7. **Testovi.** Playwright test u `web/tests/`, ime počinje brojem pravila (`rule 14: ...`). Pored uspeha proveri: server ne radi, stranica ne postoji, pogrešan unos i širinu 390 px.
8. **Provera.** Format, lint i Playwright testovi za tu stranicu. Sve ostalo pokreće CI.
