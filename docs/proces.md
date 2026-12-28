# Kako radimo: od ideje do gotove funkcije

Svaka funkcija prolazi istih sedam koraka. Korisnik odlučuje na tri mesta: šta se radi, da li je specifikacija dobra i da li izmena ulazi u `main`.

| Korak | Ko radi | Šta nastaje | Gotovo je kad |
| --- | --- | --- | --- |
| 1. Izbor | **korisnik** | jedna stavka iz plana | zna se šta se radi, a šta ne |
| 2. Specifikacija | Claude piše, tester traži rupe, **korisnik odobrava** | `docs/specs/<ime>.md` | nema otvorenih pitanja |
| 3. Kod | Claude | grana `feature/<ime>` i mali commitovi | build i lint prolaze |
| 4. Testovi | tester za veće funkcije, inače Claude | test za svako pravilo iz specifikacije koje se tiče ovog dela | svi testovi prolaze |
| 5. Pull request | Claude | opis: šta je urađeno i kako se proverava | PR je otvoren |
| 6. Pregled koda | `/code-review` | spisak primedbi | svaka je ispravljena ili objašnjena |
| 7. Merge | **korisnik** | izmena u `main` | lokalna grana je obrisana |

Posle svakog koraka korisnik dobija kratko objašnjenje: šta je urađeno, zašto i šta je novo za učenje.

## Šta piše u specifikaciji

Specifikacija je duga koliko treba, ali sadrži samo ono što može da se proveri ili što neko mora da odluči:

- **Šta i za koga:** jedna ili dve rečenice.
- **Šta ne radimo sada:** da funkcija ne poraste usput.
- **Pravila:** numerisana, svako takvo da može da se proveri testom.
- **Ko šta sme:** posetilac, korisnik, urednik.
- **Adrese i podaci:** šta server prima i vraća, i koje tabele se menjaju.
- **Ekrani:** koji ekran iz dizajna, i šta se vidi kad nema podataka ili kad dođe do greške.
- **Koraci:** redosled kojim se pravi, i podela na pull requestove ako je funkcija velika.

Primer pravila: „3. Posetilac bez naloga vidi ocene, ali ne vidi dugme za ocenjivanje.“

## Kad je funkcija gotova

- Svako pravilo iz specifikacije je ispunjeno i ima test.
- Build, lint i svi testovi prolaze.
- Stranica je pogledana u browseru, na širokom ekranu i na širini telefona.
- Zabrane proverava server, ne samo sajt.
- Nov paket ima ADR, a izmenjena odluka je upisana i u dokumente.
- Status je upisan u [Redosled funkcija](#redosled-funkcija), a gotova stavka je štiklirana u planu, onlajn i u `docs/plan.md`.

## Pravila za pull request

- Jedan pull request je jedna celina. Granica je oko 800 redova koda, bez testova, dokumenata, dizajna, `package-lock.json` i generisanih fajlova. Veća funkcija se deli već u specifikaciji.
- Pull request se otvara kao nacrt („draft“) uz prvi push, jer CI radi samo na granama koje imaju pull request. Kad je kod gotov, nacrt postaje pravi pull request.
- Na svom računaru Claude pokreće lint i testove za deo koji menja. Build i sve testove pokreće CI. Merge čeka da CI bude zelen.
- Pregled koda je obavezan na svakom pull requestu sa kodom, i to jednom za ceo. Posle ispravki se pregledaju samo novi commit-i, a za sitnicu (tekst, ime, mala ispravka uz test) pregled se ne ponavlja.
- Pull request samo sa dokumentima nema pregled koda. Specifikaciju pregleda tester.
- Primedbe iz pregleda prvo vidi korisnik. Ispravke idu na istu granu.
- Kad se pregleda specifikacija, greška u pravilima se ispravlja odmah. Detalj koji se tiče samo koda ostavlja se za pull request sa kodom, gde ga hvataju testovi.
- Ako testovi ne prolaze, to piše u pull requestu. Ništa se ne prećutkuje.
- GitHub na svakom pull requestu sam pokreće provere `api` i `web`. Dok obe nisu zelene, merge nije moguć ([ADR 0010](adr/0010-provere-na-githubu.md)).

## Šta se čuva samo

Da proces ne zavisi od pamćenja, deo pravila čuvaju alati:

- **GitHub** ne dozvoljava push na `main`, ni merge dok provere nisu zelene.
- **Hook** je komanda koju Claude Code sam pokrene kad se nešto desi. Naš posle svakog `git push` podseti Claude-a da sačeka CI i šta od pregleda još treba.
- **Zabrane** za `gh pr merge` (merge radi korisnik), `git push --force` i `--no-verify`. Za `docker compose down -v`, koja briše bazu, Claude Code prvo pita korisnika. Ovo hvata uobičajene komande, ali nije potpuna brava, pa pravila važe i za sve druge načine.

Hook i zabrane su podešeni u `.claude/settings.json`, a kod hook-a je u `.claude/hooks/`.

## Agenti

Agent kreće bez znanja o dosadašnjem razgovoru. Zato ga zovemo samo tamo gde je svež pogled prednost. Dogovoreno posle prve funkcije:

| Agent | Kada | Zašto |
| --- | --- | --- |
| tester | pre koda uvek: traži rupe u specifikaciji. Posle koda samo za veće funkcije: piše testove po njoj; za manje ih piše Claude | većina grešaka u katalogu bila je u retkim slučajevima kojih nije bilo u specifikaciji |
| dizajner | samo kad ekrana nema u dizajnu | poznaje stil i kanvas |

Kod piše Claude u glavnom razgovoru: sajt čeka server, pa nema posla koji može da ide u isto vreme. Poseban agent za pregled koda nam ne treba: `/code-review` već gleda kod bez znanja kako je nastao.

Kad funkcija ima i server i sajt, svaki deo je poseban pull request: prvo server, pa sajt. Koraci od 3 do 7 se tada ponavljaju, a testovi pokrivaju samo pravila za deo koji se tada pravi.

Za svaku funkciju se počinje nov razgovor (`/clear`), jer se uz svaku poruku ponovo šalje ceo dotadašnji. Zato sve što je dogovoreno mora da piše u specifikaciji i dokumentima.

Agenti ne rade commit, push ni merge. Njihova uputstva su u `.claude/agents/`. Kad se promeni odluka koja piše u njima, menjaju se i ona.

## Redosled funkcija

| Funkcija | Status |
| --- | --- |
| 1. **Prikaz kataloga:** stranice izdavača, serijala i stripa, sa izmišljenim probnim podacima | gotovo |
| 2. **Nalog:** registracija i prijava | gotovo |
| 3. **Admin deo:** unos kataloga | gotovo |
| Admin deo: korice | gotovo |
| Admin deo: masovni uvoz | gotovo |
| 4. **Pretraga** | gotovo |
| 5. **Police** | gotovo |
| **Lokalizacija:** tekstovi sajta u JSON fajlu | gotovo |
| 6. **Ocene i utisci** | gotovo |
| 7. **Početna**, sa redosledom u pretrazi | specifikacija čeka odobrenje |

Admin deo traži nalog, jer samo urednik sme da menja katalog.

Katalog je prvi jer sve ostalo zavisi od njega, a čitanje kataloga ne traži nalog.
