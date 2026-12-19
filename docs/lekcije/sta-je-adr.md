# Šta je ADR i zašto ga pišemo

**ADR** (Architecture Decision Record) je kratka beleška o jednoj tehničkoj odluci: šta smo izabrali, zašto, i šta smo time dobili ili izgubili. Svaka odluka je jedan mali fajl u `docs/adr/`.

## Koji problem rešava

Kod pokazuje **šta** postoji, ali ne i **zašto**. Primer iz našeg projekta: u `web/src/app/fonts/` stoje fajlovi sa fontovima. Za šest meseci neko (ti, ja ili nov član tima) može da pomisli: „Next.js ume sam da skine fontove sa Google-a, što ovo stoji ovde?“ i da ih obriše. Onda se vrati greška koju smo već jednom rešili.

ADR `0009` odgovara na to pitanje za jedan minut čitanja.

## Zašto je dobro

- **Ne raspravljamo dvaput o istom.** Razlog je zapisan, zajedno sa mogućnostima koje smo odbacili.
- **Vidi se istorija.** Po brojevima i datumima pratiš kako je projekat rastao i kad je koji paket došao.
- **Lakše se menja mišljenje.** Ako razlog iz beleške više ne važi, znaš da je vreme za novu odluku.
- **Claude i agenti imaju kontekst.** Novi razgovor ne pamti prethodni, ali može da pročita ADR.
- **Svaki paket ima opravdanje.** Ako ne umemo da napišemo zašto nam treba, verovatno nam ne treba.

## Kad se piše, a kad ne

| Pišemo ADR | Ne pišemo ADR |
| --- | --- |
| Dodajemo ili izbacujemo paket | Dižemo paket na novu manju verziju |
| Menjamo jedan alat drugim | Ispravljamo grešku |
| Menjamo način na koji delovi rade zajedno | Dodajemo stranicu ili polje po specifikaciji |
| Biramo hosting ili spoljni servis | Menjamo tekst ili boju |

Kratko pitanje za proveru: *hoće li neko kasnije pitati „zašto baš ovako“?* Ako hoće, piše se ADR.

## Kako izgleda

```
# 0010: Naslov odluke

- **Datum:** 2026-12-19
- **Status:** prihvaćeno
- **Paketi:** ime-paketa (ili „nema“)

## Problem
Šta nam treba ili šta ne radi.

## Odluka
Šta smo izabrali i zašto.

## Druge mogućnosti
Šta smo odbacili i zašto.

## Posledice
Šta dobijamo, a na šta moramo da pazimo.
```

## Najvažnije pravilo: stara beleška se ne prepravlja

Kad promenimo mišljenje, pišemo **novi** ADR, a u starom menjamo samo status. Primer: ako jednog dana Tailwind zamenimo nečim drugim, to bi bio, recimo, `0025`, a u `0008` bi pisalo:

```
- **Status:** zamenjeno sa 0025
```

Isto pravilo važi i za migracije baze: istorija se dopisuje, ne menja.

## Po čemu se razlikuje od ostalih dokumenata

| Dokument | Na koje pitanje odgovara |
| --- | --- |
| `docs/plan.md` | Šta pravimo i za koga |
| `docs/tehnicki.md` | Kako je projekat sada napravljen |
| `docs/adr/` | Zašto je tako, i kad je odlučeno |
| `docs/specs/` | Kako tačno treba da radi jedna funkcija |
| `docs/lekcije/` | Objašnjenja za učenje |
