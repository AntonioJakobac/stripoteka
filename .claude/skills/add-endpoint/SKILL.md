---
name: add-endpoint
description: Koraci za dodavanje ili menjanje adrese na serveru (api/). Koristi ga kad treba nova GET, POST, PATCH ili DELETE adresa, ili nov modul u api/src/.
---

# Nova adresa na serveru

Pravila su u `api/CLAUDE.md`; ovde je samo redosled. Uzor za čitanje je `api/src/publishers/`, a za formu i grešku `api/src/auth/`.

1. **Specifikacija.** Nađi adresu u `docs/specs/<funkcija>.md`: šta prima, šta vraća, ko sme da je zove i koje greške ima. Ako nešto fali, pitaj pre koda.
2. **Baza**, ako se menja: `schema.prisma`, migracija, `npx prisma generate`. `migrate dev` traži odgovor na tastaturi kad ima upozorenje. Tada migraciju napravi ovako, i pročitaj SQL pre druge komande:
   ```
   npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script -o prisma/migrations/<vreme>_<ime>/migration.sql
   npx prisma migrate deploy
   ```
3. **Forma**, ako adresa prima podatke: zod šema u `packages/schemas/src/` sa kodovima grešaka, pa tamo build, lint i test.
4. **Kod**, ovim redom: `*.dto.ts` (šta se vraća), `*.repository.ts` (upit, sa `select` samo za potrebna polja), `*.service.ts` (pravila i greške), `*.controller.ts` (adresa). Nov modul dodaj u `app.module.ts`.
5. **Ko sme.** Bez oznake adresa traži prijavu. `@Public()` samo ako to kaže specifikacija. Kad se menja nečiji podatak, upit u bazi mora da sadrži i vlasnika, a ne samo id.
6. **Opis.** Na kontroleru navedi greške (`@ApiConflictResponse({ type: ApiErrorsDto })` i slično), pa pokreni `npm run openapi` u `api/` i `npm run api-types` u `web/`. CI odbija zastarele fajlove.
7. **Testovi.** E2e test u `api/test/`, ime počinje brojem pravila (`rule 12: ...`). Pored uspeha proveri: bez prijave, tuđi podatak, pogrešan unos i dva ista zahteva odjednom. Nova javna adresa se dodaje i u spisak javnih u testu koji prolazi kroz ceo `openapi.json`.
8. **Provera.** Format, lint, `npm test` i e2e testovi za taj modul. Sve ostalo pokreće CI.
