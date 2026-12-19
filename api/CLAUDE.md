# api: server Stripoteke

NestJS 12 server. Opšta pravila su u `../CLAUDE.md`, a moduli i model podataka u `../docs/tehnicki.md`.

## Komande

Pokreću se iz foldera `api/`:

- `npm run start:dev`: pokreće server na http://localhost:3000 i ponovo ga pokreće posle svake izmene
- `npm run build`: build
- `npm run lint`: lint (oxlint)
- `npm test`: unit testovi (Vitest)
- `npm run test:e2e`: e2e testovi
- `npm run format`: formatiranje (Prettier)

Posle svake izmene pokreni build, lint i testove.

## Baza

PostgreSQL 18 radi u Docker-u (`docker-compose.yml`). Podešavanja su u `.env`, napravljenom od `.env.example`; `.env` nikad ne ide u git.

- `docker compose up -d`: pokreće bazu u pozadini
- `docker compose stop`: zaustavlja bazu, podaci ostaju
- `docker compose down -v`: briše bazu sa svim podacima (samo kad korisnik to traži)

## Prisma

Šema je u `prisma/schema.prisma`, a migracije u `prisma/migrations/`. Server bazu koristi samo preko `PrismaService` (`src/prisma/`). Generisani kod je u `src/generated/prisma/`; ne menja se ručno i nije u git-u.

- `npx prisma migrate dev --name <ime>`: posle izmene šeme pravi novu migraciju, menja bazu i ponovo generiše kod
- `npx prisma generate`: ponovo generiše kod (npr. posle `git pull`)
- `npx prisma studio`: pregled podataka u browseru
- Ne pokreći `npx prisma init`: u projekat ubacuje skill-ove koje ne želimo.

Pravila:

- Postojeća migracija se nikad ne menja; ispravka je nova migracija.
- Šema i njena migracija idu u isti commit.
- Pravila koja šema ne može da izrazi proverava servis: ocena je od 1 do 5, a dodavanje na policu „imam“ uklanja „želim“.

## NestJS 12

- Verzija je verovatno novija od onoga što znaš. Kad nisi siguran, proveri dokumentaciju: https://docs.nestjs.com/llms.txt
- Projekat je ESM: relativni importi se završavaju sa `.js`, a `__dirname` ne postoji (koristi `import.meta.dirname`).
- Testovi su u Vitest-u, pa se mock pravi sa `vi.fn()`, ne sa `jest.fn()`.
- Za bazu, sesije i slično prvo pogledaj da li Nest ima svoj paket. Svaki novi paket se dodaje tek kad korisnik odobri.

## Raspored

- `src/main.ts` pravi aplikaciju i sluša na portu `PORT` (podrazumevano 3000).
- `src/app.module.ts` je glavni modul i uvozi sve ostale.
- Unit testovi stoje pored koda kao `*.spec.ts`, a e2e testovi su u `test/`.
- Svaki deo servera je poseban modul u `src/` (spisak je u tehničkom dokumentu).

## Testovi

Ako zadatak kaže kako da se testira, uradi tako. Ako ne kaže, testiraj ono što si menjao, malim testovima, bez širokih e2e testova.
