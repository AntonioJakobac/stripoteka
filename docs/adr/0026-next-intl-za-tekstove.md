# 0026: Tekstovi sajta su u JSON fajlu, a čita ih next-intl

- **Datum:** 2026-12-27
- **Status:** prihvaćeno
- **Paketi:** next-intl (samo u `web/`)

## Problem

Tekstovi su bili upisani u komponente. Da bi se promenila jedna rečenica, morao je da se traži kod, a drugi jezik bi tražio izmenu skoro svakog fajla.

## Odluka

Svi tekstovi idu u `web/messages/sr.json`, a komponente ih čitaju paketom `next-intl`, po ključu: `t('empty')`.

- **Radi na oba mesta:** isti ključ čitaju i delovi koje pravi server i delovi koji rade u browseru.
- **Oblici uz broj** (1 broj, 2 broja, 5 brojeva) su u samom tekstu, u formatu ICU, koji koriste i drugi alati za prevođenje.
- **Provera pri build-u:** ključ koji ne postoji i podatak koji fali u rečenici su greške. Za podatke paket pravi `messages/sr.d.json.ts`, koji nije u git-u.
- **Jezik je jedan**, upisan u `web/src/i18n/request.ts`. Browser i kolačići ga ne menjaju.
- **Jedan fajl za ceo sajt.** Browser uz stranicu dobije sve tekstove. Posle prvog dela (javni sajt i poruke o greškama) to je 3,8 KB u sažetom obliku, a granica je 15 KB.

## Druge mogućnosti

- **Svoja funkcija i JSON fajl:** bez paketa, ali bismo sami pisali oblike uz broj, linkove usred rečenice i proveru ključeva.
- **`react-i18next`:** najrašireniji, ali za delove koje pravi server traži dosta svog podešavanja.
- **Ugrađeno u Next.js:** Next ima samo uputstvo za adrese po jeziku i učitavanje JSON fajla, bez oblika uz broj.

## Posledice

- Novi tekst se dodaje u `sr.json`, pa tek onda u komponentu.
- Provera podataka u rečenici je u paketu označena kao eksperimentalna. Ako nestane, ostaje provera ključeva.
- Drugi jezik je nov JSON fajl, ali i posebna odluka: gde se bira i da li je u adresi.
- Paket sa sobom povlači još oko 25 malih paketa. Većina služi samo pri build-u.
