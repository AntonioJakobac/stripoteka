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

## Kad sajt ne krene

Ako `api` stoji na `Unhealthy`, a `web` čeka, verovatno bazi fale tabele. To se desi na novom računaru, posle brisanja baze, ili kad sa GitHub-a stigne nova migracija. Dok Aspire radi, u drugom terminalu, u folderu `api/`, pokreni:

```
npx prisma migrate deploy
```

Ako stripovi postoje, a pretraga ih ne nalazi, u folderu `api/` pokreni i `npm run search-text`. Ta komanda popunjava tekst po kom se traži.

Na novom računaru pre prvog `aspire run` treba još i:

1. u glavnom folderu `npm install`
2. u folderu `api/` napraviti `.env` od `.env.example`, pa `npx prisma generate`

Aspire namerno ne menja tabele sam, da se baza ne bi promenila a da to ne primetiš.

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
