# 0021: Slike korica obrađuje `sharp`

- **Datum:** 2026-12-21
- **Status:** prihvaćeno
- **Paketi:** sharp

## Problem

Urednik otpremi jednu veliku sliku, a sajtu trebaju tri manje, u formatu WebP. Node.js sam ne ume da čita ni smanjuje slike.

## Odluka

Server koristi `sharp`. Slika se obrađuje odmah pri otpremanju, a original se ne čuva. Od svih formata koje `sharp` zna uključeni su samo JPG, PNG i WebP, jer su čitači retkih formata česta meta zlonamernih fajlova.

Fajl prima `multer`, koji već dolazi uz `@nestjs/platform-express`, pa za to ne treba nov paket.

## Druge mogućnosti

- **`next/image`:** pravi manje slike tek kad ih neko otvori i pamti ih satima, pa bi se korica videla i kad joj oduzmemo dozvolu.
- **Biblioteke pisane samo u JavaScript-u (npr. Jimp):** nema delova za svaki sistem posebno, ali su mnogo sporije na velikim slikama.
- **Spoljni servis za slike:** manje posla za server, ali još jedan nalog i trošak dok sajt još nije javan.

## Posledice

- `sharp` ima poseban deo za svaki operativni sistem. `npm install` ga sam izabere, a server mora da radi na sistemu koji `sharp` podržava.
- Velika slika zauzme mnogo memorije, pa se obrađuju jedna po jedna.
- Ako poželimo sliku širu od 1200 px, korice moraju da se otpreme ponovo.
