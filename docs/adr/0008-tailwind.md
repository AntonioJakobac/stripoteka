# 0008: Tailwind za stilove

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** tailwindcss i @tailwindcss/turbopack

## Problem

Treba izabrati kako se pišu stilovi na sajtu.

## Odluka

Tailwind CSS 4. Stil se piše kroz klase u samom HTML-u. Boje, fontovi, uglovi i senke iz `dizajn/stilovi.json` upisani su u `web/src/app/globals.css`, pa postoje kao klase (`bg-lamp`, `shadow-button`).

## Druge mogućnosti

- **CSS Modules:** ugrađeni su u Next.js i ne traže paket, ali je svaki stil u posebnom fajlu. Korisnik je izabrao Tailwind.

## Posledice

- Podrazumevane Tailwind boje su isključene: klasa kao `bg-red-500` ne radi, pa ne može slučajno da uđe boja van dizajna.
- Kad se promeni `dizajn/stilovi.json`, menja se i `globals.css`.
- Deo koji se ponavlja (npr. dugme) izdvaja se u React komponentu, da se isti spisak klasa ne kopira.
