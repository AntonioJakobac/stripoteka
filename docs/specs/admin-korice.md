# Admin: korice

- **Status:** odobreno
- **Grane:** `feature/covers-api`, pa `feature/covers-web`
- **Ekrani:** deo „Naslovna strana“ na ekranu `AdminKasnije`, i `Strip`, `StripGost`, `TelStrip` u `dizajn/prototip/`

## Šta i za koga

Urednik stripu dodaje sliku korice. Svi posetioci je vide na stranici stripa, ako za nju imamo dozvolu.

## Šta ne radimo sada

| Šta | Kada dolazi |
| --- | --- |
| Korica u formi za nov strip | ne planiramo; dodaje se posle prvog čuvanja, u formi za izmenu |
| Uvećan prikaz korice | kad se nacrta; server već pravi veliku sliku |
| Slika serijala na stranici izdavača | kasnije; serijal nema svoju sliku, pa ostaje prazna korica |
| Korice na policama, početnoj i u pretrazi | sa tim funkcijama |
| Skladište S3 umesto diska | pred betu |
| Isecanje i okretanje slike na sajtu | kad zatreba |

## Pravila

**Otpremanje**

1. Koricu dodaje, menja i uklanja samo urednik. Za ostale važi pravilo 3 iz [unosa kataloga](admin-unos.md): 401 bez prijave i 403 bez uloge, i to pre nego što server pročita sliku.
2. Korica se dodaje na stranici za izmenu stripa, u posebnom delu „Naslovna strana“ sa svojim dugmetom „Sačuvaj koricu“. Čuva se odvojeno od ostatka forme: ne čuva druga polja i ne briše ono što je u njima upisano. Dok se korica šalje, „Sačuvaj strip“ i „Obriši strip“ su isključeni, a dok se strip čuva ili briše, isključen je deo „Naslovna strana“. Ako su izabrana slika, izvor ili dozvola promenjeni, a nisu sačuvani, „Sačuvaj strip“ ništa ne šalje, nego piše „Korica nije sačuvana. Sačuvaj je ili poništi izmene.“ Dugme „Poništi izmene“ vraća sve što je sačuvano.
3. Slika je JPG, PNG ili WebP, do 10 MB (10 × 1024 × 1024 bajtova), visoka najmanje 1000 px, sa dužom stranom do 8000 px. Može da bude i položena, ali nijedna strana nije više od tri puta duža od druge. Mere važe posle okretanja iz pravila 9 i proveravaju se pre obrade cele slike. Vrsta se prepoznaje po sadržaju, ne po imenu fajla. Oštećena slika je greška kao i pogrešna vrsta.
4. Uz sliku ide izvor, od 1 do 200 znakova: izdavač ili ko je dao sliku. Za njega važe pravila 6 i 7 iz unosa kataloga.
5. „Izdavač je dao dozvolu da koristimo sliku“ na početku nije označeno. Korica može da se sačuva i bez dozvole. Server kao dozvolu prihvata samo `true`; `false` ili izostavljeno polje znači da je nema, a sve drugo je greška.
6. Izvor i dozvola mogu da se promene bez nove slike. Nova slika zamenjuje staru; izvor tada ostaje upisan, a dozvola se u formi skida, jer važi za tačno određenu sliku. Ako je neko u međuvremenu zamenio ili uklonio sliku, izmena bez nove slike se odbija (`COVER_CHANGED`), da dozvola ne pređe na sliku koju urednik nije video.
7. „Ukloni koricu“ traži potvrdu na stranici, „Ukloniti koricu? Ovo ne može da se vrati.“, i briše sliku, izvor i dozvolu.

**Obrada**

8. Od slike nastaju tri WebP slike, široke 160, 480 i 1200 px, u istom odnosu strana. Manja slika se ne uvećava: ako je original uži, ostaje njegova širina.
9. Slika sa telefona se okreće kako treba, a skriveni podaci (npr. mesto snimanja) se brišu. Providni delovi postaju beli. Od animirane slike ostaje prvi kadar.
10. Original se ne čuva. Ako obrada ili upis u bazu ne uspe, ostaje stara korica, a novi fajlovi se brišu. Ako se server ugasi usred posla, sme da ostane fajl viška, ali nijedna adresa ga ne prikazuje. Slike se obrađuju jedna po jedna, da velike ne zauzmu svu memoriju.
11. Fajlovi stare korice se brišu kad je zameni nova, kad se ukloni i kad se obriše strip, i to tek kad je izmena u bazi potvrđena. Odbijeno brisanje stripa ne dira koricu. Ako njihovo brisanje ne uspe, zahtev ipak uspeva, a greška se upisuje u zapisnik servera.
12. Dva otpremanja za isti strip u isto vreme: ostaje jedna cela korica, sa svojim izvorom i dozvolom.

**Prikaz**

13. Korica sa dozvolom vidi se na stranici stripa i u spisku „Ista priča, druga izdanja“. Na stranici stripa je cela, u svom odnosu strana, a u spisku ispunjava okvir 5:7, pa višak može da bude odsečen.
14. Bez slike ili bez dozvole ostaje prazna korica sa naslovom. Isto se vidi i ako slika ne može da se učita, i tada ispod nje ne piše izvor.
15. Ispod korice na stranici stripa piše „Izvor: Plavi vagon“.
16. Sliku bez dozvole vidi samo urednik, na stranici za izmenu, uz tekst „Posetioci ne vide ovu koricu, jer nema dozvole.“ Za sve ostale server na njenu adresu odmah vraća 404, i kad je znaju od ranije. Zato browser pre svakog prikaza pita server (`Cache-Control: no-cache`), a sajt ne koristi `next/image`, koji pamti kopije. Sliku koju je neko već preuzeo ne možemo da povučemo. Javni odgovori servera ne sadrže ni njenu putanju ni izvor.
17. Kad se dozvola oduzme ili korica zameni, važi odmah za svakog ko ponovo otvori stranicu.
18. Slika na stranici stripa ima opis „Korica stripa <naslov>“. U spisku je bez opisa, jer naslov stoji pored nje.

**Forma**

19. Izabrana slika se odmah vidi, pre čuvanja. Vrsta i veličina fajla proveravaju se odmah, a mere kad se slika učita. Prevlačenje slike radi isto što i dugme „Izaberi sliku“. Kad se prevuče više fajlova, uzima se prvi. Fajl pušten pored okvira ne otvara se umesto stranice.
20. Važe pravila 8 i 9 iz unosa kataloga, osim što se na odgovor čeka do 60 sekundi, jer je slika velika. Dok se šalje, piše „Šaljem sliku…“.
21. Posle čuvanja urednik ostaje na stranici, a piše „Korica je sačuvana.“, odnosno „Korica je uklonjena.“ Poruka nestaje na sledeću izmenu ili slanje. Kad ode sa stranice i vrati se dugmetom „Nazad“, vidi poslednje sačuvano.

## Polja

| Polje | Greška | Tekst na sajtu |
| --- | --- | --- |
| Slika | `IMAGE_REQUIRED` | Izaberi sliku. |
| | `IMAGE_INVALID` | Slika mora da bude ispravan JPG, PNG ili WebP. |
| | `IMAGE_TOO_BIG` | Slika sme da ima najviše 10 MB. |
| | `IMAGE_SIZE` | Slika mora da bude visoka bar 1000 px, sa stranama do 8000 px, a jedna strana najviše tri puta duža od druge. |
| Izvor | `SOURCE_LENGTH` | Izvor ima od 1 do 200 znakova. |
| | `LATIN_ONLY` | kao u unosu kataloga |
| Dozvola | `ALLOWED_INVALID` | Nešto je puklo, probaj ponovo. (forma je nikad ne izazove) |
| Cela forma | 409 `COVER_CHANGED` | Korica je u međuvremenu promenjena. Otvori formu ponovo. |

## Server

| Adresa | Radi |
| --- | --- |
| `PUT /admin/editions/:id/cover` | dodaje ili menja koricu, 200. Šalje se `multipart/form-data` sa `image`, `source` i `allowed`; kad nema nove slike, umesto `image` ide `name` slike koju je forma prikazala |
| `DELETE /admin/editions/:id/cover` | uklanja koricu, 204, i kad je strip već nema |
| `GET /admin/editions/:id/cover` | srednja slika za urednika, i bez dozvole; ne pamti se u browseru; 404 kad korice nema |
| `GET /covers/:name` | slika sa dozvolom, javno; inače 404 |

- `GET /admin/editions/:id` dobija `cover`: `null` ili `{ name, source, allowed }`. Nepostojeći strip je 404 na sve tri admin adrese.
- Javni odgovori umesto `coverPath` dobijaju `cover`: `null` ili `{ small, medium, large, source, width, height }`. Dobijaju ga strip i svaka stavka u `otherEditions`. Iz odgovora za serijal `coverPath` se izbacuje, jer ga sajt ne koristi.
- Svako otpremanje pravi novo nasumično ime, pa zamenjena korica ima novu adresu.
- Fajlovi su u folderu iz `COVERS_DIR` (podrazumevano `api/covers/`), koji ne ide u git.
- Neispravna polja vraćaju 400 sa istim oblikom greške kao ostale forme.

**Izmena baze:** `coverPath` postaje `coverName`, ime slike bez veličine, a dodaju se `coverWidth` i `coverHeight`, da sajt unapred ostavi mesto za sliku.

## Izmene drugih dokumenata

Uz prvi pull request sa kodom: u tehničkom dokumentu deo „Slike korica“ (mere, original se ne čuva, u bazi je ime, a ne putanja), u [prikazu kataloga](prikaz-kataloga.md) pravilo 15, a u [nalogu](nalog.md) pravilo 24 (`/covers/:name` je javna adresa). U dizajnu: polje „Izvor“, kvačica koja na početku nije označena i dugme „Sačuvaj koricu“, a na stranici stripa red „Izvor“.

## Novi paketi

| Paket | Zašto |
| --- | --- |
| `sharp` u `api/` | smanjuje slike i pravi WebP; Next.js ga već koristi, pa je proveren izbor (nov ADR) |

## Koraci

1. Server: obrada slike i čuvanje na disku, sa testovima na slikama koje test sam napravi.
2. Server: izmena baze, adrese i brisanje fajlova sa stripom.
3. Dizajn: polja iz prethodnog dela.
4. Sajt: prikaz korice na stranici stripa.
5. Sajt: deo „Naslovna strana“. Next.js propušta najviše 10 MB po zahtevu i čeka odgovor 30 sekundi, pa se podižu na 11 MB i nešto preko 60 sekundi. Zahtev preko 11 MB stiže presečen, pa veće fajlove zaustavlja već provera u formi.
