# Stripoteka — plan proizvoda

18. decembar 2026. · Antonio

Ovo je kopija za čitanje. Glavna verzija je onlajn: https://claude.ai/artifact/2CF1X5UZcQhg2PnoHxt9eW

## Ideja

Stripoteka je mesto gde ljubitelji stripa sa Balkana vode evidenciju o stripovima koje imaju, čitaju i žele, ocenjuju ih i pišu utiske. Radi kao Goodreads, ali samo za stripove, i to za izdanja koja izlaze na Balkanu.

**Po čemu se razlikuje:**

- **Lokalna izdanja.** Svaki strip je vezan za konkretno domaće izdanje: izdavača, godinu, broj, prevod. Opšti sajtovi to nemaju.
- **Serijali i brojevi.** Strip se ne čita kao knjiga, već kao serijal sa brojevima i albumima. Aplikacija to prati i pokazuje šta korisniku fali.
- **Kolekcija, ne samo čitanje.** Kolekcionari žele da znaju šta imaju na polici, u kom stanju, i šta im nedostaje.
- **Na našem jeziku.** Interfejs samo na latinici. Na početku za Srbiju i Hrvatsku, kasnije za sve ex-YU države.

## Korisnici

Prva verzija pravi se za čitaoce i kolekcionare. Izdavači i prodavci dolaze kasnije.

| Korisnik | Ko je | Šta mu treba |
| --- | --- | --- |
| Čitalac | Voli stripove, čita povremeno | Da zapamti šta je pročitao, oceni, nađe preporuku |
| Kolekcionar | Kupuje redovno, ima veliku policu | Spisak onoga što ima, šta mu fali u serijalu, nova izdanja |
| Posetilac bez naloga | Pronašao strip preko Google-a | Da vidi podatke o izdanju i ocene, pa da se registruje |
| Urednik (admin) | Ti, kasnije i pomoćnici | Da dodaje i ispravlja stripove, serijale i izdavače |
| Izdavač (kasnije) | Domaća izdavačka kuća | Da najavi nova izdanja i vidi interes čitalaca |

## Šta može ko

Sajt radi i bez naloga. Nalog treba samo za sopstvene police, ocene i utiske. Stripove u bazu unose samo urednici (admini), u posebnom admin delu.

| Radnja | Bez naloga | Sa nalogom | Urednik (admin) |
| --- | --- | --- | --- |
| Pretraga i katalog | da | da | da |
| Stranice stripa, serijala i izdavača | da | da | da |
| Ocene i utisci drugih | čita | čita | čita |
| Tuđi profil i police | vidi | vidi | vidi |
| Svoje police | ne | da | da |
| Ocena i utisak | ne | da | da |
| Oznaka „imam“ i kompletnost serijala | ne | da | da |
| Admin deo: unos i izmena stripova, serijala i izdavača | ne | ne | da |

Posetilac bez naloga ne vidi dugmad za policu i ocenu. Umesto njih piše „Prijavi se da vodiš svoju policu i ocenjuješ stripove“, sa linkom na prijavu.

## Prva verzija (MVP)

Prva verzija je web sajt sa osam funkcija. Cilj: da korisnik može da nađe strip, doda ga na svoju policu i oceni ga. Sve ostalo čeka.

- [ ] **Nalog:** registracija i prijava emailom (kasnije i Google nalogom); pri registraciji korisnik bira javno ime na polici. Potreban samo za police, ocene i utiske; sve ostalo radi i bez naloga
- [ ] **Katalog:** stripovi, serijali i izdavači koje unosi urednik
- [ ] **Pretraga:** po naslovu, serijalu, autoru i izdavaču, iz polja u zaglavlju svake stranice
- [ ] **Stranica stripa:** naslovna slika, izdavač, godina, broj, autori, ocene i utisci
- [ ] **Moje police:** „Imam“, „Pročitao sam“, „Želim“. Police su javne: svako može da ih vidi
- [ ] **Ocena i utisak:** ocena od 1 do 5 i kratak tekst
- [ ] **Stranica serijala:** svi brojevi po redu, sa oznakom koje korisnik ima
- [ ] **Admin panel:** unos i izmena stripova, serijala i izdavača, dostupan samo urednicima (adminima)

Šta namerno nije u prvoj verziji: praćenje drugih korisnika, komentari, mobilna aplikacija, uvoz podataka od izdavača.

## Kasnije funkcije

Posle prve verzije, funkcije dolaze u tri talasa, od najvažnijih za korisnike.

| Talas | Funkcija | Zašto |
| --- | --- | --- |
| 2 | Praćenje drugih korisnika i njihove aktivnosti | Ljudi dolaze zbog drugih ljubitelja stripa |
| 2 | Liste (npr. „Najbolji Zagor epizode“) | Lako se dele i dovode nove posetioce |
| 2 | Kalendar novih izdanja | Kolekcionari ne propuštaju nove brojeve |
| 2 | Godišnji izazov čitanja | Razlog da se korisnik vraća |
| 3 | Mobilna aplikacija (Android i iPhone) | Skeniranje barkoda u knjižari i na sajmu |
| 3 | Stanje primerka i nabavna cena | Kolekcionari vode vrednost kolekcije |
| 3 | Predlozi izmena od korisnika | Katalog raste brže od jednog urednika |
| 4 | Nalozi za izdavače | Izdavači sami najavljuju izdanja |
| 4 | Razmena i prodaja među korisnicima | Tek kad ima dovoljno korisnika |

## Ekrani

Prva verzija ima osam ekrana. Ovo je spisak za dizajn: svaki red postaje jedan ekran u Figmi ili jedna stranica.

| Ekran | Šta je na njemu |
| --- | --- |
| Početna | Pretraga, nova izdanja, najbolje ocenjeni stripovi |
| Rezultati pretrage | Lista stripova sa slikom, naslovom, izdavačem i godinom |
| Strip | Naslovna slika, podaci o izdanju, dugme „Dodaj na policu“, ocena, utisci. Posetilac bez naloga umesto dugmadi vidi poziv na prijavu |
| Serijal | Svi brojevi po redu, označeni oni koje korisnik ima, procenat kompletnosti |
| Izdavač | Opis izdavača i svi njegovi serijali |
| Profil i police | Tri police, broj stripova, poslednje ocene. Isti ekran za svoj i tuđi profil; tuđi nema dugmad za izmenu |
| Prijava i registracija | Email i lozinka; pri registraciji i ime na polici |
| Admin: unos stripa | Forma za strip, serijal i izdavača, otpremanje slike |

## Podaci o stripovima

Najveći posao nije kod, već katalog: na početku ga ručno unosi urednik. Za početak je dovoljno 3 do 5 izdavača i njihovi najpopularniji serijali.

**Kako su podaci povezani:**

- **Izdavač** objavljuje više serijala (npr. Veseli četvrtak, Darkwood, System Comics, Čarobna knjiga, Libellus)
  - **Serijal** ima više brojeva ili albuma (npr. Zagor, Teks Viler, Dilan Dog)
    - **Izdanje** je jedan konkretan broj: naslov, broj, godina, cena, naslovna slika, broj strana
- **Autor** (scenarista, crtač, kolorista) je vezan za izdanje
- **Isti strip, više izdanja:** ista priča može izaći kod više izdavača. Zato postoji i **Delo** (originalna priča), a izdanja su njegova domaća verzija
- **Korisnik** ima police, a na policama su izdanja, ne dela
- **Ocena i utisak** idu na delo, ne na izdanje: korisnik ocenjuje priču jednom, a sva izdanja iste priče pokazuju iste ocene i utiske

**Odakle podaci:** ručni unos, sajtovi izdavača, a kasnije predlozi korisnika. Slike naslovnih strana treba koristiti uz dozvolu izdavača.

Nazivi izdavača i serijala gore su primeri po sećanju, treba ih proveriti pre unosa.

## Redosled izrade

Web sajt ide prvi, mobilna aplikacija tek kad sajt ima korisnike.

1. **Priprema.** Ovaj plan, dizajn ekrana u Figmi, Git, izbor tehnologije (NestJS + Prisma)
   - Kapija: dizajn svih 8 ekrana je gotov
2. **Prva verzija (web sajt).** Baza, admin panel, katalog, pretraga, police, ocene: svih 8 funkcija prve verzije
   - Kapija: najmanje 500 izdanja u katalogu
3. **Zatvorena beta.** 20 do 50 poznatih kolekcionara koristi sajt i prijavljuje greške
   - Kapija: nema ozbiljnih grešaka, korisnici se vraćaju
4. **Javno otvaranje i talas 2.** Sajt za sve, zatim praćenje korisnika, liste, kalendar izdanja, izazov čitanja
   - Kapija: stalni korisnici traže aplikaciju za telefon
5. **Mobilna aplikacija i talas 3.** Android i iPhone, skeniranje barkoda, stanje primerka, predlozi izmena

Svaka faza počinje tek kad je prethodna prošla svoju kapiju. Datumi će se dodati kad znamo koliko vremena nedeljno radiš na projektu.

## Rizici i otvorena pitanja

Najveći rizik je prazan katalog: bez stripova u bazi niko neće ostati.

| Rizik | Šta radimo |
| --- | --- |
| Prazan katalog na početku | Pre otvaranja uneti bar 500 izdanja iz 3 do 5 serijala |
| Slike naslovnih strana i autorska prava | Pitati izdavače za dozvolu, prikazati izvor |
| Premalo korisnika za društvene funkcije | Prvo funkcije korisne i jednom korisniku (police, kompletnost serijala) |
| Previše posla za jednu osobu | Mala prva verzija, jedna funkcija po jedna |
| Latinica i ćirilica | Pretraga mora da nađe isto bez obzira na pismo |

**Odluke:**

- **Pismo:** sajt prikazuje samo latinicu.
- **Tržište:** na početku Srbija i Hrvatska, kasnije sve ex-YU države.
- **Strani stripovi:** neprevedena strana izdanja nisu u prvoj verziji, dolaze kasnije.
- **Zarada:** na početku besplatno. Kasnije dobrovoljne donacije, a oglasi izdavača kad bude dovoljno korisnika.
- **Ime:** Stripoteka.
- **Nalog:** sajt radi i bez naloga; nalog treba samo za police, ocene i utiske. Police su javne.

**Otvoreno pitanje:**

- [ ] Da li je domen stripoteka slobodan?
