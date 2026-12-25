# Lokalizacija

- **Status:** čeka odobrenje
- **Grane:** `feature/localization`, pa `feature/localization-admin`, pa `feature/localization-import`
- **Ekrani:** nema novih, izgled se ne menja

## Šta i za koga

Svi tekstovi sajta prelaze iz komponenti u jedan JSON fajl, `web/messages/sr.json`. Posetilac ne vidi razliku. Nama je lakše da menjamo tekst, a kasnije i da dodamo drugi jezik.

## Šta ne radimo sada

| Šta | Kada dolazi |
| --- | --- |
| Drugi jezik i dugme za izbor jezika | kad odlučimo koji jezik dodajemo |
| Jezik u adresi (`/en/...`) i prevod adresa | sa drugim jezikom; adrese ostaju `/strip/...`, `/pretraga` |
| Prevod podataka iz baze (naslovi, opisi, imena) | nije u planu |
| Izmena sadašnjih tekstova | ko želi drugi tekst, menja ga posebno, posle ovoga |

## Pravila

**Šta ide u JSON**

1. U `sr.json` je svaki tekst koji pišemo mi, a vidi ga ili čuje posetilac, korisnik ili urednik: tekst na stranici, naslov i opis stranice (`title`, `description`), tekst u praznom polju (`placeholder`), tekst za čitače ekrana (`aria-label`, `alt`, `sr-only`) i poruke o greškama.
2. U JSON ne idu: podaci iz baze, adrese stranica, ime „Stripoteka“ kad stoji samo i u naslovu kartice („| Stripoteka“), kodovi grešaka, znakovi kao „✓“, „→“ i „/“, i ono što je deo formata fajla za uvoz (imena kolona, uloge „scenario“, „crtež“ i „boja“ u fajlu, primer reda). Kad rečenica pominje kolonu, ulogu iz fajla ili primer adrese, rečenica je u JSON-u, a oni u nju ulaze kao podatak.
3. Komentari u kodu i imena testova ostaju na engleskom, u kodu.

**Kako se piše**

4. Ključevi su na engleskom i grupisani po delu sajta, npr. `Series.empty`. Tekst koji više delova koristi u istom značenju stoji jednom, u `Common`. Isti tekst sa drugim značenjem ima svoj ključ, jer u drugom jeziku ne mora da bude isti. Ovo se proverava u pregledu koda, ne testom.
5. Rečenica je u JSON-u cela. Ne sastavlja se u kodu od delova, jer je u drugom jeziku red reči drugačiji. Umesto „Sačuvaj“ + „izdavača“, svaka vrsta zapisa ima svoj ključ, a tekstovi uvoza imaju posebnu rečenicu za „red“ i za „stavku“. Nabrajanje podataka, npr. „serijal, broj, naslov“, sme da se spaja u kodu; reči u njemu („na polici“, „bez broja“) su u JSON-u.
6. Podatak u rečenici ima ime: `"Nema stripa za „{query}“."`. Tekst iz baze ili upita se uvek prikazuje doslovno, i kad u njemu ima `{`, `<` ili `'`.
7. Link ili podebljana reč usred rečenice su oznaka u tekstu: `"Kolonu <b>delo</b> popuni samo…"`. Kuda link vodi i kako izgleda, zna samo komponenta.
8. Oblici reči uz broj su u JSON-u i biraju se kao do sada: 1 broj, 2 broja, 5 brojeva, 11 brojeva, 21 broj. Isto važi za oblik posle „od“ („Imaš 3 od 21 broja“) i za imenicu koja stoji odvojeno od broja. Broj se piše bez tačke, kao i sada: „1000 stripova“. Zato se u JSON-u piše `{count, number, ::group-off}`, a ne `#`, koji bi dao „1.000“.
9. Mesec i godina na profilu ostaju „marta 2026.“, a meseci su u JSON-u.

**Greške**

10. Server i zod šeme i dalje šalju samo kod greške, a tekst za kod je u JSON-u. Ponašanje za nepoznat kod ostaje kakvo je: „Nešto je puklo, probaj ponovo“ u formama, i kad je samo jedan od više kodova nepoznat, a „Ne znamo da li je uvoz uspeo. Proveri fajl ponovo.“ pri upisu uvoza. Da li je kod poznat, proverava se na jednom mestu.
11. Tekstovi koji za isti kod zavise od mesta ostaju različiti:
    - „Naziv ima od 1 do 100 znakova.“ i, za autora, „Ime ima od 1 do 100 znakova.“;
    - previše pokušaja: „za 15 minuta“ pri prijavi, „za sat vremena“ pri registraciji;
    - istekla prijava: „sačuvaj ponovo“ pri čuvanju, „probaj ponovo“ pri brisanju i pretrazi.

**Provere**

12. Ključ koji ne postoji u `sr.json` i podatak koji fali u rečenici (npr. `query` iz pravila 6) su greške pri build-u, pa takva izmena ne prolazi CI. Za podatke paket pravi pomoćni fajl sa tipovima, `sr.d.json.ts`. Ta mogućnost je u paketu označena kao eksperimentalna; ako nestane, gubimo samo proveru podataka.
13. Lint javlja grešku za tekst napisan direktno između oznaka (`<p>Izdanja</p>`) i u atributima `placeholder`, `label`, `aria-label`, `alt` i `title`. Dozvoljeno je ono iz pravila 2. Pravilo se uključuje na kraju poslednjeg pull requesta. Tekst u konstantama i u `lib/` lint ne vidi, pa se gleda u pregledu koda.
14. Za posetioca se ništa ne menja. To pokazuju dve stvari:
    - Postojeći Playwright testovi prolaze bez izmene očekivanog teksta. Izuzetak je `plural.spec.ts`: funkcije koju proverava više nema, pa isti brojevi i oblici, i oblik posle „od“, prelaze na proveru teksta iz `sr.json`.
    - Testovi ne pominju svaki tekst, pa se u svakom pull requestu tekstovi izbačeni iz koda jednom uporede sa onima u `sr.json`. Rezultat se upisuje u opis pull requesta.

**Jezik stranice**

15. Jezik je uvek srpski, latinica, a stranica i dalje ima `lang="sr-Latn"`. Browser podešen na engleski i kolačić `NEXT_LOCALE=en` ne menjaju ništa.
16. Tekst radi isto i u delovima koje pravi server i u delovima koji rade u browseru, i na stranicama „Nema te stranice“ i „Nešto je puklo“. Nigde se umesto teksta ne vidi ključ.

## Ko šta sme

Ništa se ne menja. Tekstovi admin dela nisu tajna: pristup admin delu i dalje proverava server.

## Paket

`next-intl` (licenca MIT), dodaje se samo u `web/`. Sa sobom povlači još oko 25 malih paketa. ADR ide u isti commit sa paketom.

Jedan fajl za ceo sajt je najjednostavniji. Cena je da browser uz stranicu dobije i tekstove koje ona ne koristi. Predlog granice: do 15 KB po stranici, u sažetom obliku u kom putuje do browsera. Ako je više, admin tekstovi se šalju samo admin stranicama. Meri se u svakom pull requestu, a u ADR se upisuje prva izmerena vrednost.

## Dokumenti koji se menjaju

- `docs/tehnicki.md`: gde stoje tekstovi (i onlajn verzija).
- `web/CLAUDE.md`: kako se dodaje tekst; brišu se opisi `plural.ts` i `error-texts.ts` kad se njihov sadržaj preseli.
- Uputstvo `add-page` u `.claude/skills/`: tekst nove stranice ide u `sr.json`.

## Koraci

Prvi pull request, `feature/localization`:

1. Paket, podešavanje, `sr.json`, provera ključeva i podataka, i ADR.
2. Sve poruke o greškama za kodove, da ne stoje na dva mesta, i zajednički delovi (uloge, police, strane spiska).
3. Javni deo: zaglavlje, dno, početna, katalog, pretraga, prijava, profil, police i stranice za greške. Test za pravila 15 i 16.

Drugi pull request, `feature/localization-admin`:

4. Admin deo bez uvoza: spiskovi, forme i korice.

Treći pull request, `feature/localization-import`:

5. Uvoz, sa svojim porukama.
6. Brisanje `plural.ts`, izmena `plural.spec.ts` i uključivanje lint pravila.

Podela je na tri dela jer bi admin deo sa uvozom prešao granicu od 800 redova.

Stranice za Ocene i utiske dolaze posle ovoga i svoj tekst odmah pišu u `sr.json`.
