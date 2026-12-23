# Police

- **Status:** odobreno
- **Grane:** `feature/shelves-api`, pa `feature/shelves-web`, pa `feature/profile-web`
- **Ekrani:** `Strip`, `Serijal`, `Police` i `Profil` u `dizajn/prototip/`

## Šta i za koga

Prijavljen korisnik obeležava stripove koje ima, koje je pročitao i koje želi. Na svojoj stranici vidi celu kolekciju i šta mu fali u serijalima. Police su javne: svako može da ih vidi, i bez naloga.

## Šta ne radimo sada

| Deo dizajna | Kada dolazi |
| --- | --- |
| „Koliko je prasnulo?“, utisci i „Poslednje ocene“ na profilu | sa Ocenama i utiscima |
| Slika koja se sklapa od hrbata na stranici serijala | nije u planu; takve slike nemamo u bazi |
| Znak serijala na hrbatu i ukrasi na polici | nije u planu; znakova nemamo u bazi |
| „Kolekcionarka iz Kragujevca“ na profilu | nije u planu; mesto i pol ne pitamo |
| Stanje primerka i više istih primeraka | nije u planu prve verzije |
| Police sakrivene od drugih | nije u planu; police su javne |
| Spisak korisnika i pretraga korisnika | nije u planu; do tuđeg profila vodi samo njegova adresa, a kasnije i ime uz utisak |

## Pravila

**Tri police**

1. Police su „Imam“, „Pročitano“ i „Želim“. Na njima su izdanja, ne dela: ko ima meki povez, nema time i tvrdi.
2. „Pročitano“ ne zavisi od druge dve. Strip može da bude pročitan i kad ga korisnik nema (pozajmio ga je), i kad ga ima, i kad ga želi.
3. „Imam“ i „Želim“ ne idu zajedno: stavljanje na jednu sklanja sa druge. Važi i kad dva zahteva stignu u isto vreme.
4. Strip je na jednoj polici najviše jednom. Ponovljeno stavljanje ili skidanje nije greška i ništa ne menja.
5. Korisnik menja samo svoje police.

**Stranica stripa**

6. Prijavljen korisnik vidi „Udari pečat“ i tri dugmeta: „Imam“, „Pročitano“ i „Želim“. Uključeno dugme je popunjeno bojom, a na korici je pečat sa istom rečju. Klik uključuje ili isključuje.
7. Dok server ne odgovori, sva tri dugmeta čekaju, pa dupli klik ne radi ništa dvaput. Ako server ne sačuva izmenu, dugmad ostaju kakva su bila i piše „Nešto je puklo, probaj ponovo.“ Ako je prijava istekla, piše da se treba ponovo prijaviti, sa linkom koji vraća na isti strip.
8. Posetilac i dalje vidi poziv na prijavu. Kad se ne zna ko gleda, ili server ne kaže šta je na polici, nema ni dugmadi ni poziva, a ostatak stranice radi.

**Stranica serijala**

9. Prijavljen korisnik uz svako izdanje vidi dugme „Imam ga“, koje se ponaša kao „Imam“ iz pravila 6 i 7. Izdanje koje ima je jasno obeleženo, i ne samo bojom.
10. Iznad spiska piše „Imaš 17 od 24 broja“ ili „Imaš sve, 24 od 24!“. Menja se odmah posle klika.
11. Broje se samo izdanja sa brojem koja su u našem katalogu. Specijali bez broja mogu da se obeleže, ali ne ulaze u račun. Serijal bez ijednog numerisanog izdanja nema tu rečenicu.

**Profil**, `/korisnik/<adresa>`

12. Isti ekran je za svoj i za tuđi profil. Naslov je „Moje police“, a na tuđem „Police: Jelena“, uz „Gledaš tuđe police. Javne su, ali samo vlasnik može da ih menja.“ Ispod naslova piše „Na Stripoteci od marta 2026.“ Na profilu nema dugmadi za izmenu, ni na svom; menja se na stranici stripa i serijala.
13. Tri police su linkovi sa brojem stripova: „Imam 63“, „Pročitano 51“, „Želim 8“. Svaka ima svoju adresu: bez dodatka je „Imam“, a ostale su `?polica=procitano` i `?polica=zelim`. Nepoznata polica otvara „Imam“.
14. „Imam“ prikazuje serijale u kojima korisnik ima bar jedno izdanje, svako kao hrbat na polici. Isprekidan hrbat je rupa: broj koji postoji u katalogu, a korisnik ga nema.
15. „Pročitano“ prikazuje sve što je pročitano, i ono što korisnik nema. Isprekidan hrbat je ovde strip koji ima, a još ga nije pročitao. Zato serijal u kome nešto ima, a ništa nije pročitao, ovde stoji sa samim isprekidanim hrbatima. Iznad piše „Na čitanje čeka još 12.“
16. Više od tri isprekidana hrbata zaredom spajaju se u jedan, npr. „13 do 250“, koji vodi na stranicu serijala. Na njemu piše i koliko stripova zamenjuje, jer neki brojevi između mogu da nedostaju u katalogu, a na „Pročitano“ i da ih korisnik nema. Izdanja bez broja se ne spajaju. Tako tri broja iz serijala od 800 ne prave policu od 800 hrbata.
17. Na hrbatu su naziv serijala i broj, a kod izdanja bez broja njegov naslov. Hrbat je link ka stripu, sa punim opisom za čitač ekrana: „Kapetan Bura 12, Svetionik koji ne spava, na polici“. Boja hrbata zavisi od serijala i uvek je ista, a bira se među bojama dizajna.
18. „Želim“ prikazuje korice sa serijalom, brojem i naslovom. Pravila za korice su kao svuda: bez dozvole ide prazna korica.
19. Serijali su po azbučnom redu (pravilo 9 [kataloga](prikaz-kataloga.md)), a u serijalu važi pravilo 6 kataloga. „Želim“ je istim redom.
20. Na strani je 20 serijala, a na „Želim“ 50 stripova. Strane rade kao u [pretrazi](pretraga.md) (`&strana=2`).
21. „Najbliže celoj slici“ prikazuje do tri serijala u kojima korisniku najmanje fali, po procentu iz pravila 11: „Kapetan Bura, 17 od 24“. Kod istog procenta prvi je onaj kome fali manje brojeva, pa azbučni red. Kompletni serijali i oni u kojima nema ništa se ne prikazuju. Računa se iz cele kolekcije, ne samo sa otvorene strane. Ako takvih nema, nema ni tog dela.
22. Prazna polica na svom profilu kaže „Ovde još nema stripova. Nađi strip i udari pečat.“, sa linkom na pretragu. Na tuđem piše samo „Na ovoj polici još nema stripova.“
23. Nepostojeći korisnik prikazuje „Nema te stranice“ i vraća 404.
24. Profil ima oznaku `noindex`, da ga Google ne upisuje: javan je za ljude koji imaju adresu, ali ime sa Stripoteke ne treba da iskače u Google-u.

**Svuda**

25. Prijavljen korisnik u meniju ima „Moje police“, link na svoj profil.
26. Stanje polica je već u HTML-u koji sajt pošalje, pa nema treptaja. Posle klika i povratka dugmetom „nazad“ stranica pokazuje novo stanje.
27. Stranice rade na širini od 390 px, bez pomeranja levo-desno, i samo tastaturom. Dugačka polica se pomera sama u sebi, a ne cela stranica.
28. Kad server ne radi, važi pravilo 13 iz kataloga.

## Ko šta sme

| | Posetilac | Korisnik | Urednik |
| --- | --- | --- | --- |
| Gleda bilo čije police | da | da | da |
| Menja svoje police | ne (401) | da | da |
| Menja tuđe police | ne | ne | ne |

Zahtev za izmenu ne sadrži čija je polica: server to uzima iz prijave, pa tuđa ne može ni da se navede.

## Server

`shelf` je `owned`, `read` ili `wanted`.

| Adresa | Radi | Vraća |
| --- | --- | --- |
| `PUT /me/shelves/:shelf/:editionId` | stavlja na policu | za to izdanje: `owned`, `read` i `wanted`, da ili ne, i `asOf`, vreme čitanja, da sajt zna šta je novije |
| `DELETE /me/shelves/:shelf/:editionId` | skida sa police | isto |
| `GET /me/shelves/editions/:id` | | isto |
| `GET /me/shelves/series/:id` | | `asOf` i `editions`: za svako izdanje serijala koje je na nekoj polici id i police |
| `GET /users/:slug/shelves/:shelf?page=` | javna | `asOf`, ime, mesec dolaska, broj stripova na sve tri police, broj nepročitanih, serijale ili stripove na strani, i serijale iz pravila 21 |

Nepostojeće izdanje, serijal, korisnik ili polica vraćaju 404. Javna adresa nikad ne vraća email, ni da li je neko urednik. Spajanje rupa (pravilo 16) radi server, da ne šalje stotine hrbata.

**Baza:** tabela `ShelfItem` već postoji i ne menja se. Urednik i dalje ne može da obriše strip koji je na nečijoj polici (pravilo 26 [unosa](admin-unos.md)).

Izdanja u `GET /series/:slug` od sada imaju i `id`, da dugme na stranici serijala zna šta menja.

Novih paketa nema.

## Odstupanja od dizajna

- Na „Pročitano“ dizajn ne poznaje pročitan strip koji korisnik nema. Pravilo 15 to ispravlja.
- Panorama na stranici serijala se ne pravi. Umesto nje postojeći spisak izdanja dobija dugmad.
- Kratki serijali stoje jedan pored drugog na istoj polici, koliko stane u širinu ekrana.

## Koraci

Prvi pull request, server:

1. Izmena polica i čitanje svojih, sa testovima za pravila od 2 do 5 i za dva zahteva u isto vreme.
2. Javni profil, sa testovima za pravila od 11 do 16 i od 18 do 23.

Drugi pull request, sajt:

3. Pečati na stranici stripa i dugmad na stranici serijala (pravila od 6 do 11 i 26).

Treći pull request, sajt:

4. Profil i „Moje police“ u meniju (pravila od 12 do 25).

## Odluke

Korisnik ih je odobrio 2026-12-23.

| Pitanje | Odluka | Zašto |
| --- | --- | --- |
| Da li klik na „Želim“ sklanja „Imam“? | da | tako je u dizajnu; tehnički dokument je do sada pominjao samo obrnut smer |
| Da li se profil vidi u Google-u? | ne | lakše je kasnije uključiti nego povući |
| Da li je potrebna potvrda emaila pre police? | ne za sada | potvrda emaila ionako dolazi pre bete, pa se tada odlučuje i ovo |
