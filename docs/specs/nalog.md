# Nalog

- **Status:** odobreno
- **Grane:** `chore/shared-schemas`, pa `feature/account-api`, pa `feature/account-web`
- **Ekrani:** `Prijava`, `Zaglavlje` i poziv na prijavu iz `StripGost` u `dizajn/prototip/`

## Šta i za koga

Posetilac može da napravi nalog i da se prijavi emailom i lozinkom. Nalog će mu trebati za police, ocene i utiske; katalog i dalje radi i bez njega.

## Šta ne radimo sada

| Šta | Kada dolazi |
| --- | --- |
| „Zaboravio si lozinku?“ i potvrda emaila | pre bete, kad izaberemo servis za mejlove. Link se do tada ne prikazuje |
| Promena imena, emaila i lozinke, brisanje naloga | pre bete |
| Zaštita od izmišljene adrese posetioca (pravilo 10) | sa hostingom, jer pravu adresu upisuje njegov posrednik |
| Prijava Google nalogom | kasnije. Dugme „uskoro“ iz dizajna se ne prikazuje |
| Stranica profila `/korisnik/<adresa>` i „Moje police“ u meniju | sa Policama |
| Poziv na prijavu kod utisaka | sa Ocenama i utiscima |
| Dodela uloge urednika | sa Admin delom |

## Pravila

**Registracija**

1. Korisnik upisuje ime na polici, email i lozinku. Posle uspešne registracije je odmah prijavljen.
2. Ime na polici ima od 3 do 30 znakova: slova latinice (a–z i č, ć, ž, š, đ), cifre, razmak i crtica. Počinje i završava se slovom ili cifrom. Razmaci na krajevima se brišu, više razmaka zaredom postaje jedan, i tek onda se meri dužina.
3. Od imena nastaje adresa profila: mala slova, bez kvačica (đ postaje dj), a razmaci i crtice zaredom postaju jedna crtica. „Čika Đorđe“ postaje `cika-djordje`. Ime je zauzeto ako je njegova adresa zauzeta: „Jelena“ i „jelena“, ili „Ana Marija“ i „Ana-Marija“, ne mogu da postoje zajedno.
4. Imena čija je adresa `admin`, `urednik` ili `stripoteka` su uvek zauzeta, da se niko ne predstavlja kao mi.
5. Email se svuda svodi na mala slova i bez razmaka na krajevima: pri registraciji, pri prijavi i kad se broje pokušaji. Jedan email može da ima samo jedan nalog. Prolazi „ Jelena@Primer.rs “. Ne prolaze `jelena`, `jelena@`, `jelena@primer`, `a b@primer.rs` ni duži od 254 znaka.
6. Lozinka ima od 8 do 128 znakova, bez drugih uslova. Ne skraćuje se i razmaci se ne brišu.
7. Oblik podataka se proverava dok korisnik kuca. Greška se pojavi ispod polja čim počne da ga popunjava, jedna po polju, i nestane čim je unos ispravan. Polje koje još nije dirao nema grešku, a ono koje je popunio browser računa se kao popunjeno. Jedino greška za email čeka da korisnik izađe iz polja, jer nijedan email nije ispravan dok se ne dopiše do kraja. Zauzeto ime i email javlja server tek posle slanja, oba odjednom; ta poruka nestaje kad korisnik promeni polje, a ostalo upisano ostaje. Server sva pravila proverava i sam.
8. Kad dvoje u istom trenutku traže isto ime ili email, jedan dobija nalog, a drugi poruku da je zauzeto.

**Prijava i odjava**

9. Pogrešan email i pogrešna lozinka daju isti odgovor. Server radi istu proveru lozinke i kad nalog ne postoji, pa se ni po vremenu ne vidi razlika. Pre toga se proverava samo da polja nisu prazna.
10. Broje se svi pokušaji, i uspešni. Za 15 minuta sa iste adrese dozvoljeno je 5 prijava za isti email i 30 ukupno, a za sat vremena 30 registracija. Brojevi se menjaju podešavanjem. Ograničenje ne važi za katalog, a restart servera sme da ga poništi.
11. Korisnik ostaje prijavljen i kad zatvori browser. Odjavljuje se sam posle 30 dana bez posete, a najkasnije posle 90 dana. Kolačić traje 90 dana, a dane bez posete meri baza.
12. Odjava važi samo za taj uređaj, i stari kolačić posle nje ne radi. Korisnik ostaje na istoj stranici, sada kao posetilac. Odjava uspeva i kad je sesija već istekla. Server prvo briše sesiju, pa tek onda kolačić. Ako brisanje sesije ne uspe, vraća grešku i ne dira kolačić, pa korisnik ostaje prijavljen i vidi poruku iz pravila 20.

**Sajt**

13. `/prijava` otvara prijavu, a `/prijava?tab=registracija` registraciju. Svaki drugi `tab` otvara prijavu.
14. Posle prijave ili registracije korisnik se vraća na stranicu sa koje je došao (`?nazad=/strip/...`), i kad je usput promenio karticu. `nazad` mora da ostane na našem sajtu i ne sme da vodi na `/prijava` ni `/api`; inače ide na početnu. Ne prolaze ni `//primer.rs`, `/\primer.rs` ni `nazad` naveden dva puta.
15. Prijavljen korisnik koji otvori `/prijava` ide odmah na `nazad` ili na početnu, po istom pravilu.
16. Zaglavlje posetiocu prikazuje „Prijavi se“, a prijavljenom njegovo ime na polici i dugme „Odjavi se“. Predugačko ime se skraćuje sa tri tačke. Tačno stanje je već u HTML-u koji sajt pošalje, pa nema treptaja.
17. Istekla sesija (401) znači posetilac, pa se vidi „Prijavi se“. Ako podaci o korisniku ne stignu za 2 sekunde ili stigne neka druga greška, stranica se prikazuje normalno, a zaglavlje nema ni „Prijavi se“ ni ime. Tada se ne vidi ni poziv iz pravila 18, a `/prijava` prikazuje formu. Bez kolačića sajt ne pita server ko je prijavljen.
18. Na stranici stripa posetilac vidi „Prijavi se da vodiš svoju policu i ocenjuješ stripove“, sa linkovima za prijavu i registraciju. Prijavljen korisnik taj poziv ne vidi.
19. Dugme za slanje je isključeno dok sva polja nisu ispravna, dok se forma šalje i dok stranica nije spremna; tada ne radi ni Enter. Zato dupli klik ne šalje dva zahteva, a lozinka nikad ne ide u adresu stranice. Čim postane spremna, forma proverava i ono što je već u poljima, npr. kad ih popuni browser.
20. Kad server ne radi, odgovori nešto neočekivano ili ćuti duže od 10 sekundi, forma kaže „Nešto je puklo, probaj ponovo“, a upisano ostaje.
21. Greške prikazuje sajt, ne browser. Dugme sa okom prikazuje i sakriva lozinku. Naslovi su „Prijava | Stripoteka“ i „Registracija | Stripoteka“. Stranica radi na telefonu širine 390 px i može da se popuni samo tastaturom.

**Zaštita**

22. O prijavljenom korisniku server vraća samo ime na polici i adresu profila, a `GET /me` i da li je urednik (`isEditor`). Ključ sesije ide samo u kolačić, sa oznakama `HttpOnly`, `Secure` i `SameSite=Lax`, i kod nas lokalno. Lozinke, njihovog šifrovanog oblika i ključa sesije nema ni u odgovoru ni u logu, ni posle greške.
23. Server zna adresu našeg sajta iz podešavanja. Upis koji browser pošalje sa drugog sajta dobija 403 pre nego što se išta promeni, na svim adresama: i pri registraciji, prijavi i odjavi.
24. Svaka adresa servera bez prijave vraća 401, osim onih označenih kao javne: katalog, slike korica sa dozvolom, registracija, prijava i odjava.

**Svesna odluka:** registracija otkriva da email već ima nalog. Da to sakrijemo, morali bismo da šaljemo mejlove.

## Server

| Adresa | Prima | Vraća |
| --- | --- | --- |
| `POST /auth/sign-up` | `shelfName`, `email`, `password` | 201, korisnika i kolačić |
| `POST /auth/sign-in` | `email`, `password` | 200, korisnika i kolačić. Nova prijava u istom browseru zamenjuje staru |
| `POST /auth/sign-out` | kolačić | 204 i briše kolačić, i kad sesije više nema |
| `GET /me` | kolačić | 200 i korisnika sa `isEditor`, ili 401 |

Korisnik je `{ "shelfName": "Čika Đorđe", "slug": "cika-djordje" }`. Greška je `{ "errors": [{ "field": "email", "code": "EMAIL_TAKEN" }] }`; kad se ne odnosi na jedno polje, nema `field`. Polje koje nedostaje ili nije tekst dobija isti kod kao pogrešno popunjeno: pri registraciji `SHELF_NAME_LENGTH`, `EMAIL_INVALID` i `PASSWORD_LENGTH`, a pri prijavi `EMAIL_REQUIRED` i `PASSWORD_REQUIRED`. Kod nemaju 401 sa `GET /me`, 403 iz pravila 23 ni 400 za zahtev koji nije JSON: sajtu je tu dovoljan status.

| Status | Kod | Tekst na sajtu |
| --- | --- | --- |
| 400 | `SHELF_NAME_LENGTH` | Ime ima od 3 do 30 znakova. |
| 400 | `SHELF_NAME_CHARACTERS` | Koristi latinicu, cifre, razmak i crticu. Na početku i kraju mora biti slovo ili cifra. |
| 409 | `SHELF_NAME_TAKEN` | To ime je zauzeto. Probaj drugo. |
| 400 | `EMAIL_INVALID` | Upiši ispravan email. |
| 409 | `EMAIL_TAKEN` | Već postoji nalog sa ovim emailom. (sa linkom na prijavu) |
| 400 | `PASSWORD_LENGTH` | Lozinka ima od 8 do 128 znakova. |
| 400 | `EMAIL_REQUIRED`, `PASSWORD_REQUIRED` | Upiši email. / Upiši lozinku. (samo prijava) |
| 401 | `WRONG_CREDENTIALS` | Email ili lozinka nisu tačni. |
| 429 | `TOO_MANY_ATTEMPTS` | Previše pokušaja. Probaj ponovo za 15 minuta. (registracija: za sat vremena) |

**Izmena baze:** `User` dobija jedinstveno polje `slug` (adresa profila). `Session` dobija vreme poslednje posete, a njen ključ postaje šifrovan oblik kolačića.

**Browser i server:** browser zove `/api/...` na adresi sajta, a `web/src/proxy.ts` prosleđuje zahtev serveru. Adresa servera se čita pri pokretanju sajta, ne pri build-u. Sajt uz zahtev šalje adresu posetioca, a server joj veruje samo kad zahtev stigne sa mrežne adrese sajta. Ta adresa je podešavanje servera; lokalno je to isti računar.

**Pravila za forme:** oblik podataka (kodovi sa statusom 400) opisan je jednom, zod šemama u novom folderu `packages/schemas`. Koriste ih i server i sajt. Tu ide samo ono što sajt šalje; tipove odgovora sajt i dalje dobija iz `openapi.json`.

## Dizajn

- Podnaslov registracije je „Treba ti ime na polici, email i lozinka.“ U dizajnu piše da trebaju samo email i lozinka.
- Panel „Zašto nalog?“ ostaje kako je nacrtan, iako police i ocene još ne postoje: sajt do bete nije javan.
- Ime i „Odjavi se“ u zaglavlju nisu nacrtani. Ime je običan tekst, a dugme koristi postojeći stil.

## Novi paketi

| Paket | Gde | Zašto |
| --- | --- | --- |
| `@nestjs/authentication` | `api/` | Nestov paket za prijavu: sesije u našoj bazi, šifrovanje lozinki i zaštita iz pravila 9 i 22. Kasnije i Google i nova lozinka. Pravilo 23 pokriva zaštita koja već postoji u Nest-u |
| `@nestjs/throttler` | `api/` | Nestov paket za ograničenje broja pokušaja (pravilo 10) |
| `zod` | `packages/schemas` | Pravila za forme, ista za server i sajt. Nest ih podržava bez dodatnih paketa |
| `@tanstack/react-query` | `web/` | Već dogovoren u ADR 0016 |

`@nestjs/authentication` menja dve ranije odluke: zamenjuje Passport (ADR 0003), a lozinke šifruje sa scrypt umesto sa argon2. Oba načina su preporučena, a scrypt već postoji u Node-u. Uz pull request za server ide nov ADR i izmena tehničkog dokumenta. `packages/schemas` i zod dobijaju svoj ADR.

## Koraci

Prvi pull request, zajedničke šeme:

1. npm workspaces, folder `packages/schemas` sa šemama za registraciju i prijavu, testovi za oblik podataka iz pravila 2, 5, 6 i 9, i prilagođene provere na GitHub-u.

Drugi pull request, server:

2. Izmena šeme, migracija i pravljenje adrese profila od imena.
3. Registracija, prijava, odjava i `GET /me`; katalog označen kao javan. U `main.ts` se uključuju provera zod šema, koja vraća greške u našem obliku, i zaštita iz pravila 23.
4. Ograničenje pokušaja, OpenAPI opis i testovi za pravila 1 do 12 i 22 do 24, u delu koji radi server. Test za pravilo 24 prolazi kroz sve adrese iz `openapi.json`, a za pravilo 10 proverava i da se izmišljena adresa posetioca odbacuje kad zahtev ne stiže od sajta.
5. Skill `add-endpoint`: koraci za dodavanje adrese na serveru, napisani prema ovom kodu.

Treći pull request, sajt:

6. Prosleđivanje `/api/...`, React Query i servis za nalog. `ApiBase` dobija vreme čekanja po pozivu (pravila 17 i 20); uobičajenih 5 sekundi ostaje.
7. Stranica `/prijava`, zaglavlje i poziv na stranici stripa.
8. Playwright testovi za pravila 1, 7, 9, 10 i 12 do 21.
9. Skill `add-page`: koraci za dodavanje stranice, napisani prema ovom kodu.
