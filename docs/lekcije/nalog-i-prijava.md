# Nalog i prijava: kako sajt zna ko si

Ovaj dokument objašnjava sve što se pominje u specifikaciji [Nalog](../specs/nalog.md): kako prijava radi, zašto ne koristimo JWT, čemu služi koji paket i šta znači zajednički folder `packages/`. Primeri su iz našeg projekta, a delovi koda su skraćeni.

Kratko, pre detalja:

| Pojam | Šta je | Naš izbor |
| --- | --- | --- |
| **Sesija** | Zapis u bazi: „ovaj browser je prijavljen kao Jelena“ | da |
| **JWT** | Potpisana potvrda koju nosi korisnik, bez zapisa u bazi | ne |
| **`@nestjs/authentication`** | Nestov paket za sesije i lozinke | da, umesto Passport-a |
| **`@nestjs/throttler`** | Ograničava broj pokušaja | da |
| **zod** | Pravila za podatke sa forme, napisana kao kod | da, umesto `class-validator`-a |
| **`packages/`** | Kod koji dele server i sajt | da, samo za pravila formi |
| **React Query** | Šalje zahteve iz browsera i pamti odgovore | da |

---

## 1. Ceo put jedne prijave

HTTP nema pamćenje: svaki zahtev je za server nov i nepoznat. Prijava rešava baš to. Evo šta se dešava kad Jelena upiše email i lozinku:

```
Browser                 POST /api/auth/sign-in   { email, password }
   ▼
Next.js (proxy.ts)      prosledi zahtev serveru
   ▼
NestJS                  1. da li je bilo previše pokušaja?
                        2. da li su polja popunjena?
                        3. nađi nalog i proveri lozinku
                        4. napravi sesiju u bazi
   ▼
Browser                 dobije kolačić i čuva ga
```

Posle toga browser sam šalje kolačić uz svaki zahtev:

```
Browser                 GET /api/me   + kolačić
   ▼
NestJS                  nađe sesiju u bazi → „to je Jelena“
   ▼
Browser                 { "shelfName": "Jelena", "slug": "jelena" }
```

---

## 2. Sesija i kolačić

**Kao garderoba u pozorištu.** Predaš kaput i dobiješ broj. Broj sam po sebi ne znači ništa; važan je spisak koji garderober drži kod sebe. Kad izgubiš broj, on ga precrta i više ne važi.

- **Broj** je ključ sesije: dugačak nasumičan tekst u kolačiću.
- **Spisak** je tabela `Session` u našoj bazi.

| Ključ (šifrovan) | Korisnik | Ističe |
| --- | --- | --- |
| `9f2c…` | Jelena | 18. mart |
| `b71e…` | Damir | 2. februar |

**Kolačić** je mali tekst koji server da browseru, a browser ga posle sam vraća. Naš ima tri zaštite:

| Oznaka | Šta znači |
| --- | --- |
| `HttpOnly` | JavaScript na stranici ne može da ga pročita, pa ni tuđ kod koji bi se nekako ubacio |
| `Secure` | šalje se samo kroz šifrovanu vezu (https) |
| `SameSite=Lax` | ne šalje se kad tuđ sajt pošalje formu na naš |

**Odjava** briše red iz tabele. Isti kolačić posle toga ne vredi ništa.

---

## 3. Da li je ovo JWT? Nije

### Šta je JWT

JWT (izgovara se „džot“) je potpisana potvrda. Na njoj piše ko si i do kada važi, a server je potpiše svojom tajnom. Izgleda ovako, tri dela odvojena tačkom:

```
eyJhbGciOi…  .  eyJ1c2VyIjoiamVsZW5hIn0  .  K8s1x…
zaglavlje       podaci: { "user": "jelena" }  potpis
```

Server ne traži ništa u bazi. Samo proveri potpis: ako je njegov, veruje onome što piše.

**Kao karta za koncert.** Redar ne zove organizatora, nego pogleda da li je karta prava. To je brzo, ali ima manu: kad je karta ukradena, i dalje važi dok koncert ne prođe.

Dve česte zablude:

- JWT **nije šifrovan**. Svako ko ga ima može da pročita podatke; potpis samo sprečava da ih promeni.
- JWT **nije sam po sebi sigurniji** od sesije. Rešava drugi problem.

### Poređenje

| | Sesija | JWT |
| --- | --- | --- |
| Gde piše ko si | u našoj bazi | u samoj potvrdi |
| Upit u bazu za svaki zahtev | da, jedan mali | ne mora |
| Odjava | odmah | potvrda važi dok ne istekne |
| Izbacivanje ukradenog naloga | obrišeš red | teško, bez dodatnog spiska u bazi |
| Kad je odličan | jedan server i jedna baza, kao kod nas | mnogo servera koji nemaju istu bazu |

### Zašto smo izabrali sesiju

1. Pravilo 12 kaže da stari kolačić posle odjave ne radi. Sa sesijom je to jedno brisanje.
2. Imamo jedan server i jednu bazu, pa nam glavna prednost JWT-a ne treba.
3. Sajtovi sa JWT-om obično dodaju i drugu potvrdu, koja se čuva u bazi da bi mogla da se poništi. Tada opet imaju sesiju, samo sa više koda.

**A aplikacija za telefon?** Ni njoj JWT nije obavezan. Ako se tada pokaže da nam treba, `@nestjs/authentication` ume da izdaje i takve potvrde, pa ne menjamo paket.

---

## 4. Kako se čuva lozinka

Lozinku **nikad ne čuvamo**. Čuvamo njen otisak (hash): rezultat računa koji ide samo u jednom smeru.

```
"moja lozinka"  ──scrypt──▶  $scrypt$ln=17,r=8,p=1$…
                ◀── ne može nazad
```

Pri prijavi se od upisane lozinke ponovo napravi otisak i uporedi sa onim u bazi. Ako neko ukrade bazu, nema lozinke, samo otiske.

- **scrypt** je namerno spor i troši mnogo memorije. Tebi to znači delić sekunde, a napadaču koji proba milijarde lozinki znači godine.
- **argon2** radi na isti način i bio je naš raniji izbor. Oba su preporučena. scrypt već postoji u Node-u i koristi ga `@nestjs/authentication`, pa nam ne treba poseban paket.

---

## 5. Paket za prijavu: `@nestjs/authentication` ili Passport

| | `@nestjs/authentication` | Passport |
| --- | --- | --- |
| Šta radi | sesije, lozinke, kolačić, zaštita od tuđih sajtova; kasnije nova lozinka i Google | samo proverava ko si; ostalo pišemo sami ili uz druge pakete |
| Ko ga pravi | Nest tim | posebna zajednica, uz Nestov dodatak |
| Koliko je star | 1.0.0 je izašla 4. decembra 2026. | više od deset godina |
| Sigurnosni kod koji pišemo sami | malo | više |

**Izabrali smo** `@nestjs/authentication`. U sigurnosnom kodu se lako napravi greška koju niko ne primeti, pa je bolje da ga pišemo što manje.

**Rizik:** paket je mlad i može da ima greške ili da se menja. Branimo se tako što svako pravilo iz specifikacije ima svoj test, a korisnici i sesije su u našoj bazi, pa paket može da se zameni.

Uz njega dolazi i dobra navika: **sve adrese servera su zatvorene**, osim onih koje označimo kao javne.

```ts
@Public()            // katalog vide svi
@Controller('series')
export class SeriesController {}
```

Ako zaboraviš oznaku, adresa ostane zaključana. To se odmah primeti, a obrnuta greška (otključana adresa) ne.

---

## 6. Ograničenje pokušaja: `@nestjs/throttler`

Bez ograničenja, program može da proba hiljade lozinki u minuti. Ovaj paket broji zahteve i posle petog kaže „dosta“ (greška 429).

Broji po **paru email i adresa posetioca** (IP adresa, kao kućna adresa na internetu). Zašto ne samo po emailu? Tada bi neko mogao namerno da promaši Jeleninu lozinku pet puta i da joj zaključa nalog.

Kod nas postoji jedna začkoljica: svi zahtevi stižu kroz naš sajt, pa bi server mislio da su svi posetioci ista osoba. Zato sajt uz zahtev šalje i adresu posetioca.

---

## 7. Provera podataka: `class-validator` ili zod

Server nikad ne veruje onome što mu stigne, jer zahtev može da pošalje i program, bez našeg sajta. Zato svako polje mora da se proveri.

**`class-validator`** piše pravila kao oznake iznad polja klase. Radi samo na serveru i traži dva paketa.

```ts
export class SignUpDto {
  @IsString() @Length(3, 30)
  shelfName: string;
}
```

**zod** piše pravila kao običan objekat, koji zovemo **šema**. Radi i na serveru i u browseru, i to je jedan paket.

```ts
export const signUpSchema = z.object({
  shelfName: z.string().trim().min(3, 'SHELF_NAME_LENGTH').max(30, 'SHELF_NAME_LENGTH'),
  password: z.string().min(8, 'PASSWORD_LENGTH').max(128, 'PASSWORD_LENGTH'),
});

export type SignUp = z.infer<typeof signUpSchema>;   // { shelfName: string; password: string }
```

Poslednji red je najlepši deo: TypeScript tip nastaje iz pravila, pa se ne piše dvaput.

**Izabrali smo** zod. Nest 12 ga podržava bez dodatnih paketa. Provera se jednom uključi za ceo server, a onda svaka adresa kaže koju šemu koristi:

```ts
// main.ts
app.useGlobalPipes(new StandardSchemaValidationPipe());

// kontroler
@Post('sign-up')
signUp(@Body({ schema: signUpSchema }) body: SignUp) {}
```

Oba dela su obavezna. Bez prvog reda Nest šemu samo zapamti, a ne proveri ništa, pa bi i neispravni podaci prošli.

Mana je što stranica sa formom postaje veća, u našoj probi za oko 30 KB.

---

## 8. Folder `packages/`: kod koji dele server i sajt

### Koji problem rešava

Pravilo „ime ima od 3 do 30 znakova“ treba na dva mesta:

- **sajtu**, da odmah pokaže grešku, bez čekanja servera;
- **serveru**, jer samo on stvarno štiti podatke.

Ako ga napišemo dvaput, jednog dana će neko promeniti samo jedno. Zato stoji na jednom mestu:

```
stripoteka/
├── packages/
│   └── schemas/        zod šeme za forme
├── api/                uvozi ih za proveru zahteva
└── web/                uvozi ih za proveru forme
```

```ts
import { signUpSchema } from '@stripoteka/schemas';   // ista linija u api/ i u web/
```

Ovo omogućavaju **npm workspaces**: jedan `package.json` u korenu kaže npm-u da su `api`, `web` i `packages/*` delovi istog projekta, pa mogu da uvoze jedan drugog.

### Šta ide unutra, a šta ne

| Šta | Gde | Zašto |
| --- | --- | --- |
| Pravila za ono što **sajt šalje** (forme) | `packages/schemas` | treba i sajtu i serveru |
| Oblik onoga što **server vraća** | ostaje u `api/` | sajt te tipove već dobija iz `openapi.json` |
| „To ime je zauzeto“ | samo server | samo on vidi bazu |
| Prisma tipovi i upiti | samo `api/` | sajt ne sme da zavisi od baze |

Drugi red je važan. Tipove odgovora već delimo automatski ([ADR 0011](../adr/0011-openapi-opis-servera.md) i [0013](../adr/0013-tipovi-iz-openapi-opisa.md)). Kad bismo i njih prepisali u `packages/`, isti posao bismo radili na dva načina.

### Cena

- u korenu se pojavljuju `package.json` i jedan zajednički `package-lock.json`, umesto po jednog u `api/` i `web/`;
- `packages/schemas` mora da se napravi (build) pre servera i sajta;
- menjaju se provere na GitHub-u.

### Da li radi kod nas

Isprobano u privremenom folderu, na kopiji projekta: i server i sajt su uspešno napravljeni sa istom šemom. Server je sam sredio razmake i velika slova u emailu, vratio sve tri greške odjednom i sam upisao pravila u opis za `openapi.json`.

---

## 9. React Query i forma

Komponenta treba samo da crta. Slanje i greške su u hook-u, a poziv servera u servisu:

```
SignInForm (crta polja i greške)
   ▼
useSignInForm (šta je upisano, provera, slanje)
   ▼
useMutation iz React Query-ja (da li se šalje, da li je uspelo)
   ▼
authApi.signIn() (poziv servera)
```

```ts
const signIn = useMutation({ mutationFn: (data: SignIn) => authApi.signIn(data) });

signIn.mutate({ email, password });
signIn.isPending;   // true dok se šalje, pa je dugme isključeno
```

Bez React Query-ja bismo `isPending`, greške i osvežavanje zaglavlja posle prijave pisali sami u svakoj formi.

---

## 10. Još dve odluke

**Zaglavlje prijavljenog korisnika.** U dizajnu je nacrtano samo „Prijavi se“. Kad je Jelena prijavljena, izgledaće ovako:

```
Stripoteka        Serijali        Jelena   [ Odjavi se ]
```

Ime je za sada običan tekst. Kad dobijemo Police, postaje link na njen profil.

**Zabranjena imena.** Ime na polici je javno. Ako neko uzme ime „Urednik“, drugi mogu da pomisle da govori u naše ime. Zato „Admin“, „Urednik“ i „Stripoteka“ niko ne može da uzme, uz istu poruku kao za zauzeto ime.

---

## Šta da zapamtiš

1. Prijava znači: baza pamti sesiju, a browser nosi samo njen ključ.
2. JWT je potvrda bez zapisa u bazi. Nama ne treba, jer hoćemo odjavu koja važi odmah.
3. Lozinka se ne čuva, nego samo njen otisak.
4. Sajt proverava podatke zbog brzine, a server zbog sigurnosti. Pravilo treba da bude napisano jednom.
5. U `packages/` ide samo ono što zaista treba i serveru i sajtu.
