# api: server Stripoteke

NestJS 12 server. Opšta pravila su u `../CLAUDE.md`, a moduli i model podataka u `../docs/tehnicki.md`.

## Komande

Pokreću se iz foldera `api/`:

- `npm run start:dev`: pokreće server na http://localhost:3000 i ponovo ga pokreće posle svake izmene
- `npm run build`: build
- `npm run lint`: lint (oxlint)
- `npm test`: unit testovi (Vitest)
- `npm run test:e2e`: e2e testovi, sa pravom bazom (mora da radi Docker)
- `npm run openapi`: upisuje opis svih adresa u `openapi.json`. Pokreni posle svake izmene kontrolera ili DTO-a; CI odbija zastareo fajl
- `npm run editor -- add <email>`: nalogu dodeljuje ulogu urednika; `remove` je oduzima
- `npm run format`: formatiranje (Prettier)

Posle izmene pokreni lint i testove za deo koji menjaš, npr. `npm run test:e2e -- catalog`. Build i sve testove pokreće CI.

## Baza

PostgreSQL 18 radi u Docker-u (`docker-compose.yml`). Podešavanja su u `.env`, napravljenom od `.env.example`; `.env` nikad ne ide u git.

- `docker compose up -d`: pokreće bazu u pozadini
- `docker compose stop`: zaustavlja bazu, podaci ostaju
- `docker compose down -v`: briše bazu sa svim podacima (samo kad korisnik to traži)

## Prisma

Šema je u `prisma/schema.prisma`, a migracije u `prisma/migrations/`. Bazu preko `PrismaService` (`src/prisma/`) koriste samo `*.repository.ts` klase, probni podaci (`src/seed/`), komanda za urednika (`src/editor/`), komanda za tekst pretrage (`src/search/`) i testovi. Generisani kod je u `src/generated/prisma/`; ne menja se ručno i nije u git-u.

- `npx prisma migrate dev --name <ime>`: posle izmene šeme pravi novu migraciju i menja bazu
- `npx prisma generate`: ponovo generiše kod. Pokreni ga posle svake migracije i posle `git pull`; `migrate dev` to ne radi sam
- `npm run seed`: upisuje izmišljene probne stripove, samo u lokalnu bazu
- `npm run search-text`: popunjava `searchText`, tekst po kom se traži. Pokreni ga posle migracije koja ga dodaje i posle svake izmene funkcije `fold` u `src/common/search-text.ts`
- `npx prisma studio`: pregled podataka u browseru
- Ne pokreći `npx prisma init`: u projekat ubacuje skill-ove koje ne želimo.

Pravila:

- Postojeća migracija se nikad ne menja; ispravka je nova migracija.
- Šema i njena migracija idu u isti commit.
- Pravila koja šema ne može da izrazi proverava servis, npr. dodavanje na policu „imam“ uklanja „želim“. Da je ocena od 1 do 5 proverava i sama baza, u migraciji `reviews`.

## NestJS 12

- Verzija je verovatno novija od onoga što znaš. Kad nisi siguran, proveri dokumentaciju: https://docs.nestjs.com/llms.txt
- Projekat je ESM: relativni importi se završavaju sa `.js`, a `__dirname` ne postoji (koristi `import.meta.dirname`).
- Testovi su u Vitest-u, pa se mock pravi sa `vi.fn()`, ne sa `jest.fn()`.
- Za bazu, sesije i slično prvo pogledaj da li Nest ima svoj paket. Svaki novi paket se dodaje tek kad korisnik odobri.

## Raspored

- `src/main.ts` pravi aplikaciju i sluša na portu `PORT` (podrazumevano 3000).
- `src/configure-app.ts` uključuje zaštite i provere koje važe za ceo server. Koriste ga i `main.ts` i testovi.
- `src/settings.ts` čita podešavanja iz okruženja. Novo podešavanje ide tu i u `.env.example`.
- `src/app.module.ts` je glavni modul i uvozi sve ostale.
- Svaki modul ima kontroler (adrese), servis (pravila), repository (upiti u bazu) i `*.dto.ts` (oblik odgovora). Kontroler zove servis, a servis zove repository; servis nikad ne koristi Prismu direktno (ADR 0012). Server vraća samo polja iz DTO-a, nikad ceo red iz baze.
- E2e testovi dele lokalnu bazu: svaki red koji dodaju ima svoj prefiks i briše se na kraju.
- Unit testovi stoje pored koda kao `*.spec.ts`, a e2e testovi su u `test/`.
- Svaki deo servera je poseban modul u `src/` (spisak je u tehničkom dokumentu).

## Adrese

Za dodavanje adrese koristi skill `add-endpoint`.

- Svaka adresa traži prijavu, osim kad ima `@Public()`. Javna može da bude samo ako to piše u specifikaciji.
- Adrese pod `/admin` prave se sa `@AdminController('...')` umesto `@Controller()`: ono traži urednika na svakoj adresi.
- Ko je prijavljen daje `@CurrentUser()`, a njegov id `@UserId()` iz `src/auth/user-id.ts`. Korisnika nikad ne uzimaj iz tela ili adrese zahteva.
- Podatke iz forme proverava zod šema iz `@stripoteka/schemas`: `@Body({ schema })`.
- Greška koju sajt prikazuje je kod, ne tekst: `apiError(status, [{ field, code }])`.
- `GET` nikad ne menja podatke, jer zaštita od tuđih sajtova proverava samo ostale metode.

## Testovi

Ako zadatak kaže kako da se testira, uradi tako. Ako ne kaže, testiraj ono što si menjao, malim testovima, bez širokih e2e testova.
