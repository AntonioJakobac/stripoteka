# Stripoteka

Stripoteka je mesto gde ljubitelji stripa sa Balkana vode evidenciju o stripovima koje imaju, čitaju i žele, ocenjuju ih i pišu utiske. Radi kao Goodreads, ali samo za stripove, i to za izdanja koja izlaze na Balkanu. Prva verzija je web sajt za čitaoce i kolekcionare; aplikacija za telefon dolazi kasnije.

## Dokumenti

- Plan proizvoda: `docs/plan.md` (glavna verzija: https://claude.ai/artifact/2CF1X5UZcQhg2PnoHxt9eW)
- Tehnički dokument: `docs/tehnicki.md` (glavna verzija: https://claude.ai/artifact/TzZBSyRCzLRjf8hFsmBtE4)
- Dizajn: https://claude.ai/artifact/JK1CUT3itho944RKkE1iRT, lokalna kopija `dizajn/prototip/`, stilovi `dizajn/stilovi.json`
- Specifikacije feature-a: `docs/specs/`
- Tehničke odluke (ADR): `docs/adr/`, spisak u `docs/adr/README.md`
- Lekcije, objašnjenja za učenje: `docs/lekcije/`

Onlajn verzije su glavne, a `docs/` su kopije za čitanje. Kad se neka odluka promeni, menja se i dokument, da kod i dokumenti ne kažu različite stvari.

## Raspored foldera

```
stripoteka/   jedan repozitorijum za ceo projekat
├── api/      server (NestJS, Prisma, PostgreSQL), pravila u api/CLAUDE.md
├── web/      sajt (Next.js), pravila u web/CLAUDE.md
├── packages/ kod koji dele server i sajt (zod šeme za forme)
├── aspire-apphost/ `aspire run` iz korena pokreće bazu, server i sajt (ADR 0023)
├── docs/     plan, tehnički dokument, specifikacije, odluke (adr), lekcije
├── dizajn/   kopija dizajna i stilovi
└── .claude/  agenti
```

`api/`, `web/`, `packages/*` i `aspire-apphost/` su jedan npm workspace:

- Paketi se instaliraju samo iz korena, komandom `npm install`. Ona pravi i build šema.
- Nov paket se upiše u `package.json` foldera koji ga koristi, pa se u korenu pokrene `npm install`. `npm install <paket> -w api` puca zbog greške u npm-u.
- Posle izmene u `packages/schemas` pokreni tamo `npm run build`, `npm run lint` i `npm test`. Bez build-a server i sajt vide staru šemu.
- U `packages/schemas` idu samo pravila za podatke koje sajt šalje. Tipove odgovora sajt dobija iz `openapi.json` (ADR 0017).

## Jezik

- Sa korisnikom se razgovara na srpskom, latinicom.
- Sve u kodu je na engleskom: imena promenljivih, funkcija, klasa, fajlova, tabela i kolona u bazi.
- Sve u git-u je na engleskom: commit poruke, imena grana, pull requestovi.
- Tekst koji korisnik vidi na sajtu je na srpskom, samo latinica. Adrese stranica takođe (`/strip/...`, `/pretraga`).

## Git

- Nikad ne radi merge u `main` i nikad ne push-uj direktno na `main`. Merge radi korisnik.
- Svaki feature se radi na svojoj grani (`feature/<name>`, npr. `feature/shelves`) i ide kroz pull request.
- Nikad `git push --force` i nikad `--no-verify`.
- Tajni podaci (`.env`, lozinke, ključevi) nikad ne idu u git; u repo ide samo `.env.example`.

## Principi

- **KISS:** najjednostavnije rešenje koje radi.
- **DRY:** isti kod se ne ponavlja; zajednički deo se izdvaja kad se zaista ponavlja, ne unapred.
- **YAGNI:** ne pravi ništa što nije u planu ni u specifikaciji feature-a.
- Komentari u kodu samo kad su zaista neophodni, i tada objašnjavaju zašto, ne šta.
- Nove biblioteke (npm paketi) se ne dodaju bez pitanja.
- Svaki nov ili izbačen paket i svaka veća tehnička promena dobija ADR u `docs/adr/`, u istom commit-u. Prihvaćen ADR se ne prepravlja; nova odluka je nov ADR.
- Pre pokretanja generatora proveri u privremenom folderu šta dodaje u projekat.

## Kako radimo: feature po feature

Ceo proces, sa kriterijumima kad je funkcija gotova: `docs/proces.md`. Ukratko:

1. **Specifikacija:** `docs/specs/<feature>.md`, napisana na osnovu plana, tehničkog dokumenta i dizajna. Korisnik je odobrava pre koda.
2. **Grana:** `feature/<name>`. Kad funkcija ima i server i sajt, svaki deo ima svoju granu i pull request: prvo `api/`, pa `web/`.
3. **Implementacija** u malim koracima, jedna stvar odjednom. Posle izmene pokreni lint i testove za deo koji menjaš; sve ostalo proverava CI.
4. **Pull request** sa kratkim opisom šta je urađeno i kako se proverava. Claude ga otvara (`gh`) kao nacrt već uz prvi push, da CI proverava svaki sledeći. Kad je kod gotov, ide jedan `/code-review` celog PR-a, a posle ispravki samo novih commit-a. Merge radi korisnik.

Ako nešto nije odlučeno u dokumentima ili specifikaciji, ne biraj sam: predloži rešenje sa razlogom i pitaj.

## Objašnjavanje

Korisnik uči programiranje. Svaku novu stvar (alat, fajl, pojam) objasni prostim rečima, kratko i sa malim primerom.

## Podaci i autorska prava

U primerima, test podacima i dizajnu koriste se samo izmišljeni stripovi, izdavači i ljudi. Nikad pravi likovi, korice ni naslovi.
