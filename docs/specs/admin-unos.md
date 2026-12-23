# Admin: unos kataloga

- **Status:** odobreno
- **Grane:** `feature/admin-api`, pa `feature/admin-web`
- **Ekrani:** `Admin*` i `TelAdmin*` u `dizajn/prototip/`; sve poruke su na ekranu `AdminPoruke`

## Šta i za koga

Urednik unosi i menja stripove, serijale, izdavače i autore kroz forme na sajtu. Do sada ih je upisivala samo komanda sa probnim podacima.

## Šta ne radimo sada

Admin deo iz plana delimo na tri funkcije, svaka sa svojom specifikacijom.

| Šta | Kada dolazi |
| --- | --- |
| Otpremanje korica i dozvola za sliku | sledeća funkcija, „Admin: korice“ |
| Masovni uvoz iz CSV i JSON fajla | posle korica, „Admin: masovni uvoz“ |
| Brisanje neprikladnih utisaka | sa Ocenama i utiscima |
| Dodela uloge urednika kroz sajt, istorija izmena | kasnija verzija |
| Spajanje dva ista autora ili dela | kad zatreba |

Dugme „Masovni uvoz“ i deo „Naslovna strana“ iz dizajna se do tada ne prikazuju.

## Pravila

**Ko je urednik**

1. Urednik se registruje kao i svi, a ulogu mu dodeljuje komanda u `api/`: `npm run editor -- add <email>`. `npm run editor -- remove <email>` je oduzima. Email se svodi na isti oblik kao pri prijavi. Komanda ispisuje ime na polici naloga koji je promenila, da se vidi da je pravi. Ako naloga nema, to kaže i ništa ne menja. Ponovljena komanda nije greška.
2. Uloga se čita iz baze pri svakom zahtevu, pa promena važi odmah, bez nove prijave.
3. Sve adrese servera pod `/admin` traže urednika: bez prijave vraćaju 401, a običnom korisniku 403, i kad su polja neispravna ili zapis ne postoji. Pre toga se proverava samo da zahtev nije sa tuđeg sajta (403) i da je ispravan JSON (400).
4. Na sajtu posetilac sa `/admin...` ide na prijavu i posle nje se vraća, a običan korisnik ide na početnu. Kad se ne zna ko gleda, jer server ne odgovara, piše „Nešto je puklo“. Uredniku nepostojeći ili neispravan id prikazuje „Nema te stranice“. Adresa koja ne postoji ni za koga, npr. `/admin/nema`, svima prikazuje „Nema te stranice“.
5. Samo urednik u zaglavlju vidi link „Urednički panel“, a na stranici stripa, serijala i izdavača link „Izmeni“, pored naslova.

**Sva polja**

6. Razmaci na krajevima teksta se brišu, a više razmaka zaredom postaje jedan. U opisima ostaju novi redovi, i vide se na stranici stripa, serijala i izdavača. Dužina se meri posle toga. Prazno neobavezno polje, ili polje koga nema u zahtevu, znači da podatka nema; kod izmene se stari podatak briše.
7. Slova su samo latinična, i strana (é, ö, ø); ćirilica i druga pisma su greška. Cifre, interpunkcija i znakovi su dozvoljeni.
8. Forme prate pravila 7, 19, 20 i 21 iz [specifikacije Nalog](nalog.md): provera dok se kuca, dugme isključeno dok unos nije ispravan ili se šalje, upisano ostaje posle greške, rad samo tastaturom i na 390 px.
9. Ako prijava istekne dok urednik kuca (401), forma kaže „Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.“, a pri brisanju „…pa probaj ponovo.“ Ako je izgubio ulogu (403), kaže „Više nemaš pravo da menjaš katalog.“ Ako je zapis u međuvremenu obrisan (404), kaže „Ovo je u međuvremenu obrisano.“ Upisano u sva tri slučaja ostaje.

**Strip (izdanje)**

10. Obavezni su samo naslov i serijal. Ostala polja i granice su u tabeli „Polja“.
11. Serijal se bira iz spiska, uz ime izdavača. Izdavač se kod postojećeg serijala samo prikazuje, jer pripada serijalu. „+ Novi serijal…“ otvara polje za naziv i izbor izdavača, a „+ Novi izdavač…“ polje za njegov naziv. Naziv koji već postoji je tu greška `NAME_TAKEN`, ispod tog polja.
12. Autor se upisuje, uz predloge postojećih. Ako ime već postoji, bez obzira na velika i mala slova, koristi se taj autor; inače se pravi nov. Uloge su scenario, crtež i boja. Ista osoba sme da ima više uloga, ali ne istu dva puta. Red bez imena se preskače. Uloga u novom redu je prazna dok je urednik ne izabere, a „Izaberi ulogu.“ se pokazuje čim red dobije ime.
13. Delo je novo ili postojeće. Novo ima originalni naslov, godinu i opis priče. Prazan naslov znači da se pri čuvanju prepisuje naslov izdanja; posle toga su nezavisni. Postojeće se traži po naslovu dela, izdanja ili serijala i bira sa spiska. Dok stiže nova pretraga, stoje prethodni rezultati.
14. Sve iz forme se upisuje odjednom. Ako jedan deo ne uspe, ne nastaju ni novi serijal, izdavač, autor ni delo.
15. Isti strip ne može dva puta: u istom serijalu ne postoje dva izdanja sa istim brojem, ni dva bez broja sa istim naslovom, bez obzira na velika i mala slova. Drugo izdanje istog broja i dvobroj („12–13“) se za sada unose bez broja, sa razlikom u naslovu. Link „Otvori taj strip“ uz grešku `EDITION_EXISTS` otvara ga u istoj kartici.
16. „Sačuvaj strip“ vodi na stranicu tog stripa. „Sačuvaj i unesi sledeći broj“ ostaje na formi: serijal, autori, godina i broj strana ostaju, broj raste za jedan, a naslov i sva polja dela se prazne i bira se „Novo delo“. Serijal i izdavač koji su upravo napravljeni postaju izabrani postojeći. Bez broja i na broju 9999 to dugme je isključeno. Posle čuvanja piše „Sačuvano. Sledeći je broj 8.“

**Izmena**

17. Forma za izmenu je ista, popunjena trenutnim podacima, bez dugmeta za sledeći broj. Za delo nudi tri izbora: trenutno delo, čiji podaci mogu da se isprave (tu je naslov obavezan), postojeće i novo. Čuvanje stripa vodi na njegovu stranicu, a serijala, izdavača i autora na njihov spisak, i pri unosu i pri izmeni. „Odustani“ vodi na spisak i ništa ne čuva. Kad čuvanje ili brisanje vodi na spisak, posebne poruke nema.
18. Izmena naslova dela, godine ili opisa priče važi za sva izdanja te priče. Kad ih ima više, forma kaže „Broj izdanja ove priče: 2. Izmena naslova dela, godine ili opisa važi za sva.“
19. Kad izdanje pređe na drugo delo, staro delo bez izdanja se briše. Ako staro delo ima ocene, a ovo mu je poslednje izdanje, prelazak se odbija (`WORK_RATED`), da se ocene ne izgube.
20. Ako dva urednika menjaju isto, važi ono što je poslednje sačuvano, i kad je forma otvorena pre tuđe izmene. Upozorenje dolazi kad bude više urednika. Izuzetak: kad je strip u međuvremenu prešao na drugo delo, forma koja ispravlja staro delo se odbija (`WORK_CHANGED`), da ne prepiše tuđu priču.

**Serijal, izdavač, autor**

21. Svaki ima spisak i forme za unos i izmenu. Isti naziv, bez obzira na velika i mala slova, ne može dva puta: izdavač i autor u celom katalogu, a serijal kod istog izdavača. Serijal sme da pređe kod drugog izdavača, po istom pravilu.
22. Adresa sajta izdavača mora da bude ispravna i da počinje sa `http://` ili `https://`. Ne prolaze `http://` ni `javascript:alert(1)`.

**Adrese stranica (slug)**

23. Adresa nastaje pri unosu, po pravilu za adresu profila (č → c, đ → dj). Kod stranih slova ostaje osnovno slovo (é → e, ø → o, ł → l), ß postaje ss, a æ i œ postaju ae i oe. Svi ostali znakovi zaredom postaju jedna crtica, a na krajevima se brišu. Izdavač i serijal dobijaju adresu od naziva, izdanje od naziva serijala i broja (`kapetan-bura-12`), a bez broja od naziva serijala i naslova. Samostalni album koji se zove kao serijal ima samo to ime (`crni-potok`).
24. Zauzeta adresa dobija nastavak `-2`, `-3`… Naziv od koga ne ostane nijedno slovo ni cifra je greška.
25. Adresa se posle ne menja, ni kad se promeni naziv, broj ili serijal, da stari linkovi i Google rade. Pogrešna adresa se ispravlja brisanjem i ponovnim unosom.

**Brisanje**

26. Pogrešan unos može da se obriše samo ako ništa ne visi o njemu: izdavač bez serijala, serijal bez izdanja, autor bez izdanja i izdanje koje nije ni na jednoj polici. Inače forma kaže zašto ne može. Brisanje traži potvrdu na stranici, „Obrisati serijal „Stanica Sever“? Ovo ne može da se vrati.“, sa dugmadima „Da, obriši“ i „Ne briši“, i vodi na spisak. Dugme za brisanje se ne zaključava dok se forma čuva; ako zapis više ne može da se obriše, server to odbije.
27. Sa poslednjim izdanjem briše se i njegovo delo. Ako delo ima ocene, to izdanje ne može da se obriše.

**Spiskovi**

28. `/admin` otvara stripove, poslednje unete prve, po 50 na strani, sa poljem koje traži po naslovu i serijalu i ukupnim brojem. Neispravan broj strane otvara prvu. Ostali spiskovi su po azbučnom redu iz pravila 9 [kataloga](prikaz-kataloga.md). Prazan spisak kaže „Još nema nijednog stripa.“ (serijala, izdavača, autora), a pretraga bez rezultata „Nema stripa za „…“.“, uz napomenu da se kvačice razlikuju.
29. Pretraga u admin delu ne razlikuje ni velika i mala slova ni kvačice. Važi pravilo 23 iz [pretrage](pretraga.md).
30. Admin stranice Google ne prikazuje (`noindex`).

**Dva zahteva u isto vreme**

31. Isti strip ili isti naziv: jedan uspeva, drugi dobija `EDITION_EXISTS` ili `NAME_TAKEN`. Dva stripa sa istim novim autorom: oba uspevaju i dele jednog autora. Dva naziva sa istom adresom: oba uspevaju, drugi sa `-2`. Brisanje nečega što neko upravo počinje da koristi: ili uspe jedno ili drugo, bez greške 500. Delo nikad ne ostaje bez izdanja.

## Polja

| Polje | Pravilo | Kod greške | Tekst na sajtu |
| --- | --- | --- | --- |
| Naslov izdanja (obavezan), naslov dela | 1–200 znakova | `TITLE_LENGTH` | Naslov ima od 1 do 200 znakova. |
| Naziv serijala, izdavača i autora (obavezan) | 1–100 | `NAME_LENGTH` | Naziv ima od 1 do 100 znakova. / Za autora: Ime ima od 1 do 100 znakova. |
| Serijal stripa, izdavač serijala | obavezan izbor | `SERIES_REQUIRED`, `PUBLISHER_REQUIRED` | Izaberi serijal. / Izaberi izdavača. |
| Postojeće delo | izabrano | `WORK_REQUIRED` | Izaberi delo. |
| Drugi nazivi serijala, svaki u svom redu | najviše 10, svaki do 100 | `ALT_NAMES` | Najviše 10 naziva, svaki do 100 znakova. |
| Broj | ceo, 0–9999 | `NUMBER_RANGE` | Broj je ceo, od 0 do 9999. |
| Godina izdanja i dela | cela, 1900–2100 | `YEAR_RANGE` | Godina je od 1900 do 2100. |
| Broj strana | ceo, 1–5000 | `PAGE_COUNT_RANGE` | Broj strana je od 1 do 5000. |
| Opis | do 2000 znakova | `DESCRIPTION_LENGTH` | Opis ima najviše 2000 znakova. |
| Sajt izdavača | pravilo 22, do 300 | `WEBSITE_INVALID` | Upiši celu adresu, npr. https://primer.rs |
| Autori | najviše 20 redova sa imenom, uloga iz pravila 12 | `AUTHORS_COUNT`, `AUTHOR_REPEATED`, `ROLE_INVALID` | Najviše 20 autora. / Ovaj autor već ima tu ulogu. / Izaberi ulogu. |
| Svaki tekst | pravilo 7 | `LATIN_ONLY` | Koristi latinicu. |
| Svaki naziv (osim drugih naziva i autora) i naslov izdanja | pravilo 24 | `NO_LETTERS` | Upiši bar jedno slovo ili cifru. |

Serijal ima i oznaku „završen“. Ako nije da ili ne, greška je `FINISHED_INVALID`; sajt to nikad ne šalje, pa nema tekst. Greška u redu autora kaže i koji je red.

## Server

| Adresa | Radi |
| --- | --- |
| `GET /admin/editions?q=&page=` | spisak stripova |
| `GET /admin/works?q=`, `GET /admin/authors?q=` | predlozi za formu, najviše 20; bez `q` autori daju ceo spisak |
| `GET /admin/series`, `GET /admin/publishers` | ceo spisak |
| `GET /admin/<vrsta>/:id` | podaci za formu za izmenu |
| `POST /admin/<vrsta>` | unos, 201 |
| `PUT /admin/<vrsta>/:id` | izmena, 200. Šalje se cela forma |
| `DELETE /admin/<vrsta>/:id` | brisanje, 204 |

`<vrsta>` je `editions`, `series`, `publishers` ili `authors`. Delo nema svoju formu, menja se kroz izdanje. Nepostojeći id vraća 404. `GET /me` dobija i `isEditor`; registracija i prijava ga ne vraćaju. Javni odgovori za strip, serijal i izdavača dobijaju `id`, zbog linka „Izmeni“.

Forma za strip šalje izbore sa oznakom `kind`:

```json
{
  "title": "Oluja", "number": 12, "year": 2020, "pageCount": 96,
  "series": { "kind": "existing", "id": 3 },
  "authors": [{ "name": "Vesna Murat", "role": "WRITER" }],
  "work": { "kind": "new", "title": null, "year": null, "description": null }
}
```

- Nov serijal je `{ "kind": "new", "name": …, "publisher": … }`, a `publisher` je `{ "kind": "existing", "id": … }` ili `{ "kind": "new", "name": … }`.
- Delo je `new`, `existing` (sa `id`), a kod izmene i `current`, sa istim poljima kao `new` i sa `id` dela koje je forma prikazala.
- `field` u grešci je cela putanja: `series.publisher.name`, `work.id`, `authors.2.name` (red se broji od 0, zajedno sa praznim redovima).
- Spisak stripova vraća `items`, `total`, `page` i `lastPage`. Strana posle poslednje otvara prvu. Predlozi za delo bez `q` su poslednja uneta dela.

| Status | Kod | Tekst na sajtu |
| --- | --- | --- |
| 409 | `EDITION_EXISTS` | Taj strip već postoji u ovom serijalu. (uz grešku ide i `slug`, za link „Otvori taj strip“) |
| 409 | `NAME_TAKEN` | To već postoji u katalogu. |
| 409 | `HAS_SERIES`, `HAS_EDITIONS` | Ne može da se obriše dok ima serijale. / …dok ima stripove. |
| 409 | `WORK_CHANGED` | Strip je u međuvremenu prebačen na drugo delo. Otvori formu ponovo. |
| 409 | `ON_SHELF`, `WORK_RATED` | Ne može da se obriše, jer je na nečijoj polici. / Priča ima ocene, a ovo joj je jedino izdanje. |
| 400 | `NOT_FOUND`, uz polje | To je u međuvremenu obrisano. Izaberi drugo. |

**Izmena baze:** zabrane iz pravila 15 (isti broj, i isti naslov bez broja) i pravila 21. Nove kolone ne trebaju: redosled iz pravila 28 je po `id`.

## Sajt

| Stranica | Adresa |
| --- | --- |
| Spiskovi | `/admin` (stripovi), `/admin/serijali`, `/admin/izdavaci`, `/admin/autori` |
| Nov unos | `/admin/stripovi/novi`, `/admin/serijali/novi`… |
| Izmena | `/admin/stripovi/<id>`, `/admin/serijali/<id>`… |

## Izmene drugih dokumenata

Uz prvi pull request sa kodom: pravilo 22 u `nalog.md` (`isEditor`), a u tehničkom dokumentu ime komande, brisanje (pravila 26 i 27) i to da posetilac sa `/admin` ide na prijavu, a ne na početnu.

## Novi paketi

Nijedan.

## Koraci

Server, jedan ili dva pull requesta, da nijedan ne bude prevelik:

1. Uloga: komanda, čuvar za `/admin` i `isEditor`. Test za pravilo 3 prolazi kroz sve adrese `/admin` iz `openapi.json`.
2. Izmena baze i pravljenje adrese.
3. Izdavači, serijali i autori, pa izdanja sa delom.

Sajt, posle toga:

4. Dizajner crta ekrane koji fale: spisak i forma za serijal, izdavača i autora.
5. Zaštita stranica, spiskovi i tri kratke forme.
6. Forma za strip.
