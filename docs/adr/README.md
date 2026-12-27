# Odluke (ADR)

Jedan fajl je jedna tehnička odluka. Šta je ADR i kad se piše: [../lekcije/sta-je-adr.md](../lekcije/sta-je-adr.md).

| Broj | Odluka | Datum | Status |
| --- | --- | --- | --- |
| [0001](0001-jedan-repozitorijum.md) | Jedan repozitorijum za server i sajt | 2026-12-18 | prihvaćeno |
| [0002](0002-osnovne-tehnologije.md) | Next.js, NestJS, PostgreSQL i Prisma | 2026-12-18 | prihvaćeno |
| [0003](0003-sopstvena-prijava.md) | Sopstvena prijava, sesije u bazi | 2026-12-18 | paket zamenjen sa 0018 |
| [0004](0004-nestjs-bez-dodataka.md) | NestJS bez dodataka iz generatora | 2026-12-19 | prihvaćeno |
| [0005](0005-baza-u-dockeru.md) | Lokalna baza u Docker-u | 2026-12-19 | prihvaćeno |
| [0006](0006-prisma-7-sa-adapterom.md) | Prisma 7 sa adapterom za PostgreSQL | 2026-12-19 | prihvaćeno |
| [0007](0007-nextjs-najmanja-varijanta.md) | Next.js u najmanjoj varijanti | 2026-12-19 | prihvaćeno |
| [0008](0008-tailwind.md) | Tailwind za stilove | 2026-12-19 | prihvaćeno |
| [0009](0009-fontovi-u-projektu.md) | Fontovi se čuvaju u projektu | 2026-12-19 | prihvaćeno |
| [0010](0010-provere-na-githubu.md) | Automatske provere na GitHub-u i zaštita grane `main` | 2026-12-19 | prihvaćeno |
| [0011](0011-openapi-opis-servera.md) | Server sam opisuje svoje adrese (OpenAPI) | 2026-12-19 | prihvaćeno |
| [0012](0012-repository-sloj.md) | Upiti u bazu su u repository sloju | 2026-12-19 | prihvaćeno |
| [0013](0013-tipovi-iz-openapi-opisa.md) | Sajt pravi tipove iz opisa servera | 2026-12-19 | prihvaćeno |
| [0014](0014-playwright-testovi.md) | Sajt se testira u pravom browseru (Playwright) | 2026-12-19 | prihvaćeno |
| [0015](0015-axios-i-api-servisi.md) | Sajt zove server kroz API servise (axios) | 2026-12-19 | prihvaćeno |
| [0016](0016-gde-sajt-drzi-podatke.md) | Gde sajt drži podatke | 2026-12-19 | prihvaćeno |
| [0017](0017-zajednicke-zod-seme.md) | Pravila za forme su zajedničke zod šeme | 2026-12-19 | prihvaćeno |
| [0018](0018-nestjs-authentication.md) | Prijava preko `@nestjs/authentication` | 2026-12-19 | prihvaćeno |
| [0019](0019-ogranicenje-pokusaja.md) | Broj pokušaja ograničava `@nestjs/throttler` | 2026-12-19 | prihvaćeno |
| [0020](0020-browser-zove-server-preko-sajta.md) | Browser zove server preko sajta, kroz React Query | 2026-12-19 | prihvaćeno |
| [0021](0021-sharp-za-korice.md) | Slike korica obrađuje `sharp` | 2026-12-21 | prihvaćeno |
| [0022](0022-csv-parse-za-uvoz.md) | CSV fajlove za uvoz čita `csv-parse` | 2026-12-21 | prihvaćeno |
| [0023](0023-aspire-za-pokretanje.md) | Aspire pokreće bazu, server i sajt na računaru programera | 2026-12-23 | prihvaćeno |
| [0024](0024-pretraga-bez-pg-trgm.md) | Pretraga poredi sveden tekst i prašta jednu grešku po reči | 2026-12-23 | prihvaćeno |
| [0025](0025-stranica-pretrage-na-serveru.md) | Stranicu pretrage pravi server sajta | 2026-12-23 | prihvaćeno |
| [0026](0026-next-intl-za-tekstove.md) | Tekstovi sajta su u JSON fajlu, a čita ih next-intl | 2026-12-27 | prihvaćeno |

## Kako se dodaje nova odluka

1. Napravi fajl `docs/adr/<sledeći broj>-<kratko-ime>.md` sa delovima Problem, Odluka, Druge mogućnosti i Posledice.
2. Dodaj red u tabelu iznad.
3. Commituj ga zajedno sa izmenom koju opisuje.

Prihvaćena odluka se ne prepravlja. Kad je nova zameni, u staroj se menja samo status: `zamenjeno sa <broj>`.
