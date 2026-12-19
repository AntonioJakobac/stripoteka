# web: sajt Stripoteke

Next.js 16 sajt (App Router). Opšta pravila su u `../CLAUDE.md`, a spisak stranica i njihovih adresa u `../docs/tehnicki.md`.

## Komande

Pokreću se iz foldera `web/`:

- `npm run dev`: pokreće sajt na http://localhost:3001. Podatke uzima sa servera, pa mora da radi i `npm run start:dev` u `api/`
- `npm run build`: build, proverava i tipove
- `npm run lint`: lint (oxlint)
- `npm run format`: formatiranje (Prettier)
- `npm run test:e2e`: build i Playwright testovi. Sami pokreću server i sajt; mora da radi Docker sa bazom, a u `api/` da postoji `.env`
- `npm run api-types`: pravi `src/lib/api-types.ts` od `../api/openapi.json`. Pokreni kad se server promeni; CI odbija zastareo fajl

Posle svake izmene pokreni build, lint i testove.

## Next.js 16

- Verzija je verovatno novija od onoga što znaš. Pre pisanja koda pogledaj uputstvo u `node_modules/next/dist/docs/`.
- `agentRules` i `agentUpgrade` u `next.config.ts` ostaju isključeni, inače `next dev` pravi svoj `AGENTS.md`.

## Raspored

- `src/app/`: stranice. Svaka stranica sama uzima svoje podatke i ima svoj naslov i opis.
- `src/components/`: delovi koje koristi više stranica.
- `src/lib/api.ts`: jedino mesto koje zove server, na adresi `API_URL`. Kad server vrati 404, prikazuje se „Nema te stranice“, a za druge greške „Nešto je puklo“.
- `src/lib/plural.ts`: slaganje broja i imenice (1 broj, 2 broja, 5 brojeva).
- `tests/`: Playwright testovi. Ime testa počinje brojem pravila iz specifikacije.
- Stranica ne sme da dobije `loading.tsx` ako može da vrati 404: tada Next pošalje 200 pre nego što sazna da stranice nema.

## Stilovi

- Stilovi se pišu kroz Tailwind klase. Boje, fontovi, uglovi i senke su u `src/app/globals.css`, prema `../dizajn/stilovi.json`.
- Podrazumevane Tailwind boje su isključene. Boja koje nema u dizajnu se ne dodaje bez pitanja.
- Korice i kadrovi stripa imaju oštre uglove, dugmad i polja su zaobljena do kraja (`rounded-full`).
- Najmanja visina dugmeta je 44 px.
- Izgled ekrana je u `../dizajn/prototip/`.

## Tekst

Tekst na sajtu i adrese stranica su na srpskom, latinicom. Imena u kodu su na engleskom.
