# web: sajt Stripoteke

Next.js 16 sajt (App Router). Opšta pravila su u `../CLAUDE.md`, a spisak stranica i njihovih adresa u `../docs/tehnicki.md`.

## Komande

Pokreću se iz foldera `web/`:

- `npm run dev`: pokreće sajt na http://localhost:3001
- `npm run build`: build, proverava i tipove
- `npm run lint`: lint (oxlint)
- `npm run format`: formatiranje (Prettier)

Posle svake izmene pokreni build i lint.

## Next.js 16

- Verzija je verovatno novija od onoga što znaš. Pre pisanja koda pogledaj uputstvo u `node_modules/next/dist/docs/`.
- `agentRules` i `agentUpgrade` u `next.config.ts` ostaju isključeni, inače `next dev` pravi svoj `AGENTS.md`.

## Stilovi

- Stilovi se pišu kroz Tailwind klase. Boje, fontovi, uglovi i senke su u `src/app/globals.css`, prema `../dizajn/stilovi.json`.
- Podrazumevane Tailwind boje su isključene. Boja koje nema u dizajnu se ne dodaje bez pitanja.
- Korice i kadrovi stripa imaju oštre uglove, dugmad i polja su zaobljena do kraja (`rounded-full`).
- Najmanja visina dugmeta je 44 px.
- Izgled ekrana je u `../dizajn/prototip/`.

## Tekst

Tekst na sajtu i adrese stranica su na srpskom, latinicom. Imena u kodu su na engleskom.
