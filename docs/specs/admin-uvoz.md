# Admin: masovni uvoz

- **Status:** odobreno
- **Grane:** `feature/import-api`, pa `feature/import-web`
- **Ekrani:** `AdminKasnije`, `AdminUvozPregled`, `AdminUvozGreske`, `AdminUvozPoruke`, `TelAdminUvozPregled` i `TelAdminUvozGreske` u `dizajn/prototip/`

## Šta i za koga

Urednik iz jednog CSV ili JSON fajla unosi ili menja mnogo stripova odjednom. Pre upisa vidi šta će se desiti. Bez ovoga ne stižemo do 500 izdanja pre otvaranja.

## Šta ne radimo sada

| Šta | Kada dolazi |
| --- | --- |
| Korice iz fajla | ne planiramo; dodaju se kroz formu |
| Opisi, sajt izdavača, drugi nazivi i oznaka „završen“ | unose se kroz forme |
| Brisanje stripova i podataka preko fajla | ne planiramo; briše se kroz forme |
| Excel fajl (`.xlsx`) | kad zatreba; Excel ume da sačuva CSV |
| Ispravka grešaka na sajtu, istorija i poništavanje uvoza | kad zatreba |
| Preuzimanje postojećeg kataloga kao fajla | kad zatreba |

## Pravila

**Tok**

1. Uvoz radi samo urednik. Za ostale važe pravila 3 i 4 iz [unosa kataloga](admin-unos.md): server vraća 401 bez prijave i 403 bez uloge, i to pre nego što pročita fajl.
2. Prvi korak je provera: server pročita fajl i vrati pregled, a u bazu ništa ne upisuje. Drugi korak je potvrda, dugme „Uvezi“. Server fajl ne čuva, pa ga sajt šalje ponovo. Pri izboru ga jednom učita u memoriju, tako da se oba puta šalje isti sadržaj, i kad je fajl u međuvremenu menjan ili obrisan.
3. Uz pregled ide i njegov otisak, kratak tekst izračunat iz celog pregleda: i iz starih vrednosti, i iz id-jeva postojećih stripova i dela. Potvrda ga šalje nazad, a server ponovo pravi pregled. Ako otisak nije isti, jer je neko u međuvremenu menjao te podatke, ništa se ne upisuje (`IMPORT_CHANGED`) i sajt traži novu proveru. Isto se dešava kad se isti uvoz potvrdi dva puta.
4. Upisuje se sve ili ništa. Fajl sa makar jednom greškom ne može da se uveze, ni njegovi ispravni redovi.

**Fajl**

5. Fajl je CSV ili JSON, do 2 MB (2 × 1024 × 1024 bajta) i do 1000 stripova. Vrsta se prepoznaje po nastavku imena, `.csv` ili `.json`, bez obzira na velika i mala slova. Tekst mora da bude UTF-8, sa BOM oznakom na početku ili bez nje; u drugom zapisu bi se č i ć pokvarili.
6. CSV u prvom redu koji nije prazan ima nazive kolona. Kolone su razdvojene zarezom ili tačkom i zarezom, kako ih Excel čuva na našem jeziku; važi onaj znak koji razdvaja nazive kolona. Vrednost pod navodnicima sme da sadrži oba znaka i nov red. Red čije su sve ćelije prazne se preskače. Kolona bez naziva se preskače ako je cela prazna, a ćelije koje fale na kraju reda su prazne.
7. JSON je lista objekata sa istim nazivima polja. Svako polje sme da bude tekst ili broj, pa naslov može da bude i `1984`. `null`, prazan tekst i polje koga nema znače isto što i prazna ćelija. Kad objekat ima isto polje dva puta, važi poslednje.
8. Kolone su u tabeli „Kolone“, u bilo kom redosledu, bez obzira na velika i mala slova i razmake oko naziva. Obavezne su `izdavac`, `serijal` i `naslov`. U CSV fajlu je nepoznata, ponovljena ili obavezna kolona koje nema greška celog fajla, da greška u kucanju ne prođe neprimećeno. U JSON fajlu je to nepoznato polje, uz broj stavke, a obavezno polje koga nema je greška te stavke.
9. Red se u porukama broji kao u Excelu: nazivi kolona su obično red 1, a prvi strip red 2. Preskočen prazan red se broji, a ćelija sa više linija je i dalje jedan red. U JSON fajlu prvi strip je stavka 1, i poruke kažu „stavka“ umesto „red“.

**Šta red znači**

10. Jedan red je jedan strip (izdanje). Za polja važe ista pravila, granice i kodovi kao u formi za strip.
11. Izdavač se prepoznaje po nazivu, serijal po nazivu kod tog izdavača, a autor po imenu, bez obzira na velika i mala slova. Kvačice se razlikuju. Ko ne postoji, pravi se nov. Postojeći se ne menja, ni kad su slova u fajlu drugačija. Kad se isti nov naziv ponavlja u fajlu, pravi se jednom, kako piše u prvom redu.
12. Strip se prepoznaje po izdavaču, serijalu i broju. Red bez broja traži samo stripove bez broja, po naslovu, bez obzira na velika i mala slova. Ako strip postoji, red ga menja; inače pravi nov. Isti strip dva puta u fajlu je greška (`EDITION_REPEATED`). Kad bi u istom serijalu nov strip imao isti naslov kao neki drugi, iz kataloga ili fajla, a samo jedan od njih ima broj, to je greška `NUMBER_MISMATCH`. Bez nje bi fajl kome fali kolona `broj` ponovo uneo ceo serijal. Ako su to stvarno dva stripa, jedan se unosi kroz formu.
13. Kod postojećeg stripa prazna ćelija, ili kolona koje nema, ne menja ništa. Podatak se briše samo kroz formu. Upisani autori zamenjuju sve dosadašnje autore stripa.
14. Adresa stripa, korica, police i ocene se uvozom ne menjaju. Ponovljen uvoz istog fajla ne menja ništa, osim onoga što je u međuvremenu ispravljeno kroz formu: to se vraća na ono što piše u fajlu, i vidi se u pregledu. Ako je kroz formu promenjeno ono po čemu se strip prepoznaje (izdavač, serijal, broj, ili naslov kad broja nema), nastaje nov strip, i u pregledu se vidi kao nov.
15. Autori su u jednoj ćeliji: `Vesna Murat:scenario|Damir Lukin:crtež`. Uloge su `scenario`, `crtež` (prolazi i `crtez`) i `boja`; velika slova i razmaci oko znakova nisu važni. Osoba sa dve uloge navodi se dva puta. Prazan deo između dva znaka `|` se preskače. Ime bez uloge, uloga bez imena i nepoznata uloga su greška `AUTHOR_FORMAT`. Važi najviše 20 autora i nijedna uloga dva puta za istu osobu.

**Delo**

16. Kolona `delo` služi da se više izdanja iste priče poveže, a popunjava se samo tada. Prazna znači da nov strip dobija novo delo sa svojim naslovom.
17. Kod novog stripa upisan naslov traži delo sa tim naslovom, bez obzira na velika i mala slova, u katalogu i među novim delima iz istog fajla, bez obzira na redosled redova. Ako postoji jedno, strip se vezuje za njega. Ako ne postoji nijedno, pravi se jedno za sve nove stripove sa tim naslovom. Ako ih ima više, red ima grešku `WORK_AMBIGUOUS` i strip mora da se unese kroz formu.
18. Različite priče mogu da imaju isti naslov, a naslov može i pogrešno da se otkuca. Zato za svaki nov strip sa popunjenom kolonom `delo` pregled kaže šta će se desiti: „Ista priča kao: Kapetan Bura 12, Svetionik koji ne spava“ (prvo uneto izdanje te priče), „Ista priča kao red 5“ ili „Novo delo: Svetionik koji ne spava“.
19. Postojeći strip ostaje kod svog dela, i `delo` za njega ništa ne traži i ne pravi. Ako u koloni piše drugi naslov od naslova njegovog dela, pregled to napominje, a vezu menja samo forma. Naslov dela se ne menja kad se promeni naslov stripa.

**Pregled**

20. Pregled prikazuje broj novih, izmenjenih i nepromenjenih stripova, pa spisak novih izdavača, serijala i autora. Tu se vidi greška u kucanju, npr. „Vesna Murrat“ kao nov autor. Uz nov naziv od koga bi nastala ista adresa kao od postojećeg, npr. „Kapetan Bura!“, piše i „Liči na: Kapetan Bura“. Zatim idu poruke o delu iz pravila 18 i 19, sve; pa izmenjeni stripovi, sa starim i novim za svako polje koje se menja; pa novi stripovi. Poslednja dva spiska prikazuju po 100 stripova, uz dugme „Prikaži još“.
21. Ako ima grešaka, umesto toga se vide samo greške: red, kolona i tekst. Navode se sve greške u fajlu, a na stranici najviše prvih 100, uz ukupan broj. Greška celog fajla zaustavlja dalju proveru i jedna je, osim grešaka u kolonama, koje se prikazuju sve zajedno.
22. Kad fajl ništa ne menja, piše „Sve iz ovog fajla je već u katalogu.“, uz napomene iz pravila 19 ako ih ima, a dugmeta „Uvezi“ nema.

**Stranica**

23. Do `/admin/uvoz` vodi dugme „Masovni uvoz“ na spisku stripova. Fajl se bira dugmetom ili prevlačenjem i odmah šalje na proveru. Vrstu i veličinu sajt proverava pre slanja. Važi pravilo 19 iz [korica](admin-korice.md) za više fajlova i fajl pušten pored okvira. Dok traje, piše „Proveravam fajl…“, odnosno „Uvozim stripove…“, i ništa ne može da se klikne dva puta.
24. Izbor drugog fajla briše stari pregled. Isti fajl sme ponovo da se izabere posle ispravke.
25. Posle uvoza na istoj stranici piše „Uvoz je gotov.“, broj novih i izmenjenih stripova i link na spisak stripova. „Nazad“ i osvežavanje ne ponavljaju uvoz.
26. Na odgovor se čeka do 60 sekundi. Ako na potvrdu ne stigne odgovor, ili stigne greška servera (500), ne zna se da li je upis uspeo, pa piše „Ne znamo da li je uvoz uspeo. Proveri fajl ponovo.“ Nova provera to pokaže, po pravilu 22, a ako uvoz još traje, sačeka da se završi. Kad provera ne uspe, piše „Nešto je puklo, probaj ponovo“. Za 401 i 403 važe tekstovi iz pravila 9 unosa kataloga za radnje koje nisu čuvanje, a pregled ostaje.
27. Stranica ima dva primera za preuzimanje, CSV i JSON, sa istim izmišljenim stripovima. CSV ima BOM oznaku i tačku i zarez, da ga naš Excel otvori kako treba. Oba prolaze proveru bez greške.
28. Stranica radi samo tastaturom i na 390 px.

## Kolone

| Kolona | Pravilo |
| --- | --- |
| `izdavac` (obavezna) | naziv, 1–100 |
| `serijal` (obavezna) | naziv, 1–100 |
| `naslov` (obavezna) | 1–200 |
| `broj` | ceo, 0–9999, samo cifre |
| `godina` | cela, 1900–2100, samo cifre |
| `strana` | broj strana, ceo, 1–5000, samo cifre |
| `autori` | pravilo 15 |
| `delo` | naslov dela, do 200; pravila od 16 do 19 |

```csv
izdavac;serijal;broj;naslov;godina;strana;autori;delo
Plavi vagon;Kapetan Bura;12;Svetionik koji ne spava;2024;96;Vesna Murat:scenario|Damir Lukin:crtež;
Plavi vagon;Kapetan Bura;13;Brod bez senke;2024;96;Vesna Murat:scenario|Damir Lukin:crtež;
```

## Greške

Greške polja imaju kodove i tekstove iz unosa kataloga. Nove su:

| Kod | Tekst na sajtu |
| --- | --- |
| `FILE_REQUIRED` | Izaberi fajl. |
| `FILE_TYPE` | Fajl mora da bude CSV ili JSON. |
| `FILE_TOO_BIG` | Fajl sme da ima najviše 2 MB. |
| `FILE_ENCODING` | Fajl nije u UTF-8 zapisu. U Excelu izaberi „CSV UTF-8“. |
| `FILE_BROKEN` | Fajl ne može da se pročita. (uz red, kad se zna: navodnik usred ćelije ili koji se ne zatvara, višak ćelija; u JSON fajlu i kad nije lista objekata) |
| `FILE_EMPTY` | U fajlu nema nijednog stripa. |
| `TOO_MANY_ROWS` | Fajl sme da ima najviše 1000 stripova. |
| `COLUMN_MISSING`, `COLUMN_UNKNOWN`, `COLUMN_REPEATED` | Fali kolona „naslov“. / Nepoznata kolona „naziv“. / Kolona „broj“ postoji dva puta. |
| `AUTHOR_FORMAT` | Autor se piše kao „Vesna Murat:scenario“, a uloge su scenario, crtež i boja. |
| `EDITION_REPEATED` | Ovaj strip je već u redu 12. |
| `NUMBER_MISMATCH` | U serijalu već postoji „Crni potok“ bez broja. / …sa brojem 12. / …u redu 7. Proveri broj ili unesi strip kroz formu. |
| `WORK_AMBIGUOUS` | Više dela ima taj naslov. Ovaj strip unesi kroz formu. |
| 409 `IMPORT_CHANGED` | Katalog je u međuvremenu promenjen. Proveri fajl ponovo. |

## Server

| Adresa | Radi |
| --- | --- |
| `POST /admin/import/preview` | provera, 200. Šalje se `multipart/form-data` sa `file` |
| `POST /admin/import` | uvoz, 200 i broj novih i izmenjenih. Šalje se `file` i `fingerprint` iz pregleda |

- Pregled vraća `fingerprint`, brojeve `added`, `changed` i `unchanged`, nove `publishers`, `series` i `authors`, i `rows`: red, da li je nov ili izmenjen, podaci stripa, izmene (`field`, `old`, `new`), i poruka o delu iz pravila 18 ili 19. Nepromenjeni redovi su tu samo ako imaju napomenu.
- Greške su 400 u istom obliku kao kod ostalih formi, uz `row` i, za kolonu, `field`. Kad poruka pominje drugi strip, uz nju idu i njegov broj ili red. Obe adrese vraćaju iste greške.
- Uvoz ide kroz isto zaključavanje kataloga kao forme, pa se dva uvoza, ili uvoz i forma, ne mešaju. I provera čeka na njega, zbog pravila 26. Čitanje kataloga za to vreme radi. Drugi urednik koji tada čuva formu kratko čeka, a ako uvoz traje duže, dobije „Nešto je puklo, probaj ponovo“, i upisano mu ostaje.
- Uvoz 1000 novih stripova mora da stane u 30 sekundi. Posle 50 sekundi se prekida i ništa ne ostaje upisano, da se završi pre nego što sajt prestane da čeka.
- Stripovi se upisuju redom iz fajla. Da li su dva naziva ista uvek odlučuje baza, jer se ona i JavaScript kod nekih slova razlikuju (`İ` i `I`).

**Izmena baze:** nema je.

## Izmene drugih dokumenata

Uz prvi pull request sa kodom: u tehničkom dokumentu deo „Masovni uvoz“ (kada se popunjava `delo`, prazna ćelija, granice, tačka i zarez). U dizajnu se `strane` menja u `strana`, a autori u oblik iz pravila 15.

## Novi paketi

| Paket | Zašto |
| --- | --- |
| `csv-parse` u `api/` | čita CSV: navodnike, nov red u ćeliji, oba znaka za razdvajanje. Bez drugih paketa, MIT (nov ADR) |

## Koraci

1. Server: čitanje fajla u redove, sa greškama i brojem reda.
2. Server: pregled i otisak.
3. Server: upis.
4. Dizajner crta stranicu za uvoz: izbor fajla, pregled, greške i kraj, široko i na telefonu.
5. Sajt: stranica, primeri za preuzimanje i dugme na spisku stripova.
