# Šta je NestJS generator dodao u `api/`

19. decembar 2026.

Kad smo pokrenuli `nest new api`, NestJS 12 je pored kostura servera dodao četiri stvari koje nismo tražili, a za testove i lint doneo je druge alate nego što piše u tehničkom dokumentu. Ovaj dokument objašnjava svaku od tih šest stvari, čemu služi i šta predlažem, da bismo odlučili šta ostaje.

| # | Šta | Ukratko | Predlog |
| --- | --- | --- | --- |
| 1 | `@nestjs/observe` | Šalje podatke o radu servera na spoljni sajt | **Odlučeno:** uklonjen |
| 2 | `@nestjs/mau` i `npm run deploy` | Postavlja server na NestJS-ov hosting | **Odlučeno:** uklonjeno |
| 3 | NestJS skill-ovi | Uputstva za Claude-a o NestJS-u 12 | **Odlučeno:** obrisani oba foldera (YAGNI) |
| 4 | `AGENTS.md` | Opšta uputstva za AI alate | **Odlučeno:** obrisan, korisno je u `api/CLAUDE.md` |
| 5 | Vitest | Pokreće testove (umesto Jest-a) | **Odlučeno:** zadržan |
| 6 | oxlint | Proverava kod bez pokretanja (umesto ESLint-a) | **Odlučeno:** zadržan, pravilo `no-explicit-any` uključeno |

---

## 1. `@nestjs/observe`: posmatranje servera dok radi

### Šta je

Kad je sajt javan, ne vidiš šta se dešava na serveru. Korisnik napiše „sajt je spor“ ili „dobio sam grešku“, a ti ne znaš gde. Za to postoje alati za **posmatranje** (engleski *observability*). Oni beleže sve što server radi i šalju to na sajt sa preglednim tablama:

- **Zahtevi:** koja adresa je pozvana, koliko je trajalo i da li je uspelo.
- **Greške:** šta je puklo, u kom fajlu i liniji, i šta je korisnik radio pre toga.
- **Logovi:** poruke koje server ispisuje, povezane sa zahtevom koji ih je napravio.
- **Metrike:** zauzeće memorije i procesora, broj zahteva u minutu.

`@nestjs/observe` je takav alat, koji pravi NestJS tim. Podatke šalje na njihov sajt observe.nestjs.com.

### Primer

Korisnik javi da se stranica serijala „Kapetan Bura“ sporo otvara. U Observe-u otvoriš zahtev `GET /serijal/kapetan-bura` i vidiš da je trajao 4 sekunde. Od toga je 3,8 sekundi potrošilo jedno pitanje bazi, koje učitava sve brojeve serijala jedan po jedan. Tako znaš tačno šta da popraviš.

### Kako je dodat u naš projekat

U `src/app.module.ts`:

```ts
ObserveModule.forRoot({
  appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
  appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
  serviceId: 'api',
}),
```

Po njihovom uputstvu, ništa se ne šalje dok se ne upišu ključevi (`OBSERVE_APP_KEY`). Ključeve dobijaš kad se registruješ na njihovom sajtu i pokreneš `npx @nestjs/observe link`.

### Zašto predlažem da ga uklonimo sada

- **Još nemamo šta da posmatramo.** Server radi samo na tvom računaru i grešku vidiš odmah u terminalu. Ovakav alat ima smisla tek kad sajt koriste drugi ljudi (YAGNI).
- **Podaci idu trećoj strani.** Kad bi bio uključen, podaci o zahtevima išli bi na tuđi server. Kod nas to mogu biti imena i emailovi korisnika u logovima. To je odluka koju treba doneti svesno, a ne zato što ju je generator doneo umesto nas.
- **Nije potpuno besplatan ni otvoren.** Ima besplatan nivo, ali deo mogućnosti je u plaćenom paketu (Pro). Licenca je njihova („NestJS Observe Agent License“), a ne slobodna MIT kao ostatak NestJS-a.
- **Uputstva koja je generator dodao** traže od mene da te na kraju svakog zadatka podsećam da se registruješ. To je reklama, a ne naše pravilo.

### Kada se vraćamo na ovo

Pred zatvorenu betu, zajedno sa izborom hostinga. Tada biramo da li nam treba Observe, nešto slično (npr. Sentry za greške) ili su dovoljni logovi koje daje hosting. Uklanjanje danas ništa ne zatvara, jer se paket dodaje jednom komandom.

---

## 2. `@nestjs/mau` i `npm run deploy`: postavljanje na internet

### Šta je

Da bi sajt bio dostupan svima, server mora da radi na računaru koji je stalno upaljen i povezan na internet. To je **hosting**, a postavljanje koda na njega zove se **deploy**.

Mau je NestJS-ov hosting servis. Paket `@nestjs/mau` dodaje komandu kojom se server šalje tamo. U `package.json` je zato dodat red:

```json
"deploy": "nest deploy",
```

### Primer

Kad sajt bude spreman za betu, otkucaš `npm run deploy`. Komanda spakuje server, pošalje ga na Mau i dobiješ adresu na kojoj radi, npr. `https://stripoteka-api.nekiadresa.com`.

### Zašto predlažem da ga uklonimo sada

- U tehničkom dokumentu smo odlučili da hosting biramo pred betu. Mau je samo jedan od kandidata, uz Railway, Render i Hetzner.
- Paket i komanda sada samo stoje i ne rade ništa korisno. Ako na kraju izaberemo Mau, vraćamo ih jednom komandom.

---

## 3. NestJS skill-ovi: uputstva za mene

### Šta je skill

Skill je fajl sa uputstvima koja Claude učita **samo kad zadatak odgovara** njegovom opisu. Ne zauzima prostor u svakoj sesiji, nego samo kad zatreba. Isto smo pričali za naše buduće skill-ove (specifikacija, pregled pull requesta).

Generator je dodao šest zvaničnih skill-ova NestJS tima:

| Skill | Kada se učitava |
| --- | --- |
| `nestjs` | Bilo kakav rad na NestJS projektu: struktura, česte greške |
| `nestjs-feature` | Pravljenje modula, kontrolera, servisa i provere ulaznih podataka |
| `nestjs-data` | Rad sa bazom |
| `nestjs-auth` | Prijava i prava pristupa |
| `nestjs-testing` | Pisanje testova |
| `nestjs-production` | Priprema za rad na pravom serveru |

### Zašto su korisni baš nama

NestJS 12 je noviji od onoga što ja dobro znam. Skill-ovi mi kažu šta se promenilo, pa ne pišem kod po staroj verziji. Primer iz `nestjs` skill-a:

> Projekti su ESM: relativni importi se završavaju sa `.js`, a testovi koriste `vi.fn()`, ne `jest.fn()`.

Bez toga bih napisao:

```ts
import { PublishersService } from './publishers.service';
```

a u Nest-u 12 mora:

```ts
import { PublishersService } from './publishers.service.js';
```

Takođe upozoravaju na greške koje prolaze testove, ali ruše server pri pokretanju. Primer: nikad ne pisati `import type` za klasu koja se ubacuje u servis.

### Dve kopije

Isti skill-ovi su u dva foldera, i fajlovi su potpuno isti:

- `api/.claude/skills/`: ovo čita Claude Code.
- `api/.agents/skills/`: ovo čitaju drugi AI alati (npr. Codex, Cursor).

Mi koristimo samo Claude, pa je druga kopija višak (DRY).

### Na šta treba paziti

- Ovo su tuđa uputstva koja ću pratiti kad se učitaju. Do sada sam pročitao početak glavnog skill-a `nestjs` i u njemu nema ništa štetno; ostale ću pročitati pre nego što ih zadržimo. Glavni skill ima, međutim, iste rečenice o registraciji na Observe kao `AGENTS.md`. Ako uklonimo Observe, te rečenice ću ignorisati.
- Skill-ovi se ažuriraju komandom `npx @nestjs/skills add`. Ako ih ručno menjamo, sledeće ažuriranje briše naše izmene, pa ih je bolje ostaviti kakvi jesu.

### Odluka

Obrisani su i `api/.claude/skills/` i `api/.agents/`. Sada nam ne trebaju (YAGNI), a zbunjivali su. Ako nam kasnije zatrebaju, pravimo svoje.

---

## 4. `AGENTS.md`: opšta uputstva za AI alate

### Šta je

`AGENTS.md` je dogovoreno ime fajla koji čita više različitih AI alata za programiranje. To je isto što i naš `CLAUDE.md`, samo zajedničko za sve alate.

Generator je napravio dva fajla:

- `api/AGENTS.md`: uputstva (oko 6.000 znakova).
- `api/CLAUDE.md`: ima samo jedan red, `@AGENTS.md`, što znači „učitaj `AGENTS.md`“.

### Šta piše u `AGENTS.md`

1. **Korisno:** projekat je ESM, testovi idu na Vitest, gde su `main.ts` i `app.module.ts`, i gde stoje testovi.
2. **Spisak NestJS paketa:** za bazu, prijavu, email, fajlove i drugo, sa savetom „proveri prvo njihov paket pre nego što dodaš neki drugi“. Korisno, ali dugačko.
3. **Reklama za Observe:** pola fajla, uključujući uputstvo da te podsećam da se registruješ.

### Zašto predlažem da ga obrišemo

Dogovorili smo da `api/CLAUDE.md` sadrži **naša** pravila za server: komande, strukturu foldera i pravila za bazu. Kad bi pored njega postojao i `AGENTS.md`, imali bismo dva izvora pravila koji mogu da kažu različite stvari. Zato:

- Korisne delove (tačka 1) prenosim u naš `api/CLAUDE.md` u koraku 6.
- Spisak paketa ne prepisujem; dodajemo samo ono što stvarno koristimo.
- Reklamu za Observe ne prenosim.

---

## 5. Vitest umesto Jest-a: alat za testove

### Šta je test

Test je mali program koji proverava da li tvoj kod radi ono što treba. Umesto da posle svake izmene ručno otvaraš sajt i klikćeš, test to uradi za sekund, i to svaki put isto.

Imamo dve vrste testova:

- **Unit test** proverava jedan mali deo koda, bez baze i bez interneta. Na primer: da li funkcija za pretragu pretvara „Загор“ u „zagor“. Ovi testovi su u fajlovima `*.spec.ts`, pored koda koji proveravaju.
- **E2E test** (od engleskog *end to end*, „od početka do kraja“) pokrene ceo server i šalje mu prave zahteve, kao browser. Na primer: da li `GET /pretraga?q=zagor` vraća rezultate. Ovi testovi su u folderu `test/`.

### Šta su Jest i Vitest

Oba su **alati za pokretanje testova**. Pronađu sve test fajlove, pokrenu ih i ispišu šta je prošlo, a šta nije. Jest postoji duže i godinama je dolazio uz NestJS, pa je zato i ušao u tehnički dokument. Nest 12 sada podrazumevano dolazi sa Vitest-om.

### Primer iz našeg projekta

Ovo je test koji je generator napravio, `api/src/app.controller.spec.ts`:

```ts
describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
```

Čita se skoro kao rečenica:

- `describe` grupiše testove: „testovi za AppController“.
- `beforeEach` se pokreće pre svakog testa i pravi svež kontroler, da testovi ne utiču jedan na drugi.
- `it` je jedan test: „treba da vrati Hello World!“.
- `expect(...).toBe(...)` je sama provera: „očekujem da rezultat bude tačno ovo“.

Ovaj kod izgleda **potpuno isto** i u Jest-u i u Vitest-u. Razlikuju se samo „lažne“ funkcije koje se koriste u testovima (*mock*): u Jest-u je to `jest.fn()`, a u Vitest-u `vi.fn()`.

Pokretanje:

```
npm test            svi unit testovi, jednom
npm run test:watch  testovi se ponovo pokreću čim sačuvaš fajl
npm run test:e2e    e2e testovi
```

Kad smo pokrenuli testove, ispis je bio:

```
 Test Files  1 passed (1)
      Tests  1 passed (1)
   Duration  1.29s
```

### Zašto Vitest

- **Projekat je ESM** (novi način pisanja importa u JavaScript-u, zato se importi završavaju sa `.js`). Vitest ga razume bez dodatnog podešavanja. Jest sa ESM-om traži posebna podešavanja i ponekad zapinje.
- **Brži je**, posebno u režimu `test:watch`, gde ponovo pokreće samo testove na koje je izmena uticala.
- **Isti način pisanja testova** kao Jest, pa sve što naučiš važi i za Jest, i obrnuto.
- **Zvanično ga koristi Nest 12**, pa primeri i uputstva odgovaraju našem projektu.

### Jedna sitnica u podešavanjima

U `api/vitest.config.ts` piše `globals: true`. To znači da `describe`, `it` i `expect` postoje u svakom test fajlu i ne moraju da se importuju. Zato test iznad počinje bez reda `import { describe, it, expect } from 'vitest'`.

---

## 6. oxlint umesto ESLint-a: alat za proveru koda

### Šta je lint

**Lint** čita tvoj kod **bez pokretanja** i traži greške i loše navike. Radi kao provera pravopisa u Word-u: podvuče ono što je verovatno pogrešno pre nego što iko pročita tekst.

Lint nije isto što i **formatiranje**. Formatiranje sređuje izgled koda: razmake, navodnike, prelome redova. To kod nas radi Prettier (`npm run format`, podešavanja u `api/.prettierrc`). Lint gleda značenje: da li kod može da napravi grešku.

### Primer

Pravilo koje je generator uključio u `api/.oxlintrc.json` je `no-floating-promises`. Ono hvata ovakvu grešku:

```ts
async addToShelf(userId: string, editionId: string) {
  this.shelfRepository.save({ userId, editionId });
  return { ok: true };
}
```

Zaboravljen je `await` ispred `save`. Server odmah odgovori „ok“, a upis u bazu se završava kasnije, ili ne uspe, a da niko ne sazna. Testovi to često ne uhvate, jer upis obično stigne da se završi. Lint to vidi odmah. Ovo je prava poruka koju oxlint ispisuje za ovakav kod (proverio sam na probnom fajlu):

```
src/shelves.service.ts:2:3: error typescript(no-floating-promises): Promises must be awaited, add void operator to ignore.
```

Pokretanje:

```
npm run lint
```

### Šta su ESLint i oxlint

Oba su **alati za lint** i proveravaju ista pravila (oxlint je preuzeo većinu ESLint pravila, sa istim imenima). Razlika je u tome kako su napravljeni:

- **ESLint** postoji dugo, napisan je u JavaScript-u, ima najviše dodataka i podešavanja.
- **oxlint** je nov, napisan u jeziku Rust i mnogo je brži. Prema njegovim autorima, i do više desetina puta. Ima manje dodataka, ali za server u NestJS-u ima sve što nam treba.

Kod nas se pokreće sa `--type-aware`. To znači da koristi i TypeScript tipove, pa hvata i greške kao što je zaboravljen `await`, za koje mora da zna da funkcija vraća Promise.

### Zašto oxlint

- **Dolazi uz Nest 12**, već podešen, pa ništa ne moramo ručno da instaliramo ni podešavamo (KISS).
- **Brz je**, pa ima smisla da se pokreće posle svake izmene. Kasnije to može da radi i hook, kako smo pričali.
- **Ako nam nekad zatreba** neki ESLint dodatak koji oxlint nema, prelazak je moguć, jer su imena pravila ista.

### Jedno pravilo bih promenio

U `api/.oxlintrc.json` je pravilo `no-explicit-any` isključeno (`"off"`). `any` u TypeScript-u znači „ovo može biti bilo šta, ne proveravaj“, čime se gubi najveća prednost TypeScript-a. Predlažem da ga uključimo (`"error"`), dok je projekat još prazan i to ništa ne košta.

---

## Šta treba da odlučiš

- [x] 1. Ukloniti `@nestjs/observe`?
- [x] 2. Ukloniti `@nestjs/mau` i `npm run deploy`?
- [x] 3. Skill-ovi: obrisani oba foldera, `api/.claude/skills/` i `api/.agents/`.
- [x] 4. `api/AGENTS.md` obrisan; korisni delovi su u našem `api/CLAUDE.md`.
- [x] 5. Zadržati Vitest i ispraviti tehnički dokument?
- [x] 6. Zadržati oxlint, ispraviti tehnički dokument i uključiti pravilo `no-explicit-any`?
