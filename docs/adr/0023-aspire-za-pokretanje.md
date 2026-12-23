# 0023: Aspire pokreće bazu, server i sajt na računaru programera

- **Datum:** 2026-12-23
- **Status:** prihvaćeno
- **Paketi:** tsx, vscode-jsonrpc (samo u `aspire-apphost/`); uz njih Aspire CLI, koji se instalira na računar

## Problem

Za rad na sajtu treba pokrenuti tri stvari, svaku posebno i pravim redom: bazu, server, pa sajt. Ispisi su u tri terminala, pa se teško vidi šta je palo.

## Odluka

Komanda `aspire run` pokreće sve tri i otvara stranicu sa stanjem, ispisima i dugmadima za restart. Šta se pokreće i kojim redom piše u `aspire-apphost/apphost.mts`, u TypeScript-u.

- **Baza** je ista ona iz `api/docker-compose.yml`. Aspire samo pokreće `docker compose up db`, pa podaci, lozinka i port ostaju isti i kad se Aspire ne koristi.
- **Server i sajt** se pokreću svojim postojećim komandama (`start:dev` i `dev`), na portovima 3000 i 3001. Njihov kod se ne menja.
- **Stranica Aspire-a** radi preko `http`, samo na ovom računaru, pa ne mora da se instalira sertifikat.
- Iz šablona su izbačeni `eslint`, `typescript-eslint` i `nodemon`, jer projekat koristi `oxlint`.

## Druge mogućnosti

- **Aspire pravi svoju bazu (`addPostgres`):** ima više mogućnosti na Aspire stranici, ali bi dve baze mogle da rade nad istim podacima i da ih oštete.
- **Baza ostaje sa strane:** jednostavnije, ali onda jedna komanda ne pokreće sve.
- **Sve u Docker Compose-u:** bez novog alata, ali bi server i sajt u razvoju radili u kontejnerima, sporije na Windows-u, i ne bi bilo stranice za praćenje.
- **`concurrently`:** mali npm paket koji pokreće više komandi, ali meša ispise i nema stranicu za praćenje.

## Posledice

- Kad se Aspire ugasi, gasi se i baza. Za testove bez Aspire-a baza se pokreće kao i do sada, sa `docker compose up -d` u `api/`.
- Aspire ne mora da se koristi: stare komande rade isto. CI ga ne koristi.
- Verzija Aspire-a piše u `aspire.config.json`, a `aspire update` je menja.
- Put zahteva kroz server i bazu još se ne vidi. Za to treba OpenTelemetry, što je posebna odluka.
- Praćenje javnog sajta ovim nije rešeno.
