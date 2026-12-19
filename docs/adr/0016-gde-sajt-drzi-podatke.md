# 0016: Gde sajt drži podatke

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** React Query (`@tanstack/react-query`) i Redux Toolkit, dodaju se kad prvi put zatrebaju

## Problem

Dolaze funkcije u kojima korisnik nešto menja: prijava, police, ocene. Treba unapred odrediti gde stoje pozivi servera, forme i zajedničko stanje, da se ne nagomilaju u komponentama.

## Odluka

| Šta | Gde |
| --- | --- |
| Javne stranice kataloga | stranica se pravi na serveru i zove servis kroz `pageData` |
| Podaci koje korisnik menja ili traži (police, ocene, pretraga) | React Query hookovi u `src/hooks/queries/` |
| Forme | po jedan hook za svaku formu u `src/hooks/forms/`: polja, greške i slanje |
| Stanje ekrana koje deli više komponenti | Redux Toolkit slice-ovi u `src/store/` |

Podaci sa servera ne idu u Redux, jer ih već čuva React Query.

## Druge mogućnosti

- **React Query i za katalog:** Google i tačan 404 traže da se stranica svejedno napravi na serveru, pa bi za isti rezultat trebalo više koda.
- **Svi podaci u Redux-u:** učitavanje, greške i osvežavanje posle izmene morali bismo sami da pišemo.

## Posledice

- Komponente samo crtaju; pozivi i pravila formi su u hookovima.
- Isti servis koriste i stranice i hookovi.
- Browser ne zna adresu servera. Uz prvi hook treba podesiti da Next prosleđuje zahteve sa `/api/...` na server.
