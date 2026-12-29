# Stripoteka — tehnički dokument

18. decembar 2026. · Antonio

Ovo je kopija za čitanje. Glavna verzija je onlajn: https://claude.ai/artifact/TzZBSyRCzLRjf8hFsmBtE4

Ovaj dokument beleži tehničke odluke za prvu verziju Stripoteke (web sajt). Plan proizvoda kaže šta pravimo, ovaj dokument kako.

## Tehnologije

Sajt je Next.js, server je NestJS, a baza je PostgreSQL preko Prisme. Sve se piše u TypeScript-u.

| Deo | Izbor | Zašto |
| --- | --- | --- |
| Web sajt | Next.js (React) | Stranice se prave na serveru, pa ih Google nalazi; React kasnije pomaže i za aplikaciju za telefon |
| Stilovi | Tailwind CSS | Stil se piše kroz klase u HTML-u; boje, fontovi i senke dolaze iz dizajna |
| Server (API) | NestJS | Jasna podela na module; `nest g resource` pravi osnovu za svaki deo |
| Baza | PostgreSQL | Dobro čuva povezane podatke (izdavač → serijal → izdanje) i ima ugrađenu pretragu teksta |
| Rad sa bazom | Prisma | Cela šema baze na jednom mestu, migracije i tipovi za TypeScript |
| Prijava | @nestjs/authentication, sesije u bazi | Sve je kod nas i besplatno; Google nalog se kasnije dodaje istim paketom |
| Slike korica | Disk pri razvoju, S3 skladište kasnije | Na početku najjednostavnije; S3 (npr. Cloudflare R2) kad sajt bude javan |
| Testovi | Vitest i Supertest (server), Playwright (sajt) | Vitest dolazi uz NestJS 12 i brži je; Playwright klikne kroz sajt kao korisnik |
| Provera koda | oxlint i Prettier (server i sajt) | Ista pravila u celom projektu; oxlint je brz i hvata greške kao zaboravljen await |
| Lokalna baza | Docker | Baza se pokreće jednom komandom, ista kod svakog ko radi na projektu |
| Lokalno pokretanje | Aspire | `aspire run` pokreće bazu, server i sajt i prikazuje njihovo stanje i ispise na jednoj stranici |

Verzije biramo kad postavljamo projekte: najnovija stabilna verzija svake tehnologije u tom trenutku.

## Model podataka

Izdanje je u središtu: na njega se kače serijal, autori i police. Ocena i utisak idu na delo, pa ih dele sva izdanja iste priče.

(Crtež je u onlajn verziji.)

- **Katalog (unosi urednik):**
  - **Izdavač** (naziv, sajt, opis) → više **serijala**.
  - **Serijal** (naziv, drugi nazivi, izlazi ili završen) → više **izdanja**.
  - **Izdanje** (naslov, broj, godina, strana, korica).
  - **Delo** (originalna priča: naslov, godina) → više izdanja.
  - **Autor** (ime i prezime) → **Autor na izdanju** (uloga: scenario, crtež ili boja) ← izdanje.
- **Korisnici:**
  - **Korisnik** (email, ime, lozinka, urednik da ili ne) → **Stavka police** (imam, pročitao ili želim) ← izdanje.
  - **Korisnik** → **Ocena i utisak** (ocena 1 do 5, utisak; jedna po korisniku) ← delo.

Strelica ide od jednog ka mnogima: jedan izdavač ima mnogo serijala, jedno izdanje ima mnogo stavki na policama. Korisnik ima najviše jednu ocenu i utisak po delu; prosečna ocena dela računa se iz svih njih. Uz ovo postoji i tabela sesija za prijavu. Svako izdanje pripada serijalu (samostalni album je serijal sa jednim izdanjem) i ima svoje delo. Isto izdanje može biti na polici „imam“ i „pročitao“ u isto vreme; „imam“ i „želim“ sklanjaju jedno drugo. Cenu ne vodimo. Tačna polja i tipovi su u Prisma šemi u `api/`.

U kodu i bazi tabele imaju engleska imena:

| Na crtežu | U kodu i bazi |
| --- | --- |
| Izdavač, Serijal, Izdanje, Delo | `Publisher`, `Series`, `Edition`, `Work` |
| Autor, Autor na izdanju | `Author`, `EditionAuthor` |
| Korisnik, Stavka police, Ocena i utisak | `User`, `ShelfItem`, `Rating` |
| Sesija | `Session` |

## Nalog i prava

Prijava je naša, u NestJS-u: email i lozinka sada, Google nalog kasnije. Pravila proverava server pri svakom zahtevu; sajt samo sakriva dugmad.

- **Lozinka** se čuva samo šifrovana (scrypt), nikad kao tekst.
- **Sesija** se čuva u bazi, a browser dobija kolačić koji JavaScript ne može da pročita (httpOnly). Odjava briše sesiju.
- **Zaboravljena lozinka** šalje link na email, koji važi jedan sat. Za to treba servis za slanje mejlova (otvoreno pitanje).
- **Uloge** su tri: posetilac (bez naloga), korisnik i urednik. Ulogu urednika dodeljuje komanda na serveru (vidi Admin deo).
- **Ime na polici** korisnik bira pri registraciji. Javno je i jedinstveno, a od njega se pravi adresa profila (`/korisnik/jelena`).

| Radnja | Posetilac | Korisnik | Urednik |
| --- | --- | --- | --- |
| Čitanje kataloga, ocena, utisaka i tuđih polica | da | da | da |
| Svoje police, ocene i utisci | ne | da | da |
| Brisanje tuđeg utiska | ne | ne | da, samo neprikladnog |
| Unos i izmena stripova, serijala i izdavača | ne | ne | da |

U NestJS-u ovo radi čuvar (Guard): jedan za „mora biti prijavljen“, jedan za „mora biti urednik“.

## Admin deo

Stripove, serijale i izdavače unose i menjaju samo urednici (admini), u admin delu sajta na adresi `/admin`.

- **Šta je u njemu:** unos i izmena izdanja, serijala, izdavača, autora i dela, otpremanje korica, masovni uvoz. Neprikladan utisak urednik briše na stranici stripa.
- **Zaštita na dva mesta:** sajt sakriva link ka admin delu, posetioca šalje na prijavu, a običnog korisnika na početnu; server odbija svaku izmenu kataloga od nekog ko nije urednik (greška 403), i kad neko zaobiđe sajt.
- **Kako neko postaje urednik:** nema registracije za urednike. Urednik se prvo registruje kao običan korisnik, a onda mu komanda u `api/` (`npm run editor -- add <email>`) dodeli ulogu; `remove` je oduzima. Dodela uloge iz samog admin dela čeka kasniju verziju.
- **Brisanje:** pogrešan unos može da se obriše samo ako ništa ne visi o njemu: izdavač bez serijala, serijal i autor bez izdanja, izdanje koje nije ni na jednoj polici. Sa poslednjim izdanjem briše se i delo, a ako delo ima ocene, brisanje se odbija.

## Pretraga

I tekst u bazi i ono što korisnik ukuca svode se na isti oblik, pa „Zagor“, „zagor“ i „Загор“ daju isti rezultat.

1. **Ćirilica u latinicu:** љ → lj, њ → nj, џ → dž, i tako za sva slova.
2. **Bez kvačica:** č i ć → c, š → s, ž → z, a „đ“ i „dj“ → d, jer se bez kvačica kuca i „djordje“ i „dorde“. U adresama stranica đ ostaje dj.
3. **Mala slova** i jedan razmak između reči.

Svaki izdavač, serijal, izdanje, autor i delo ima dodatno polje `searchText` sa tim svedenim tekstom. Popunjava ga server pri svakom upisu, istom funkcijom kojom svodi i upit. Posle izmene te funkcije stare redove popunjava komanda `npm run search-text`.

- **Delimično kucanje:** dovoljan je početak reči, pa „zago“ nalazi „Zagor“.
- **Pogrešno kucanje:** kad nema nijednog rezultata, svaka reč od bar 4 slova sme da ima jednu grešku, pa „zagr“ nalazi „Zagor“ (ADR 0024).
- **Drugi nazivi:** serijal ima listu drugih naziva (npr. „Tex Willer“ uz „Teks Viler“), i oni ulaze u pretragu.
- **Šta se pretražuje:** naslov izdanja, serijal, autor i izdavač, kao u planu.
- **Gde je:** polje za pretragu je u zaglavlju svake stranice i vodi na `/pretraga`.

Posebna aplikacija za pretragu (npr. Meilisearch) nije potrebna za prvu verziju; PostgreSQL je dovoljan za nekoliko desetina hiljada izdanja.

## Slike korica

Urednik otpremi jednu sliku korice, a server od nje napravi tri veličine u formatu WebP.

| Veličina | Širina | Gde se vidi |
| --- | --- | --- |
| Mala | 160 px | Police, liste, rezultati pretrage |
| Srednja | 480 px | Stranica stripa |
| Velika | 1200 px | Uvećan prikaz korice |

- **Gde se čuvaju:** dok razvijamo, u folderu na disku; za betu i javni sajt u S3 skladištu (npr. Cloudflare R2). U bazi se čuva samo ime slike.
- **Ograničenja:** JPG, PNG ili WebP, najviše 10 MB, visoka bar 1000 px, sa stranama do 8000 px, i jedna strana najviše tri puta duža od druge.
- **Original se ne čuva**, samo tri napravljene slike. Manja slika se ne uvećava.
- **Dozvola:** uz svaku koricu čuvamo izvor (izdavač ili ko je dao sliku) i da li imamo dozvolu. Korica bez dozvole se ne prikazuje; umesto nje ide prazna korica sa naslovom, a server ni njenu adresu ne otvara nikom osim uredniku.

## Unos kataloga

Urednik unosi izdanja na dva načina: jedno po jedno kroz formu, ili mnogo odjednom iz CSV ili JSON fajla. Bez masovnog uvoza ne stižemo do 500 izdanja pre otvaranja.

**Forma u admin panelu**

- Serijal, izdavač, autor i delo biraju se iz liste dok se kuca; ako ne postoje, dodaju se na licu mesta.
- Server odbija duplikat: isti izdavač, serijal i broj već postoje.

**Masovni uvoz**

1. **Provera:** urednik otpremi fajl, a server ga samo pročita i pokaže pregled: koliko je novih izdanja, koliko izmena i koje greške su u kom redu. U bazu se još ništa ne upisuje.
2. **Potvrda:** posle potvrde server upisuje sve odjednom. Ako nešto pukne, ne upisuje se ništa, pa nema polovičnog uvoza.
3. **Ponovni uvoz** istog fajla menja postojeća izdanja (prepoznaje ih po izdavaču, serijalu i broju, a izdanje bez broja po naslovu), ne pravi duplikate.

Jedan red je jedno izdanje. Više autora se odvaja znakom `|`, a uloga (scenario, crtež, boja) ide posle dvotačke. Prazna ćelija ne briše ništa: postojeća vrednost ostaje. Kolona `delo` se popunjava samo za ponovna izdanja iste priče; prazna znači novo delo. Korice se dodaju posle uvoza, kroz formu.

Fajl je CSV (kolone odvojene zarezom ili tačkom-zarezom, kako Excel sačuva) ili JSON, u UTF-8, najviše 2 MB i 1000 stripova. Sva pravila su u `docs/specs/admin-uvoz.md`.

```csv
izdavac,serijal,broj,naslov,godina,strana,autori,delo
Plavi vagon,Kapetan Bura,12,Svetionik koji ne spava,2024,96,Vesna Murat:scenario|Damir Lukin:crtež,Svetionik koji ne spava
Plavi vagon,Kapetan Bura,13,Ostrvo bez senke,2024,96,Vesna Murat:scenario|Damir Lukin:crtež,Ostrvo bez senke
```

Primer je izmišljen. JSON fajl ima ista polja, kao lista objekata.

## Struktura projekta

Sve je u jednom repozitorijumu, `stripoteka`: server, sajt, dokumenti i dizajn, svaki u svom folderu.

| Folder | Šta je u njemu |
| --- | --- |
| `api/` | NestJS server, Prisma šema i migracije, testovi servera |
| `web/` | Next.js sajt, testovi sajta |
| `packages/schemas/` | Pravila za forme (zod šeme), koriste ih i server i sajt |
| `docs/`, `dizajn/` | Plan, tehnički dokument, specifikacije feature-a, odluke (`docs/adr/`), lekcije, dizajn |
| `.claude/` | Agenti dizajner i tester |

Glavni `CLAUDE.md` u korenu se učitava uvek, a `api/CLAUDE.md` i `web/CLAUDE.md` samo kad se radi u tim folderima. Funkcija koja ima i server i sajt ide u dva pull requesta: prvo server, pa sajt.

Sve u kodu i git-u je na engleskom (imena, tabele, commit poruke), a tekst na sajtu i adrese stranica na srpskom.

**Tekstovi sajta** su u jednom fajlu, `web/messages/sr.json`, a ne u komponentama. Sajt ih čita paketom `next-intl`. Zato se rečenica menja na jednom mestu, a kasnije može da se doda i drugi jezik.

**Kako sajt i server znaju isti oblik podataka:** server automatski opisuje sve svoje adrese i podatke (OpenAPI, preko Swagger-a), a sajt iz tog opisa pravi TypeScript tipove komandom. Tako ne prepisujemo tipove ručno na dva mesta.

**Server (`api/`), jedan modul po delu:**

```
prisma/schema.prisma      šema baze
src/publishers  series  editions  works  authors
src/auth                  registracija, prijava, sesije
src/shelves  ratings      police, ocene i utisci
src/search  import  covers
src/home                  sve za početnu, u jednom zahtevu
test/                     testovi celog servera
```

**Adrese stranica na sajtu**, sa čitljivim imenima na latinici:

| Stranica | Adresa |
| --- | --- |
| Početna | `/` |
| Pretraga | `/pretraga?q=zagor` |
| Strip (izdanje) | `/strip/kapetan-bura-12` |
| Serijal | `/serijal/kapetan-bura` |
| Izdavač | `/izdavac/plavi-vagon` |
| Profil i police | `/korisnik/jelena` |
| Prijava i registracija | `/prijava` |
| Admin | `/admin` |

## Okruženja i hosting

Za sada sve radi samo lokalno, a hosting biramo pred zatvorenu betu.

| Okruženje | Kada | Šta radi |
| --- | --- | --- |
| Lokalno | Od prvog koda | Baza u Docker-u, server i sajt na tvom računaru, izmišljeni podaci za probu |
| Beta | Faza 3 plana | Pravi katalog, 20 do 50 korisnika, posebna baza |
| Javno | Faza 4 plana | Isto kao beta, uz domen i dnevnu rezervnu kopiju baze |

- **Tajni podaci** (lozinka baze, ključevi) su samo u `.env` fajlu, koji ne ide na GitHub; u repozitorijumu je `.env.example` sa praznim vrednostima.
- **Predlozi za hosting**, da se odluči pred betu: jednostavan servis koji se povezuje sa GitHub-om (Railway ili Render, oko 5 do 20 evra mesečno), ili svoj server (Hetzner VPS, oko 5 evra, ali više podešavanja). Cene su okvirne i treba ih proveriti tada.
- **Proveriti kad izaberemo hosting:** šta posetilac vidi kad server ne radi. Posrednik ispred servera (program koji prosleđuje zahteve) može tada sam da odgovori 404, pa bi sajt za postojeći strip rekao „Nema te stranice“ umesto „Nešto je puklo“. Sajt treba da veruje samo odgovoru 404 koji je poslao naš server.
- **Sakriti adresu servera kad izaberemo hosting:** odgovori na `/api/...` nose zaglavlje `x-middleware-rewrite`, u kome piše interna adresa servera. Posrednik ispred sajta treba da ga ukloni.

## Otvorena pitanja

- [ ] Hosting za betu i javni sajt (predlozi u sekciji Okruženja i hosting).
- [ ] Servis za slanje mejlova za zaboravljenu lozinku, npr. Resend ili Postmark.
- [ ] Da li korisnik mora da potvrdi email pre nego što napravi policu? Za sada ne; odlučuje se pre bete, kad stigne potvrda emaila.
- [x] Da li korisnici mogu da prijave neprikladan utisak uredniku? Ne u prvoj verziji.
- [ ] Da li čuvamo istoriju izmena kataloga (ko je i kada menjao), kad bude više urednika?
