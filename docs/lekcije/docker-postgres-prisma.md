# Docker, PostgreSQL i Prisma: kako server Stripoteke radi sa bazom

Ovaj dokument objašnjava tri alata koja čuvaju podatke Stripoteke, i kako ih NestJS server koristi. Primeri su iz našeg projekta, sa izmišljenim stripovima.

Kratko, pre detalja:

| Alat | Šta radi | Primer iz Stripoteke |
| --- | --- | --- |
| **PostgreSQL** | Baza: čuva podatke u tabelama | Tabela `Edition` sa svim izdanjima |
| **Docker** | Pokreće PostgreSQL na tvom računaru, bez instalacije | `docker compose up -d` |
| **Prisma** | Most između TypeScript koda i baze | `prisma.edition.findMany()` umesto SQL-a |
| **NestJS** | Server koji prima zahteve sa sajta i koristi Prismu | `GET /editions/42` vraća jedno izdanje |

---

## 1. Ceo put jednog zahteva

Čitalac otvori stranicu stripa. Evo šta se dešava dok ne vidi podatke:

```
Sajt (Next.js)                   "daj mi izdanje broj 42"
   │  GET /editions/42
   ▼
NestJS: Controller               prima zahtev, čita broj 42 iz adrese
   │
   ▼
NestJS: Service                  pravila: šta se vraća i ko sme
   │  prisma.edition.findUnique({ where: { id: 42 } })
   ▼
Prisma Client                    pretvara poziv u SQL
   │  SELECT ... FROM "Edition" WHERE id = 42
   ▼
Adapter (@prisma/adapter-pg)     predaje SQL drajveru
   ▼
Drajver (pg)                     šalje SQL preko mreže, port 5432
   ▼
PostgreSQL u Docker kontejneru   pronađe red i vrati ga
```

Odgovor ide istim putem nazad: baza → Prisma (pretvori red u TypeScript objekat) → Service → Controller → sajt (JSON).

Svaki deo zna samo za susede. Controller ne zna za SQL, a baza ne zna za NestJS.

---

## 2. Docker: baza bez instalacije

### Koji problem rešava

Da bi server radio, negde mora da radi PostgreSQL. Mogao bi da ga instaliraš na Windows, ali tada:

- svako na projektu ima drugu verziju i druga podešavanja;
- baza stalno radi u pozadini, i kad ne radiš na Stripoteci;
- teško je obrisati sve i krenuti iz početka.

Docker pokreće PostgreSQL u zatvorenoj „kutiji“, sa tačnom verzijom koju smo izabrali. Jednom komandom je upališ, jednom ugasiš.

### Četiri pojma

| Pojam | Šta je | Kao... |
| --- | --- | --- |
| **Image** | Gotov paket programa, skinut sa interneta (`postgres:18`) | Instalacioni disk |
| **Kontejner** | Program koji radi iz image-a, odvojen od ostatka računara | Instaliran program koji radi |
| **Volume** | Mesto na disku gde kontejner čuva podatke | Spoljni disk zakačen na kontejner |
| **Port** | „Vrata“ kroz koja se sa računara ulazi u kontejner | Broj stana na adresi |

Važno: kontejner se može obrisati i napraviti ponovo, a podaci ostaju jer su u volume-u.

### Naš `api/docker-compose.yml`, red po red

```yaml
services:
  db:                                   # naš kontejner se zove "db"
    image: postgres:18                  # koristi image PostgreSQL 18
    environment:                        # podešavanja koja image čita pri prvom pokretanju
      POSTGRES_USER: ${POSTGRES_USER}         # korisnik baze, iz .env
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD} # lozinka, iz .env
      POSTGRES_DB: ${POSTGRES_DB}             # ime baze, iz .env
    ports:
      - '5432:5432'                     # port 5432 na računaru → port 5432 u kontejneru
    volumes:
      - db-data:/var/lib/postgresql     # podaci baze idu u volume "db-data"

volumes:
  db-data:                              # Docker sam pravi ovaj volume
```

`${POSTGRES_USER}` znači „uzmi vrednost iz `.env` fajla“. Docker Compose sam čita `.env` iz istog foldera.

### `.env` i `.env.example`

```env
POSTGRES_USER=stripoteka
POSTGRES_PASSWORD=promeni-me
POSTGRES_DB=stripoteka
DATABASE_URL=postgresql://stripoteka:promeni-me@localhost:5432/stripoteka
```

- **`.env.example`** ide u git. Pokazuje koja podešavanja postoje, sa lažnom lozinkom.
- **`.env`** je kopija sa pravom lozinkom. Git ga ignoriše, pa nikad ne ide na GitHub.

`DATABASE_URL` je cela adresa baze u jednom redu. Koriste je Prisma i server:

```
postgresql://stripoteka:lozinka@localhost:5432/stripoteka
             └ korisnik └ lozinka └ računar └ port └ ime baze
```

### Komande

Pokreću se iz foldera `api/`:

| Komanda | Šta radi |
| --- | --- |
| `docker compose up -d` | Pravi i pokreće kontejner u pozadini (`-d`). Prvi put skida image. |
| `docker compose ps` | Pokazuje da li kontejner radi |
| `docker compose logs db` | Pokazuje šta je baza ispisala (korisno kad nešto ne radi) |
| `docker compose stop` | Gasi kontejner; podaci ostaju |
| `docker compose down` | Briše kontejner; podaci ostaju u volume-u |
| `docker compose down -v` | Briše kontejner **i volume**: sva baza nestaje |

### Probaj: uđi u bazu

```bash
docker compose exec db psql -U stripoteka -d stripoteka
```

`exec` pokreće komandu unutar kontejnera, a `psql` je PostgreSQL-ov program za kucanje SQL-a. Unutra probaj `\dt` (spisak tabela) i `\q` (izlaz). Za sada nema tabela; njih pravi Prisma.

---

## 3. PostgreSQL: podaci u tabelama

### Tabela, red, kolona

Baza čuva podatke u tabelama, kao Excel. Svaka **kolona** ima ime i tip, a svaki **red** je jedan zapis.

Tabela `Publisher` (izdavači):

| id | name | website |
| --- | --- | --- |
| 1 | Zvezdani list | zvezdanilist.example |
| 2 | Tinta i papir | NULL |

- **`id`** je **primarni ključ**: broj po kome se red pronalazi. Nikad se ne ponavlja.
- **`NULL`** znači „nema vrednosti“ (izdavač nema sajt).

### Veze između tabela: strani ključ

Tabela `Series` (serijali):

| id | name | publisherId |
| --- | --- | --- |
| 10 | Kapetan Oblak | 1 |
| 11 | Senke nad Dunavom | 1 |
| 12 | Mali Robot Bata | 2 |

`publisherId` je **strani ključ**: pokazuje na `id` u tabeli `Publisher`. Tako baza zna da „Kapetan Oblak“ izdaje „Zvezdani list“. Baza ne dozvoljava `publisherId = 99` ako izdavač 99 ne postoji.

### SQL: jezik baze

```sql
-- svi serijali izdavača 1
SELECT name FROM "Series" WHERE "publisherId" = 1;

-- serijali zajedno sa imenom izdavača (JOIN spaja dve tabele)
SELECT s.name, p.name AS publisher
FROM "Series" s
JOIN "Publisher" p ON p.id = s."publisherId";

-- novi izdavač
INSERT INTO "Publisher" (name) VALUES ('Strip Sever');
```

SQL nećemo pisati ručno: to radi Prisma. Ali dobro je znati šta se dešava ispod.

### Pravila koja čuva baza

- **Jedinstvenost (unique):** jedan korisnik ima najviše jednu ocenu po delu. Baza odbija drugu, čak i kad server pogreši.
- **Obavezna polja (NOT NULL):** izdanje mora imati naslov.
- **`pg_trgm`:** dodatak za pretragu po sličnosti, da „zagr“ nađe „Zagor“. Proverili smo da radi u našem kontejneru, ali ga pretraga na kraju ne koristi ([ADR 0024](../adr/0024-pretraga-bez-pg-trgm.md)).

---

## 4. Prisma: TypeScript umesto SQL-a

Prisma je **ORM** (Object-Relational Mapping): alat koji redove iz baze pretvara u TypeScript objekte i obrnuto. Ima tri dela:

| Deo | Fajl ili komanda | Šta radi |
| --- | --- | --- |
| **Šema** | `prisma/schema.prisma` | Opis tabela i veza |
| **Migracije** | `npx prisma migrate dev` | Od šeme pravi SQL i menja bazu |
| **Client** | `npx prisma generate` | Pravi TypeScript kod za upite, sa tipovima iz šeme |

### Šema

Primer (prava šema dolazi u sledećem koraku):

```prisma
generator client {
  provider = "prisma-client"
  output   = "../src/generated/prisma"   // gde Prisma piše generisani kod
}

datasource db {
  provider = "postgresql"
}

model Publisher {
  id      Int      @id @default(autoincrement())
  name    String
  website String?
  series  Series[]
}

model Series {
  id          Int       @id @default(autoincrement())
  name        String
  publisherId Int
  publisher   Publisher @relation(fields: [publisherId], references: [id])
  editions    Edition[]
}

model Edition {
  id       Int    @id @default(autoincrement())
  title    String
  number   Int?
  year     Int?
  seriesId Int
  series   Series @relation(fields: [seriesId], references: [id])
  workId   Int
  work     Work   @relation(fields: [workId], references: [id])
}

model Work {
  id       Int       @id @default(autoincrement())
  title    String
  editions Edition[]
  ratings  Rating[]
}

model Rating {
  id     Int     @id @default(autoincrement())
  value  Int
  review String?
  userId Int
  workId Int
  work   Work    @relation(fields: [workId], references: [id])

  @@unique([userId, workId])
}
```

Šta znače oznake:

| Oznaka | Značenje |
| --- | --- |
| `model Publisher` | Tabela `Publisher` |
| `Int`, `String` | Tip kolone: ceo broj, tekst |
| `String?` | Znak pitanja: polje može biti prazno (`NULL`) |
| `@id` | Primarni ključ |
| `@default(autoincrement())` | Baza sama dodeljuje 1, 2, 3... |
| `Series[]` | Jedan izdavač ima više serijala (ovo nije kolona, samo veza za Prismu) |
| `@relation(fields: [publisherId], references: [id])` | `publisherId` je strani ključ ka `Publisher.id` |
| `@@unique([userId, workId])` | Par korisnik + delo se ne sme ponoviti: jedna ocena po delu |

Ocena od 1 do 5 nije u šemi: tu proveru radi server pre upisa.

### `prisma.config.ts`

Prisma 7 adresu baze čita iz ovog fajla, ne iz šeme:

```ts
import { defineConfig, env } from 'prisma/config';

process.loadEnvFile();   // Node 24 sam čita .env, bez dodatnog paketa

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: { url: env('DATABASE_URL') },
});
```

### Migracije

Migracija je fajl sa SQL komandama koje menjaju bazu. Kad promeniš šemu:

```bash
npx prisma migrate dev --name add_series
```

Prisma tada:

1. uporedi šemu sa bazom i vidi šta je novo;
2. napravi fajl `prisma/migrations/20261219120000_add_series/migration.sql`;
3. izvrši ga na bazi.

Posle toga uvek pokreni i `npx prisma generate` (vidi ispod).

Sadržaj tog fajla izgleda otprilike ovako:

```sql
CREATE TABLE "Series" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "publisherId" INTEGER NOT NULL,
    CONSTRAINT "Series_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Series" ADD CONSTRAINT "Series_publisherId_fkey"
    FOREIGN KEY ("publisherId") REFERENCES "Publisher"("id");
```

Migracije idu u git. Tako svako ko preuzme projekat dobije istu bazu, korak po korak, a na serveru u produkciji se pokreće `npx prisma migrate deploy`.

Pravilo: **staru migraciju nikad ne menjaj.** Ako nešto treba ispraviti, pravi se nova.

### Generisanje Client-a

```bash
npx prisma generate
```

Prisma čita šemu i piše TypeScript kod u `src/generated/prisma/`. Taj kod ne menjamo i ne ide u git, jer se uvek može ponovo generisati. Pokrećeš ga kad preuzmeš projekat i posle svake migracije: u Prismi 7 `migrate dev` to ne radi sam, iako u njegovoj pomoći piše da radi.

### Upiti sa Prisma Client-om

Prisma zna tipove iz šeme, pa editor podvlači grešku pre pokretanja, na primer kad napišeš `titel` umesto `title`.

```ts
// jedno izdanje po id-u
const edition = await prisma.edition.findUnique({ where: { id: 42 } });

// izdanje zajedno sa serijalom i izdavačem (include = povuci i povezane redove)
const full = await prisma.edition.findUnique({
  where: { id: 42 },
  include: { series: { include: { publisher: true } } },
});
// full.series.publisher.name === 'Zvezdani list'

// svi serijali jednog izdavača, po imenu
const series = await prisma.series.findMany({
  where: { publisherId: 1 },
  orderBy: { name: 'asc' },
});

// novi izdavač
const publisher = await prisma.publisher.create({
  data: { name: 'Strip Sever' },
});

// ocena: upiši novu ili izmeni postojeću (upsert = update ili insert)
await prisma.rating.upsert({
  where: { userId_workId: { userId: 7, workId: 3 } },
  create: { userId: 7, workId: 3, value: 5, review: 'Odličan kraj serijala.' },
  update: { value: 5, review: 'Odličan kraj serijala.' },
});

// prosečna ocena dela i broj ocena
const stats = await prisma.rating.aggregate({
  where: { workId: 3 },
  _avg: { value: true },
  _count: true,
});
// stats._avg.value === 4.3, stats._count === 12
```

### Adapter: veza sa bazom

Prisma Client piše SQL, ali ga ne šalje sam. Šalje ga drajver `pg`, a adapter `@prisma/adapter-pg` ih spaja:

```ts
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });
```

### Prisma Studio

```bash
npx prisma studio
```

Otvara stranicu u browseru gde vidiš i menjaš podatke u tabelama, kao u Excel-u. Korisno dok učiš i kad proveravaš šta je upisano.

---

## 5. NestJS i Prisma zajedno

U NestJS-u se Prisma ne pravi svuda iznova. Pravi se **jednom**, u servisu `PrismaService`, i taj jedan primerak dobijaju svi koji ga traže. To je **dependency injection**: klasa u konstruktoru kaže šta joj treba, a NestJS joj to preda.

### `PrismaService`: jedna veza za ceo server

```ts
// src/prisma/prisma.service.ts
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  constructor() {
    super({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
  }

  async onModuleInit() {
    await this.$connect();      // kad server krene: poveži se na bazu
  }

  async onModuleDestroy() {
    await this.$disconnect();   // kad se server gasi: zatvori vezu
  }
}
```

```ts
// src/prisma/prisma.module.ts
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Global()                       // dostupan svim modulima bez posebnog uvoza
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
```

### Modul koji koristi bazu: izdanja

```ts
// src/editions/editions.repository.ts
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class EditionsRepository {
  constructor(private readonly prisma: PrismaService) {}   // NestJS ubaci PrismaService

  findById(id: number) {
    return this.prisma.edition.findUnique({
      where: { id },
      include: { series: { include: { publisher: true } } },
    });
  }
}
```

```ts
// src/editions/editions.service.ts
import { Injectable, NotFoundException } from '@nestjs/common';
import { EditionsRepository } from './editions.repository.js';

@Injectable()
export class EditionsService {
  constructor(private readonly repository: EditionsRepository) {}

  async findOne(id: number) {
    const edition = await this.repository.findById(id);
    if (!edition) {
      throw new NotFoundException();   // sajt dobija grešku 404
    }
    return edition;
  }
}
```

```ts
// src/editions/editions.controller.ts
import { Controller, Get, Param, ParseIntPipe } from '@nestjs/common';
import { EditionsService } from './editions.service.js';

@Controller('editions')
export class EditionsController {
  constructor(private readonly editions: EditionsService) {}

  @Get(':id')                                       // GET /editions/42
  findOne(@Param('id', ParseIntPipe) id: number) {  // "42" iz adrese postaje broj 42
    return this.editions.findOne(id);
  }
}
```

Podela posla:

- **Controller:** adrese i ulazni podaci. Ne zna za bazu.
- **Service:** pravila („izdanje ne postoji → 404“, „samo urednik menja katalog“). Ne zna za Prismu.
- **Repository:** upiti u bazu. Ne zna za pravila.
- **PrismaService:** veza sa bazom.

### Kako se ovo testira

U unit testu servis ne treba pravu bazu: umesto repository klase dobije lažnu verziju napravljenu sa `vi.fn()`:

```ts
const repository = { findById: vi.fn().mockResolvedValue(null) };
const service = new EditionsService(repository as never);

await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
```

E2e testovi rade sa pravom bazom u Docker-u, da proverimo i SQL i pravila baze.

---

## 6. Ceo proces korak po korak

### Prvi put, na novom računaru

```bash
npm install                    # u korenu projekta: skine pakete za server i sajt
cd api
cp .env.example .env           # pa u .env upiši svoju lozinku na dva mesta
docker compose up -d           # pokrene bazu
npx prisma migrate dev         # napravi sve tabele iz migracija
npx prisma generate            # napravi Prisma Client
npm run start:dev              # pokrene server na http://localhost:3000
```

### Svaki dan

```bash
docker compose up -d           # ako baza ne radi (npr. posle restarta računara)
npm run start:dev
```

### Kad menjaš šemu (npr. dodaješ polje `pageCount` izdanju)

1. U `schema.prisma` dodaš `pageCount Int?` u `model Edition`.
2. `npx prisma migrate dev --name add_edition_page_count`: nova migracija i izmena baze.
3. `npx prisma generate`: Client sada zna za `pageCount`.
4. Koristiš ga u kodu: `prisma.edition.update({ where: { id: 42 }, data: { pageCount: 48 } })`.
5. Build, lint, testovi, pa commit šeme **i** nove migracije zajedno.

---

## 7. Česte greške

| Poruka | Uzrok | Rešenje |
| --- | --- | --- |
| `Can't reach database server at localhost:5432` | Baza ne radi | `docker compose up -d`, pa `docker compose ps` |
| `password authentication failed` | Lozinka u `DATABASE_URL` nije ista kao `POSTGRES_PASSWORD` | Uskladi ih u `.env` |
| `port is already allocated` | Nešto drugo već koristi port 5432 | Ugasi taj program ili promeni port u `docker-compose.yml` |
| `Property 'pageCount' does not exist` | Šema je promenjena, a Client nije ponovo generisan | `npx prisma generate` |
| `Unique constraint failed on the fields: (userId, workId)` | Korisnik već ima ocenu za to delo | Koristi `upsert` umesto `create` |

Ako se promeni lozinka u `.env` posle prvog pokretanja, baza je ne prihvata automatski: `POSTGRES_PASSWORD` se čita samo kad se volume pravi prvi put. Tada je najlakše `docker compose down -v` (briše probne podatke) pa `docker compose up -d`.
