# 0020: Browser zove server preko sajta, kroz React Query

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** `@tanstack/react-query` (`web/`)

## Problem

Do sada je samo sajt zvao server. Prijava, registracija i odjava kreću iz browsera, koji ne zna adresu servera, a kolačić sesije mora da važi za adresu sajta.

## Odluka

Browser zove `/api/...` na adresi sajta, a `web/src/proxy.ts` prosleđuje zahtev serveru. Pozivi iz browsera idu kroz React Query hookove u `src/hooks/queries/`, kao što je dogovoreno u 0016.

## Druge mogućnosti

- **Browser zove server direktno:** server bi morao da dozvoli zahteve sa druge adrese, a kolačić bi bio podešen slabije.
- **`rewrites` u `next.config.ts`:** isti rezultat, ali se adresa servera tada upisuje pri build-u, pa isti build ne bi mogao da radi i u testu i na hostingu.
- **Server Actions u Next-u:** forma bi zvala sajt, a sajt server. To je još jedan sloj, a kolačić bismo morali ručno da prenosimo.

## Posledice

- Browser vidi samo jednu adresu, pa je kolačić vezan za nju.
- Sve adrese servera su dostupne kroz `/api/...`. Zato pravila o pristupu uvek proverava server, nikad samo sajt.
- React Query je podešen da formu pošalje i kad browser misli da nema interneta. Inače bi čekala bez poruke.
