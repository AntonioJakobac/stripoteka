# 0018: Prijava preko `@nestjs/authentication`

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** @nestjs/authentication

## Problem

[ADR 0003](0003-sopstvena-prijava.md) je za prijavu izabrao Passport, a tehnički dokument argon2 za lozinke. Passport samo proverava ko je korisnik; sesije, kolačić i zaštitu od tuđih sajtova pisali bismo sami. U decembru 2026. izašao je Nestov paket koji sve to ima.

## Odluka

Koristimo `@nestjs/authentication`. Prijava ostaje naša, a korisnici i sesije su u našoj bazi.

- **Lozinke** šifruje scrypt, koji već postoji u Node-u.
- **Kolačić** nosi nasumičan ključ, a u bazi je samo njegov šifrovan oblik.
- **Sve adrese servera su zatvorene** osim onih označenih sa `@Public()`.

## Druge mogućnosti

- **Passport:** stariji i proveren, ali traži više našeg sigurnosnog koda i još paketa.
- **JWT umesto sesija:** odjava ne bi važila odmah. Objašnjeno u [lekciji](../lekcije/nalog-i-prijava.md).

## Posledice

- Paket je mlad (1.0.0), pa svako pravilo iz [specifikacije](../specs/nalog.md) ima svoj test. Pre svake nove verzije treba pročitati šta se promenilo.
- Pri odjavi paket prvo pošalje brisanje kolačića, pa tek onda briše sesiju. Ako brisanje sesije ne uspe, naš kontroler povlači brisanje kolačića, da korisnik ne misli da se odjavio.
- `@nestjs/*` paketi moraju da budu u istom `node_modules` folderu, inače se server ne pokreće. Zato su svi u korenu.
