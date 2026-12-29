# Početna

- **Status:** odobreno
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
3. Posetilac ispod naslova vidi „Obeleži šta imaš, šta je pročitano i šta želiš, pa oceni svaki strip.“ i dugme „Napravi svoju policu“, koje vodi na registraciju (`/prijava?tab=registracija`) i posle nje vraća na početnu. Ko već ima nalog, tamo bira „Prijava“.
4. Prijavljen korisnik vidi „63 stripa na polici. Na čitanje čeka još 12.“, link „Moje police“ i jednu policu sa svojim hrbatima. Druge rečenice nema kad je sve pročitano.
5. Na toj polici je prvih pet serijala sa police „Imam“, istim redom, sa istim rupama i linkovima kao na profilu (pravila od 14 do 20 [polica](police.md)). Polica je uvek jedan red i pomera se sama u sebi. Ostale serijale otvara link „Moje police“. Ko koristi tastaturu, ispred police dobija link „Preskoči policu“, da ne prolazi hrbat po hrbat.
6. Korisnik koji nema nijedan strip na „Imam“ umesto police i rečenice o broju stripova vidi „Ovde još nema stripova. Nađi strip i udari pečat.“, sa linkom na pretragu. Link „Moje police“ ostaje, jer može da ima pročitane i željene.
7. Kad se ne zna ko gleda, ili server ne vrati policu, ostaju naslov i slika, bez dugmeta, police i „Najbliže celoj slici“. Ostatak strane radi.

**Napravi mesto na polici**

8. Ispod naslova piše „Najnovija izdanja u katalogu“. Prikazuje do pet stripova: koricu, serijal i broj, naslov i izdavača. Ceo strip je link.
9. Noviji je strip sa većom godinom izdanja, a u istoj godini onaj koji je kasnije unet. Strip bez godine i strip sa godinom posle tekuće se ne prikazuju. Tekuća godina je po našem vremenu (Beograd).
10. Iz jednog serijala ide samo jedan strip: sa najvećom godinom, u istoj godini sa najvećim brojem, a stripovi bez broja su iza onih sa brojem. Kod istog je prvi kasnije unet. Tako broj 3, unet posle broja 12, ne ispada noviji od njega. Inače bi uvoz dvadeset brojeva istog serijala zauzeo ceo red.

**Najbliže celoj slici**

11. Prijavljen korisnik vidi isto što i na svom profilu (pravilo 21 polica). Posetilac ovaj deo ne vidi.

**Najjači prasak**

12. Prikazuje do četiri priče sa najvećim prosekom: koricu, serijal i broj, naslov, broj ocena („12 ocena“) i prosek u prasku.
13. Ulaze samo priče koje imaju bar 3 ocene.
14. Poredi se tačan prosek, ne zaokružen. Kod istog proseka prva je priča sa više ocena, a onda ona koja je ranije uneta.
15. Priča je na spisku jednom, i kad ima više izdanja. Prikazuje se i otvara izdanje iz pravila 22 [ocena](ocene-i-utisci.md): najstarije.

**Šta kažu čitaoci**

16. Prikazuje do tri najnovija utiska, po vremenu objave (pravilo 14 ocena), od jednog čitaoca najviše jedan. Uz tekst su ocena u prasku, ime sa linkom na profil i „o stripu Kapetan Bura 12“, sa linkom na izdanje iz pravila 15. Kod izdanja bez broja piše i naslov: „o stripu Kapetan Bura, Knjiga četvrta“. Tekst duži od šest redova se skraćuje. Svi vide iste utiske, pa i svoj.
17. Na početnoj nema dugmeta za brisanje utiska. Urednik ga briše na stranici stripa, i utisak tada nestaje i odavde.

**Svi serijali**

18. Na dnu su kartice svih serijala, kao na sadašnjoj početnoj. To je jedino mesto sa kog se vidi ceo katalog po serijalima, pa link „Serijali“ u meniju vodi pravo na taj deo. Prazan katalog kaže „U katalogu još nema serijala.“
19. Na kartici serijala, ovde i kod izdavača, piše „4 izdanja“ umesto „4 broja“, jer se broje i izdanja bez broja (1 izdanje, 2 izdanja, 5 izdanja, 21 izdanje).

**Poredaj u pretrazi**

20. Kad ima više od jednog rezultata, iznad njih su tri linka: „Po serijalu i broju“, „Najbolje ocenjeni“ i „Najnoviji“. Izabrani je jasno obeležen, i ne samo bojom.
21. „Po serijalu i broju“ je podrazumevan i to je današnji red (pravilo 13 [pretrage](pretraga.md)).
22. „Najbolje ocenjeni“ (`&poredaj=ocena`) prvo prikazuje stripove čija priča ima bar 3 ocene, po pravilu 14, a zatim sve ostale, redom iz pravila 21. Izdanja iste priče su zajedno, istim tim redom. Kad je izabran, ispod linkova piše „Prvo idu stripovi sa bar 3 ocene.“, da se vidi zašto strip sa jednom peticom nije na vrhu. „Najnoviji“ (`&poredaj=godina`) ide od najveće godine, a stripovi bez godine su na kraju. U istoj godini serijali idu po azbučnom redu, a u serijalu od najvećeg broja ka najmanjem, sa stripovima bez broja na kraju.
23. Redosled ne menja koji se stripovi nalaze. Ostaje kad se promeni strana, a promena redosleda otvara prvu stranu. Nova pretraga kreće od podrazumevanog. Nepoznat ili ponovljen `poredaj` je isto što i podrazumevan.

**Svuda**

24. Sve je već u HTML-u, pa nema treptaja. Kad korisnik promeni policu, ocenu ili utisak i vrati se dugmetom „nazad“, početna pokazuje novo stanje. To važi za celu stranu, i kad lični deo nije učitan, i kad urednik obriše tuđ utisak.
25. Za korice i podatke koji nisu upisani važe pravila 3 i 15 [kataloga](prikaz-kataloga.md): bez dozvole ide prazna korica, a prazan podatak se ne prikazuje.
26. Početna i pretraga rade na širini od 390 px, bez pomeranja levo-desno, i samo tastaturom. Dugačka reč ne širi stranu.
27. Kad ne stigne `GET /home` ili `GET /series`, važi pravilo 13 kataloga za celu stranu. Samo lični deo sme da izostane (pravilo 7).
28. Naslov kartice je „Stripoteka“, a opis za Google je opšti opis sajta. Isti su za sve.

## Ko šta sme

| | Posetilac | Korisnik | Urednik |
| --- | --- | --- | --- |
| Novo, najbolje ocenjeno, utisci, serijali | da | da | da |
| Svoja polica i „Najbliže celoj slici“ | ne | da | da |

## Server

| Adresa | Radi |
| --- | --- |
| `GET /home` | nova, javna: `newest`, `topRated`, `reviews` i `asOf`, vreme čitanja, da sajt zna šta je novije (pravila od 8 do 10 i od 12 do 16) |
| `GET /search?q=&page=&sort=` | dobija `sort`: `rating` ili `year`; bez njega, ili sa nepoznatom vrednošću, red je današnji |

- Lični deo ne traži novu adresu: `GET /users/:slug/shelves/owned` već vraća policu, broj stripova, broj nepročitanih i „Najbliže celoj slici“.
- Serijali i dalje dolaze iz `GET /series`.
- `GET /home` je isti za sve i ne sadrži email, ni da li je neko urednik.
- Granica od 3 ocene je na jednom mestu u kodu, pa početna i pretraga uvek koriste isti broj.

**Baza** se ne menja. Novih paketa nema.

## Odstupanja od dizajna

- „Poredaj“ je u dizajnu padajuća lista. Ovde su linkovi, kao police na profilu: rade i bez JavaScript-a, a strelice na tastaturi ne otvaraju stranu za svaku usputnu opciju.
- Polica u uvodu je jedan red umesto dva, da uvod ne potisne ostatak strane.
- Podrazumevani red u pretrazi je „Po serijalu i broju“, a u dizajnu „Najbolje ocenjeni“. Dok ima malo ocena, taj red skoro ništa ne menja.
- „Najnoviji“ u istoj godini drži serijal na okupu, a dizajn gleda samo broj, pa meša serijale.
- Na telefonu je naslov isti kao na širokom ekranu, a ne „Tvoja polica“, i utisci se vide i tu.

## Koraci

Prvi pull request, server:

1. `GET /home`, sa testovima za pravila od 8 do 10 i od 12 do 16, i da odgovor nema email.
2. `sort` u pretrazi, sa testovima za pravila od 21 do 23.

Drugi pull request, sajt:

3. Početna (pravila od 1 do 19 i od 24 do 28).
4. „Poredaj“ u pretrazi (pravila od 20 do 23 i 26).

Uz njega se dopunjuju pravila 9, 10 i 11 kataloga i pravilo 13 pretrage.

## Odluke

Korisnik ih je doneo 2026-12-28.

| Pitanje | Odluka | Zašto |
| --- | --- | --- |
| Koliko ocena priča mora da ima da bi bila među najboljima? | najmanje 3 | jedna petica ne pobeđuje sve, a spisak može da se popuni i u beti sa 20 do 50 korisnika |
| Koji utisci idu na početnu? | najnoviji, sami od sebe | ne traži rad urednika. Mana: neprikladan utisak se vidi na početnoj dok ga urednik ne obriše |
| Šta ide umesto žanrova? | svi serijali | bez toga nema mesta sa kog se vidi ceo katalog |
| „4 broja“ ili „4 izdanja“ na kartici serijala? | „4 izdanja“ | broje se i specijali bez broja |
