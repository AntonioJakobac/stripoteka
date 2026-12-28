# Početna

- **Status:** nacrt, čeka odluke
- **Grane:** `feature/home-api`, pa `feature/home-web`
- **Ekrani:** `Main`, `TelPocetna`, `Fotelja` i `Pretraga` u `dizajn/prototip/`

## Šta i za koga

Posetilac na početnoj vidi čemu Stripoteka služi, šta je novo i šta čitaoci hvale. Prijavljen korisnik vidi i svoju policu. Uz to, rezultati pretrage mogu da se poređaju po oceni i po godini.

## Šta ne radimo sada

| Deo dizajna | Zašto |
| --- | --- |
| „Sklopi sliku do kraja“, sa slikom od hrbata | takve slike nemamo u bazi ([police](police.md)). Umesto toga ide „Najbliže celoj slici“ sa profila |
| „Prelistaj po raspoloženju“ | žanrove nemamo u bazi. Umesto toga ide spisak svih serijala |
| „Nova izdanja ovog meseca“ | u bazi je samo godina izdanja, ne i mesec. Kalendar izdanja je u planu za talas 2 |
| Polje „Traži po svojoj polici“ | nije u planu, a pretraga kataloga je već u zaglavlju, odmah iznad |
| Radio, kaktus i drugi ukrasi na polici | nije u planu ([police](police.md)) |

## Pravila

**Redosled na strani**

1. Odozgo nadole: uvod, „Napravi mesto na polici“, „Najbliže celoj slici“ i „Najjači prasak“ u istom redu, „Šta kažu čitaoci“, „Svi serijali“. Na telefonu je sve jedno ispod drugog, istim redom. Deo koji nema šta da pokaže ne prikazuje se, ni njegov naslov, a susedni deo zauzme ceo red. Izuzetak je „Svi serijali“ (pravilo 18).

**Uvod**

2. Svi vide naslov „Svi tvoji stripovi na jednoj polici“ i, na širokom ekranu, sliku fotelje sa mačkom. Na telefonu slike nema.
3. Posetilac ispod naslova vidi „Obeleži šta imaš, šta je pročitano i šta želiš, pa oceni svaki strip.“ i dugme „Napravi svoju policu“, koje vodi na prijavu i posle nje vraća na početnu.
4. Prijavljen korisnik vidi „63 stripa na polici. Na čitanje čeka još 12.“, link „Moje police“ i jednu policu sa svojim hrbatima. Druge rečenice nema kad je sve pročitano.
5. Na toj polici su serijali sa prve strane police „Imam“, istim redom, sa istim rupama i linkovima kao na profilu (pravila od 14 do 20 [polica](police.md)). Polica je uvek jedan red i pomera se sama u sebi.
6. Korisnik koji nema nijedan strip na „Imam“ umesto police vidi „Ovde još nema stripova. Nađi strip i udari pečat.“, sa linkom na pretragu.
7. Kad se ne zna ko gleda, ili server ne vrati policu, ostaju naslov i slika, bez dugmeta, police i „Najbliže celoj slici“. Ostatak strane radi.

**Napravi mesto na polici**

8. Ispod naslova piše „Najnovija izdanja u katalogu“. Prikazuje do pet stripova: koricu, serijal i broj, naslov i izdavača. Ceo strip je link.
9. Noviji je strip sa većom godinom izdanja, a u istoj godini onaj koji je kasnije unet. Strip bez godine i strip sa godinom posle tekuće se ne prikazuju.
10. Iz jednog serijala ide samo jedan strip, najnoviji po pravilu 9. Inače bi uvoz dvadeset brojeva istog serijala zauzeo ceo red.

**Najbliže celoj slici**

11. Prijavljen korisnik vidi isto što i na svom profilu (pravilo 21 polica). Posetilac ovaj deo ne vidi.

**Najjači prasak**

12. Prikazuje do četiri priče sa najvećim prosekom: koricu, serijal i broj, naslov, broj ocena („12 ocena“) i prosek u prasku.
13. Ulaze samo priče koje imaju bar **N** ocena (pitanje 1).
14. Poredi se tačan prosek, ne zaokružen. Kod istog proseka prva je priča sa više ocena, a onda ona koja je ranije uneta.
15. Priča je na spisku jednom, i kad ima više izdanja. Prikazuje se i otvara izdanje iz pravila 22 [ocena](ocene-i-utisci.md): najstarije.

**Šta kažu čitaoci**

16. Prikazuje do tri najnovija utiska, po vremenu objave (pravilo 14 ocena), od jednog čitaoca najviše jedan. Uz tekst su ocena u prasku, ime sa linkom na profil i „o stripu Kapetan Bura 12“, sa linkom na izdanje iz pravila 15. Tekst duži od šest redova se skraćuje. Svi vide iste utiske, pa i svoj.
17. Na početnoj nema dugmeta za brisanje utiska. Urednik ga briše na stranici stripa, i utisak tada nestaje i odavde.

**Svi serijali**

18. Na dnu su kartice svih serijala, kao na sadašnjoj početnoj. To je jedino mesto sa kog se vidi ceo katalog po serijalima. Prazan katalog kaže „U katalogu još nema serijala.“
19. Na kartici serijala, ovde i kod izdavača, piše „4 izdanja“ umesto „4 broja“, jer se broje i izdanja bez broja (1 izdanje, 2 izdanja, 5 izdanja, 21 izdanje).

**Poredaj u pretrazi**

20. Kad ima više od jednog rezultata, iznad njih su tri linka: „Po serijalu i broju“, „Najbolje ocenjeni“ i „Najnoviji“. Izabrani je jasno obeležen, i ne samo bojom.
21. „Po serijalu i broju“ je podrazumevan i to je današnji red (pravilo 13 [pretrage](pretraga.md)).
22. „Najbolje ocenjeni“ (`&poredaj=ocena`) prvo prikazuje stripove čija priča ima bar N ocena, po pravilu 14, a zatim sve ostale. „Najnoviji“ (`&poredaj=godina`) ide od najveće godine, a stripovi bez godine su na kraju. Šta je posle toga isto, ide redom iz pravila 21.
23. Redosled ne menja koji se stripovi nalaze. Ostaje kad se promeni strana, a promena redosleda otvara prvu stranu. Nova pretraga kreće od podrazumevanog. Nepoznat ili ponovljen `poredaj` je isto što i podrazumevan.

**Svuda**

24. Sve je već u HTML-u, pa nema treptaja. Kad korisnik promeni policu, ocenu ili utisak i vrati se dugmetom „nazad“, početna pokazuje novo stanje.
25. Za korice i podatke koji nisu upisani važe pravila 3 i 15 [kataloga](prikaz-kataloga.md): bez dozvole ide prazna korica, a prazan podatak se ne prikazuje.
26. Početna i pretraga rade na širini od 390 px, bez pomeranja levo-desno, i samo tastaturom. Dugačka reč ne širi stranu.
27. Kad ne radi ceo server, važi pravilo 13 kataloga.

## Ko šta sme

| | Posetilac | Korisnik | Urednik |
| --- | --- | --- | --- |
| Novo, najbolje ocenjeno, utisci, serijali | da | da | da |
| Svoja polica i „Najbliže celoj slici“ | ne | da | da |

## Server

| Adresa | Radi |
| --- | --- |
| `GET /home` | nova, javna: `newest`, `topRated` i `reviews` (pravila od 8 do 10 i od 12 do 16) |
| `GET /search?q=&page=&sort=` | dobija `sort`: `rating` ili `year`; bez njega, ili sa nepoznatom vrednošću, red je današnji |

- Lični deo ne traži novu adresu: `GET /users/:slug/shelves/owned` već vraća policu, broj stripova, broj nepročitanih i „Najbliže celoj slici“.
- Serijali i dalje dolaze iz `GET /series`.
- `GET /home` je isti za sve i ne sadrži email, ni da li je neko urednik.
- N je na jednom mestu u kodu, pa početna i pretraga uvek koriste isti broj.

**Baza** se ne menja. Novih paketa nema.

## Odstupanja od dizajna

- „Poredaj“ je u dizajnu padajuća lista. Ovde su linkovi, kao police na profilu: rade i bez JavaScript-a, a strelice na tastaturi ne otvaraju stranu za svaku usputnu opciju.
- Polica u uvodu je jedan red umesto dva, da uvod ne potisne ostatak strane.

## Koraci

Prvi pull request, server:

1. `GET /home`, sa testovima za pravila 9, 10 i od 12 do 16.
2. `sort` u pretrazi, sa testovima za pravila od 21 do 23.

Drugi pull request, sajt:

3. Početna (pravila od 1 do 19).
4. „Poredaj“ u pretrazi (pravila od 20 do 23).

Uz njega se dopunjuju pravila 9 i 10 kataloga i pravilo 13 pretrage.

## Pitanja za odluku

| # | Pitanje | Predlog | Zašto |
| --- | --- | --- | --- |
| 1 | Koliko ocena priča mora da ima da bi bila među najboljima (N)? | otvoreno | sa premalim brojem jedna petica pobeđuje sve, a sa prevelikim je spisak dugo prazan |
| 2 | Koji utisci idu na početnu? | najnoviji, sami od sebe | ne traži rad urednika. Mana: neprikladan utisak se vidi na početnoj dok ga urednik ne obriše |
| 3 | Šta ide umesto žanrova? | svi serijali | bez toga nema mesta sa kog se vidi ceo katalog |
| 4 | „4 broja“ ili „4 izdanja“ na kartici serijala? | „4 izdanja“ | broje se i specijali bez broja |
