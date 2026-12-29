# web: sajt Stripoteke

Next.js 16 sajt (App Router). Opšta pravila su u `../CLAUDE.md`, a spisak stranica i njihovih adresa u `../docs/tehnicki.md`.

## Komande

Pokreću se iz foldera `web/`:

- `npm run dev`: pokreće sajt na http://localhost:3001. Podatke uzima sa servera, pa mora da radi i `npm run start:dev` u `api/`
- `npm run build`: build, proverava i tipove
- `npm run lint`: lint (oxlint)
- `npm run format`: formatiranje (Prettier)
- `npm run test:e2e`: build i Playwright testovi. Sami pokreću server i sajt; mora da radi Docker sa bazom, a u `api/` da postoji `.env`
- `npm run api-types`: pravi `src/lib/api-types.ts` od `../api/openapi.json`. Pokreni kad se server promeni; CI odbija zastareo fajl

Posle izmene pokreni lint i testove za deo koji menjaš, npr. `npm run test:e2e -- header.spec.ts`. Sve testove pokreće CI.

## Next.js 16

- Verzija je verovatno novija od onoga što znaš. Pre pisanja koda pogledaj uputstvo u `../node_modules/next/dist/docs/`.
- `agentRules` i `agentUpgrade` u `next.config.ts` ostaju isključeni, inače `next dev` pravi svoj `AGENTS.md`.

## Raspored

- `src/app/`: stranice. Svaka stranica sama uzima svoje podatke i ima svoj naslov i opis. Veći delovi stranice su u komponentama.
- `src/app/@header/`: zaglavlje. Nije samo u `layout.tsx` jer Next njega napravi jednom, a `@header` pri svakom prelasku na drugu stranicu, pa zaglavlje uvek zna ko je prijavljen. `/pretraga` ima svoje zaglavlje, bez polja za pretragu.
- `src/components/`: delovi koje koristi više stranica. Delovi jedne stranice su u podfolderu, npr. `components/series/`.
- `src/services/http/`: jedino mesto koje zove server, na adresi `API_URL`. Po jedan servis za svaki deo servera, npr. `series.ts`; svi nasleđuju `ApiBase` i vraćaju `ApiError` kad poziv ne uspe. Axios se koristi samo u `api-base.ts`.
- `src/lib/page-data.ts`: način na koji stranica zove servis. `pageDataBySlug` je za stranice koje možda ne postoje: kad server vrati 404, prikazuje se „Nema te stranice“. `pageData` je za stranice koje uvek postoje, kao početna. Sve ostale greške prikazuju „Nešto je puklo“.
- `src/lib/visitor.ts`: `getVisitor()` kaže ko gleda stranicu: prijavljen korisnik, `guest` ili `unknown`, kad server nije odgovorio. Na `unknown` stranica ne tvrdi ništa.
- `src/lib/known-shelves.ts`: police prijavljenog korisnika za stranicu stripa ili serijala. Vraća `undefined` za posetioca i kad server ne odgovori jasno; tada stranica ne crta dugmad. Rezultat ide u hookove iz `use-shelves.ts`, koji pamte i ono što je korisnik kliknuo. Tako i stranica otvorena dugmetom „nazad“, koju Next vraća onakvu kakva je bila, pokazuje novo stanje.
- `src/lib/known-ratings.ts`: isto za svoju ocenu i utisak (`ownRatingOf`), i utisci drugih (`reviewsOf`). Izmene pamti `use-ratings.ts` po priči (`workId`), jer izdanja iste priče dele ocenu. Dugmad za ocenu i forma za utisak dele jedno čekanje.
- `src/lib/profile-path.ts`: adrese polica na profilu (`/korisnik/<adresa>?polica=zelim&strana=2`). Profil i početnu crta samo server; kad su stariji od police ili ocene koju je korisnik promenio, `RefreshAfterChange` ih ponovo učita.
- `src/lib/own-shelf.ts`: polica „Imam“ prijavljenog korisnika za početnu. Vraća `undefined` za posetioca i kad server ne odgovori jasno; ostatak početne tada radi.
- `src/lib/require-editor.ts`: svaka stranica pod `/admin` prvo zove `requireEditor(adresa)`. Posetioca šalje na prijavu, običnog korisnika na početnu, a uredniku vraća kolačić za pozive servera. Stranica za izmenu podatke uzima kroz `recordForEditor`, koji to radi sam, a za nepostojeći id prikazuje „Nema te stranice“. Provera nije u `admin/layout.tsx` jer se on ne pokreće ponovo pri prelasku na drugu stranicu.
- `src/lib/sign-in-path.ts`: link na prijavu i provera kuda se posle nje vraća. Adresu iz `?nazad=` uvek propusti kroz `safeBackPath`.
- `src/proxy.ts`: radi pre svake stranice. Pozive browsera na `/api/...` prosleđuje serveru, a neispravne adrese, npr. `/strip/100%`, šalje na „Nema te stranice“.
- `src/lib/search-query.ts`: sređuje upit i pravi adrese strana (`?q=…&strana=2`) za `/pretraga` i `/admin`. Redosled rezultata (`&poredaj=ocena`) je u `src/lib/search-sort.ts`.
- `messages/sr.json`: svi tekstovi sajta (pravila su ispod, u delu Tekst).
- `tests/`: Playwright testovi. Ime testa počinje brojem pravila iz specifikacije. Nalog napravljen u testu ima email sa prefiksom `TEST_EMAIL_PREFIX` i briše se na kraju. Testovi koji dodaju zapise u katalog su u `admin-*.spec.ts` i rade tek posle svih ostalih; samo njih pokreće `npm run test:e2e -- admin-lists.spec.ts --no-deps`.
- Stranica ne sme da dobije `loading.tsx` ako može da vrati 404: tada Next pošalje 200 pre nego što sazna da stranice nema.

## Podaci, forme i stanje

Razlozi su u `../docs/adr/0016-gde-sajt-drzi-podatke.md`. Folderi i paketi se dodaju kad prvi put zatrebaju.

- Javne stranice kataloga i `/pretraga` (ADR 0025) zovu servis na serveru, kroz `pageData` ili `pageDataBySlug`.
- Podaci koje korisnik menja (police, ocene) ili traži unutar forme idu kroz React Query hookove u `src/hooks/queries/`.
- Svaka forma ima svoj hook u `src/hooks/forms/`, napravljen od zajedničkog `use-form.ts` i zod šeme iz `@stripoteka/schemas`. Komponenta samo crta, a polja su `FormField`, `TextAreaField`, `SelectField` i `CheckboxField`. Forme u admin delu koriste `use-record-form.ts`, koji čuva zapis i otvara njegov spisak. Ime polja je ista putanja koju server šalje u grešci, npr. `series.publisher.name` ili `authors.2.name`. Forma za strip ima uslovna polja i redove, pa su njen početni sadržaj i prevod u oblik za server u `src/lib/edition-values.ts`.
- Korica ima svoju formu na istoj stranici, `use-cover-form.ts`. Čuva se odvojeno, pa `EditEdition` zna da li je korica menjana i dok nije sačuvana, ne pušta čuvanje stripa.
- Greška je kod; tekst za nju je u `sr.json`, pod `Errors`, a čita ga `useErrorTexts()`. Gde isti kod traži drugi tekst, on je pod `ErrorsFor`. Novi kod sa servera mora da dobije tekst, inače forma kaže „Nešto je puklo“.
- Posle prijave i odjave stranica se učita ponovo (`window.location`), da ništa na njoj ne ostane od prethodnog korisnika.
- Forma proverava unos dok korisnik kuca (najmanja i najveća dužina, dozvoljeni znakovi), a greška piše ispod polja. Polje koje nije dirano nema grešku, a za email greška čeka izlazak iz polja. Dugme za slanje ili nastavak je isključeno dok unos nije ispravan i dok se forma šalje.
- Stanje ekrana koje deli više komponenti ide u Redux Toolkit slice, u `src/store/`. Podaci sa servera ne idu u Redux.
- Jedan fajl ima jednu ulogu. Kad naraste, deli se.

## Stilovi

- Stilovi se pišu kroz Tailwind klase. Boje, fontovi, uglovi i senke su u `src/app/globals.css`, prema `../dizajn/stilovi.json`.
- Podrazumevane Tailwind boje su isključene. Boja koje nema u dizajnu se ne dodaje bez pitanja.
- Korice i kadrovi stripa imaju oštre uglove, a dugmad i polja `rounded-control`. Linije su 1 px (`border-line`, a za polja `border-field`).
- Klase za dugmad su u `src/components/button-class.ts`. Žuta (`lamp`) je samo za ocene, a crvena (`red`) samo za greške i brisanje.
- Korica se crta samo kroz `Cover`, koji sam stavi praznu koricu kad slike nema ili ne može da se učita. `next/image` se za korice ne koristi, jer pamti kopije i kad izgubimo dozvolu.
- Pitanje pre brisanja je `Question`, a dugme koje pita pa briše kao urednik je `ConfirmedRemoval`. Sam uzima fokus, a kad se zatvori, komponenta koja ga je otvorila vraća fokus.
- Najmanja visina dugmeta je 44 px.
- Izgled ekrana je u `../dizajn/prototip/`.

## Tekst

Tekst na sajtu i adrese stranica su na srpskom, latinicom. Imena u kodu su na engleskom.

Tekst koji neko vidi ili čuje ne piše se u komponenti, nego u `messages/sr.json` (ADR 0026). Lint (`react/jsx-no-literals`) javlja grešku za tekst između oznaka i u atributima `placeholder`, `label`, `aria-label`, `alt` i `title`. Tekst u konstantama i u `src/lib/` lint ne vidi, pa na njega pazi sam. Šta sme da ostane u kodu piše u pravilu 2 u `../docs/specs/lokalizacija.md`, a dozvoljeni znakovi su u `.oxlintrc.json`.

- U `async` komponenti: `const t = await getTranslations('Series')`, u ostalima: `const t = useTranslations('Series')`. Zatim `t('empty')`.
- Ključ je na engleskom, grupisan po delu sajta. Tekst koji više delova koristi u istom značenju je u `Common`.
- Rečenica je cela, a podatak u njoj ima ime: `"Nema stripa za „{search}“."`. Link usred rečenice je oznaka, `<link>…</link>`, i crta se sa `t.rich`.
- Broj se piše `{count, number, ::group-off}`, jer bi `#` dao „1.000“. Oblici uz njega: `{count, plural, one {broj} few {broja} other {brojeva}}`.
- Tekstovi vrste zapisa u admin delu (naslov spiska, „Sačuvaj izdavača“) su pod `Records.<id>`, gde je `id` iz `src/lib/admin-records.ts`. Naslov kartice u browseru pravi `adminTitle`.
- Build javlja grešku za ključ koji ne postoji i za podatak koji fali.
