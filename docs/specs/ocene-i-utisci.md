# Ocene i utisci

- **Status:** odobreno
- **Grane:** `feature/ratings-api`, pa `feature/ratings-web`, pa `feature/ratings-lists-web`
- **Ekrani:** `Strip`, `StripGost`, `Profil` i `Pretraga` u `dizajn/prototip/`

## Šta i za koga

Prijavljen korisnik oceni priču od 1 do 5 i, ako želi, napiše kratak utisak. Svi, i bez naloga, vide prosečnu ocenu i utiske drugih, pa lakše odluče šta da čitaju.

## Šta ne radimo sada

| Šta | Kada dolazi |
| --- | --- |
| „Najjači prasak“ i „Šta kažu čitaoci“ na početnoj | sa pravom početnom, kao posebna funkcija posle ove |
| „Poredaj“ u pretrazi | zajedno sa početnom: i tu treba odlučiti koliko ocena strip mora da ima da bi bio među najboljima |
| „Zaviri unutra“ i „Ako ti je ovo leglo“ | nisu u planu prve verzije |
| Odgovori na utiske, „sviđa mi se“ i prijava neprikladnog utiska | nije u planu prve verzije |
| Oznaka da utisak otkriva kraj | nije u planu; u polju piše „Bez otkrivanja kraja, molimo“ |

## Pravila

**Ocena**

1. Ocena je ceo broj od 1 do 5. Pripada priči (delu), a ne izdanju: ko oceni meki povez, ocenio je i tvrdi, i sva izdanja iste priče pokazuju isti prosek i iste utiske.
2. Korisnik ima najviše jednu ocenu po priči. Nova ocena zamenjuje staru, i kad dva zahteva stignu u isto vreme.
3. Ocena ne zavisi od polica i ne menja ih: može da se oceni i strip koji nije označen kao pročitan.
4. Prosek se prikazuje na jednu decimalu, sa zarezom: „4,6“, a ceo broj kao „5,0“. Tačna polovina se zaokružuje naviše: 4,25 je „4,3“, a 4,35 je „4,4“. Zaokružuje se samo jednom, na serveru. Računa se iz svih ocena, i kad je samo jedna.

**Utisak**

5. Utisak može da napiše samo ko je ocenio tu priču. Zato svaki utisak ima ocenu, a ocena ne mora da ima utisak. To važi i kad brisanje ocene i upis utiska stignu u isto vreme: upis posle brisanja vraća `NOT_RATED` i ne pravi ocenu.
6. Utisak ima od 1 do 1000 znakova. Razmaci i prazni redovi na krajevima se brišu, više praznih redova zaredom postaje jedan, i tek onda se meri dužina. Red sa samo razmacima je prazan red. Kontrolni znakovi osim novog reda postaju razmak, a tekst bez ijednog vidljivog znaka je prazan. Sajt i server broje istom šemom, po Unicode znakovima, pa je i emoji od dva dela jedan znak. Tekst sme da bude na bilo kom pismu i sa novim redovima.
7. Utisak je običan tekst: HTML se prikazuje onako kako je upisan, a adrese ne postaju linkovi.
8. Korisnik može da izmeni i da obriše svoj utisak. Brisanje utiska ne briše ocenu.
9. Brisanje ocene briše i utisak, ali samo ako je korisnik to potvrdio. Ako utisak postoji, a potvrde nema (npr. napisan je u drugoj kartici), server ništa ne briše i vraća `HAS_REVIEW`, a sajt tada pita.

**Stranica stripa**

10. Ispod opisa svi vide „4,6 od 5, ocenilo 348 čitalaca“ (ocenio 1 čitalac, ocenila 2 čitaoca, ocenilo 11 čitalaca, ocenio 21 čitalac), a prosek je i u prasku u donjem levom uglu korice. Dok nema nijedne ocene, nema ni praska ni te rečenice.
11. Prijavljen korisnik ispod pečata vidi „Koliko je prasnulo?“ i pet dugmadi, od 1 do 5. Popunjena su sva do njegove ocene, a pored piše reč za tu ocenu: „Jao!“, „Hm…“, „Može!“, „Tras!“ ili „BUM!“.
12. Klik na drugu ocenu je menja. Klik na svoju trenutnu ocenu je briše. Ako uz nju postoji utisak, sajt prvo pita „Obrisati ocenu i utisak?“.
13. Čekanje, greška i istekla prijava rade kao kod pečata (pravilo 7 [polica](police.md)). Dok se čuva ocena ili utisak, čekaju dugmad i za jedno i za drugo. Prosek i broj čitalaca menjaju se odmah posle klika, bez učitavanja stranice.
14. Ispod je deo „Utisci čitalaca“: ime sa linkom na profil, „daje 5 od 5“ i tekst. Najnoviji je prvi, po vremenu objave. Izmena ne vraća utisak na vrh, a obrisan pa ponovo napisan utisak je nov. Kod istog vremena prvi je kasnije unet. Na strani ih je 20, sa adresom `?utisci=2`. Nepoznata strana otvara prvu, a prevelika poslednju.
15. Korisnik svoj utisak ne vidi na spisku, ni u broju strana, nego iznad njega, pod „Tvoj utisak“, sa dugmadima „Izmeni“ i „Obriši“. Brisanje prvo pita „Obrisati utisak?“.
16. Ko je ocenio, a nema utisak, vidi polje „Tvoj utisak“ i dugme „Objavi utisak“. Ko još nije ocenio, umesto polja vidi „Prvo oceni strip, pa napiši utisak.“ Ako je već počeo da piše, pa obrisao ocenu, polje i tekst ostaju, a dugme je isključeno dok ponovo ne oceni.
17. Greška u dužini piše ispod polja dok se kuca. Kad server ne sačuva, ili je prijava istekla, upisani tekst ostaje. Dok u polju ima nesačuvanog teksta, browser pita pre nego što se stranica zatvori ili ponovo učita, npr. posle pravila 24. Posle `NOT_RATED` sajt ponovo pročita stanje sa servera. Kod istekle prijave piše „Prijava je istekla. Prijavi se u novoj kartici, pa sačuvaj ponovo.“
18. Posetilac vidi ocene i utiske, a na kraju „Utiske pišu čitaoci sa nalogom. Prijavi se i dodaj svoj.“, sa linkom koji vraća na isti strip.
19. Kad nema nijednog utiska, piše „Još nema utisaka.“, a prijavljenom i „Budi prvi.“ Kad je njegov jedini, nema ni spiska ni poruke.
20. Kad se ne zna ko gleda, ili server ne kaže da li je korisnik ocenio, prosek i utisci se vide, a dugmadi, polja i poziva nema. Kad server ne vrati utiske, ostatak stranice radi, a na njihovom mestu piše „Utisci trenutno ne mogu da se učitaju.“

**Profil i pretraga**

21. Na profilu, ispod polica, piše „Poslednje ocene“: do tri poslednje, sa koricom, nazivom, ocenom i utiskom ako ga ima. Poslednja je ona kojoj je korisnik poslednjoj menjao ocenu ili utisak, a i brisanje svog utiska je izmena. Čuvanje istog sadržaja nije izmena, ni brisanje od strane urednika. Predugačak utisak se skraćuje na tri reda. Bez ocena nema ni tog dela.
22. Ocena pripada priči, a link mora da vodi na jedno izdanje: vodi na najstarije po godini. Izdanja bez godine su na kraju, a kod iste godine prvo je ono koje je prvo uneto. Korica, serijal, broj i naslov su sa tog izdanja, a bez dozvole za koricu ide prazna korica.
23. Rezultat pretrage pokazuje prosek u prasku, ako strip ima bar jednu ocenu.

**Urednik**

24. Na stranici stripa, i samo na njoj, urednik uz svaki tuđi utisak ima dugme „Obriši utisak“, koje prvo pita „Obrisati utisak korisnika Jelena?“. Posle brisanja stranica se ponovo učita, pa se utisak ne vraća ni posle „nazad“. Za isteklu prijavu i oduzetu ulogu važe iste poruke kao kod drugih brisanja u unosu. Briše se samo tekst; ocena ostaje i dalje se računa. Vlasnik može da napiše nov. Urednik ne može da menja tuđ utisak ni tuđu ocenu.
25. Brisanje utiska koji je u međuvremenu već obrisan nije greška. Ako ga je vlasnik u međuvremenu izmenio, urednik ne briše tekst koji nije video: piše „Utisak je u međuvremenu promenjen. Učitaj stranicu ponovo.“

**Svuda**

26. Prosek, svoja ocena i utisci su već u HTML-u, pa nema treptaja. Posle klika i povratka dugmetom „nazad“ vidi se novo stanje na stranici stripa, na drugom izdanju iste priče i na svom profilu. U pretrazi posle „nazad“ sme da ostane stari prosek do sledeće pretrage.
27. Stranice rade na širini od 390 px, bez pomeranja levo-desno, i samo tastaturom. Čitač ekrana dugme čita kao „Ocena 4 od 5“. Dugačka reč bez razmaka ne širi stranicu.
28. Kad ne radi ceo server, važi pravilo 13 iz [kataloga](prikaz-kataloga.md).
29. Pri registraciji ispod polja „Ime na polici“ piše „Ime je javno i stoji uz tvoje police i utiske.“

## Ko šta sme

| | Posetilac | Korisnik | Urednik |
| --- | --- | --- | --- |
| Čita ocene i utiske | da | da | da |
| Dodaje, menja i briše svoje | ne (401) | da | da |
| Briše tekst tuđeg utiska | ne (401) | ne (403) | da |
| Menja tuđu ocenu ili utisak | ne | ne | ne |

## Server

| Adresa | Radi | Vraća |
| --- | --- | --- |
| `GET /me/ratings/:editionId` | | `asOf`, `workId`, svoju ocenu i utisak (ili `null`), prosek i broj ocena |
| `PUT /me/ratings/:editionId` | upisuje ocenu: `{ value }` | isto |
| `DELETE /me/ratings/:editionId?withReview=true` | briše ocenu; bez `withReview` odbija ako postoji utisak | isto |
| `PUT /me/ratings/:editionId/review` | upisuje utisak: `{ review }` | isto |
| `DELETE /me/ratings/:editionId/review` | briše samo utisak | isto |
| `GET /editions/:slug/reviews?page=&except=` | javna; `except` je adresa profila čiji se utisak izostavlja (pravilo 15) | utiske na strani (id, ime, adresa profila, ocena, tekst), `page` i `lastPage` |
| `DELETE /admin/reviews/:id` | urednik briše tekst koji je video: `{ review }` | ništa (204) |

- Adresa sadrži izdanje, jer sajt zna njega; server sam nađe priču. Čija je ocena uzima se iz prijave, kao kod polica.
- `workId` služi da sajt zna da dva izdanja dele istu ocenu (pravilo 26).
- `GET /editions/:slug` i rezultati pretrage dobijaju prosek i broj ocena, a javni profil poslednje ocene.
- Javni odgovori ne sadrže email, ni da li je neko urednik.
- Nepostojeće izdanje je 404. Ponovljeno brisanje nije greška.

| Status | Kod | Tekst na sajtu |
| --- | --- | --- |
| 400 | `RATING_RANGE` | Ocena je od 1 do 5. |
| 400 | `REVIEW_LENGTH` | Utisak ima od 1 do 1000 znakova. |
| 409 | `HAS_REVIEW` | Obrisati ocenu i utisak? (pitanje, ne greška) |
| 409 | `NOT_RATED` | Prvo oceni strip, pa napiši utisak. |
| 409 | `REVIEW_CHANGED` | Utisak je u međuvremenu promenjen. Učitaj stranicu ponovo. |

**Baza:** tabela `Rating` već postoji. Dobija kolonu `reviewedAt`, vreme objave utiska (pravilo 14), i proveru da je ocena od 1 do 5. Brisanje utiska od strane urednika ne sme da pomeri vreme iz pravila 21.

Novih paketa nema.

## Odstupanja od dizajna

- Polje za utisak je u dizajnu jedan red. Ovde je veće polje, jer utisak može da ima 1000 znakova.
- U dizajnu utisak bez ocene dobija četvorku. Ovde se prvo ocenjuje (pravilo 5).
- Krugovi sa početnim slovom nisu žuti ni crveni: žuta je samo za ocene, a crvena za greške.

## Koraci

Prvi pull request, server:

1. Svoja ocena i utisak, sa testovima za pravila od 1 do 9 i za dva zahteva u isto vreme.
2. Javni utisci, prosek, poslednje ocene i brisanje od strane urednika (pravila 14 i od 21 do 25).

Drugi pull request, sajt:

3. Ocena i utisci na stranici stripa (pravila od 10 do 20 i od 26 do 29).

Treći pull request, sajt:

4. Profil, pretraga i brisanje od strane urednika (pravila od 21 do 25).

## Odluke

Korisnik ih je odobrio 2026-12-24.

| Pitanje | Odluka | Zašto |
| --- | --- | --- |
| Da li ocena sama stavlja strip na „Pročitano“? | ne | pečat i ocena ostaju dve jasne radnje, pa ocena ne menja policu bez znanja korisnika |
| Šta urednik briše kod neprikladnog utiska? | samo tekst | ocena sama ne može da bude neprikladna |
| Da li imena uz utiske smeju da se nađu na Google-u? | da | stranica stripa mora da bude vidljiva, a ime je nadimak koji je korisnik sam izabrao. Zato važi pravilo 29 |
| Da li čitaoci mogu da prijave neprikladan utisak? | ne za sada | u beti ima 20 do 50 poznatih korisnika. Do tada urednik nalazi utisak samo kad naiđe na njega |
| Da li vlasnik saznaje da mu je urednik obrisao utisak? | ne za sada | traži još jedan podatak u bazi i nov tekst na sajtu; u beti se to rešava porukom |
| Da li je potrebna potvrda emaila pre utiska? | ne za sada | isto kao kod polica: odlučuje se pre bete |
