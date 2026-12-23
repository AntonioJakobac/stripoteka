# Aspire: jedna komanda za ceo projekat

**Aspire** je alat koji na tvom računaru pokreće sve delove projekta i pokazuje ih na jednoj stranici.

## Koji problem rešava

Stripoteka ima tri dela: bazu, server i sajt. Bez Aspire-a otvaraš tri terminala i paziš na redosled. Sa njim kucaš jednu komandu.

## Kako se koristi

Pokreni Docker Desktop, pa u glavnom folderu projekta:

```
aspire run
```

U terminalu se pojavi adresa Aspire stranice (**dashboard**). Otvori je celu, zajedno sa delom `?t=...`, jer je to ključ za ulazak.

- **Resources:** spisak delova. `Running` znači da radi, a `Healthy` da i odgovara kako treba.
- **Console:** ispis svakog dela. Kad nešto ne radi, prvo gledaj ovde.
- **Dugmad pored dela:** zaustavi, pokreni, pokreni ponovo.

Redovi `api-installer` i `web-installer` stoje na `NotStarted`. To je u redu: pakete instaliramo sami, sa `npm install`.

Sve se gasi sa `Ctrl+C`. Gasi se i baza, ali podaci ostaju.

## Gde piše šta se pokreće

U `aspire-apphost/apphost.mts`. Ovo je deo za server:

```ts
const api = await builder
  .addJavaScriptApp('api', '../api', { runScriptName: 'start:dev' })
  .withHttpHealthCheck({ path: '/series' })
  .waitForStart(db);
```

- `addJavaScriptApp`: u folderu `api` pokreni `npm run start:dev`.
- `withHttpHealthCheck`: server je zdrav kad `/series` odgovori bez greške.
- `waitForStart(db)`: kreni tek kad je baza pokrenuta.

Sajt ima `waitFor(api)`, pa čeka da server bude zdrav.

## Kad Aspire nije potreban

Za testove servera dovoljna je baza: `docker compose up -d` u folderu `api/`. Sve stare komande rade kao i pre.

Zašto smo ga izabrali piše u [ADR 0023](../adr/0023-aspire-za-pokretanje.md).
