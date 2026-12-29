# Pretraga

- **Status:** odobreno
- **Grane:** `feature/search-api`, pa `feature/search-web`
- **Ekrani:** `Pretraga` i `Zaglavlje` u `dizajn/prototip/`

## Šta i za koga

Svako, i bez naloga, iz polja u zaglavlju traži stripove po naslovu, serijalu, autoru i izdavaču. Pronalazi ih i kad kuca bez kvačica, ćirilicom ili sa jednim pogrešnim slovom.

## Šta ne radimo sada

| Deo dizajna | Kada dolazi |
| --- | --- |
| Filteri „Suzi izbor“ (serijal, autor, izdavač) | kad katalog poraste; do tada isto radi još jedna reč u upitu |
| „Poredaj“ i zvezda sa prosekom | sa Ocenama i utiscima |
| Predlozi dok se kuca | nisu u planu prve verzije |
| Originalni naslov dela | nije u planu; stranica stripa ga ne prikazuje, pa ne bi bilo jasno zašto je strip nađen |
| Serijali, autori i izdavači kao posebni rezultati | želimo ih kasnije, posle ove verzije; do tada se do serijala i izdavača stiže sa stranice stripa |

## Pravila

**Šta je isto**

1. Tekst iz kataloga i upit se pre poređenja svode na isti oblik. Velika i mala slova su ista.
2. Kvačice se ne razlikuju: „setac“ nalazi „Šetač“, a „šetač“ nalazi „Setac“. Strana slova se svode kao u adresama stranica: é → e, ø → o, ł → l, ß → ss, æ → ae. Slovo koje ne umemo da svedemo ostaje kakvo jeste, pa takav upit ne nalazi ništa.
3. „Đ“, „dj“ i „d“ su isto: „Đorđe“ se nalazi i kao „djordje“ i kao „dorde“. „Dj“ se svodi posle ćirilice, i samo unutar jedne reči: „D. Jovanović“ ostaje „d jovanovic“. Adrese stranica se ne menjaju, u njima je đ i dalje dj.
4. Upit može da bude ćirilicom, i pomešanom sa latinicom: „Орбита“ nalazi „Orbita“, a „Љубав“ nalazi „Ljubav“.
5. Sve što nije slovo ni cifra razdvaja reči: „Kapetan-Bura!“ je isto što i „kapetan bura“.

**Šta se nalazi**

6. Traži se u naslovu izdanja, nazivu i drugim nazivima serijala, imenima autora i nazivu izdavača.
7. Reč iz upita odgovara reči koja njome počinje: „kap“ nalazi „Kapetan“, a „etan“ ne.
8. Strip se nalazi kad svaka reč iz upita odgovara nečemu, svaka može drugom podatku: „bura lukin“ nalazi stripove serijala Kapetan Bura koje je radio Damir Lukin. Redosled reči nije bitan.
9. Reč od samih cifara odgovara i broju izdanja, ali samo celom: „kapetan bura 1“ nalazi broj 1, a ne 11 ni 12. Nule na početku tada nisu važne: „01“ je broj 1. U nazivima i naslovima mora da bude ista cela reč: „9“ nalazi serijal „Orbita 9“. Reč sa ciframa i slovima, npr. „12a“, prati pravilo 7.

**Pogrešno slovo**

10. Samo kad po pravilima od 6 do 9 nema nijednog stripa, reč od bar 4 slova sme da ima jednu grešku: pogrešno slovo, slovo manje, slovo više ili dva susedna slova zamenjena. „orbtia“ i „orbta“ nalaze „Orbita“. Reč sa greškom se poredi sa celom rečju iz kataloga, ne sa njenim početkom. Svaka reč upita sme da ima svoju grešku, a tačne reči i dalje važe po pravilima 7 i 9: „kapet lukn“ nalazi Kapetana Buru koga je radio Lukin. Dužina i greška se računaju na svedenom tekstu, a reč u kojoj ima cifara mora da bude tačna.
11. Tada umesto broja rezultata piše „Nema stripa za „orbtia“. Možda tražiš nešto od ovoga:“.

**Stranica**, `/pretraga?q=…`

12. Pokazuje polje sa upitom, broj rezultata („13 stripova za „Lukin““) i stripove: koricu, serijal i broj, naslov, izdavača, godinu i autore. Važi pravilo 3 iz [kataloga](prikaz-kataloga.md): što nije upisano, ne prikazuje se. Ceo red je link ka stripu.
13. Prvo idu stripovi kod kojih svaka reč odgovara naslovu, nazivu ili drugom nazivu serijala, ili broju, čak i kad odgovara još nečemu. Ostali idu za njima. U obe grupe red je po serijalu (azbučni red iz pravila 9 kataloga), pa po izdavaču kad se serijali isto zovu, pa po broju (pravilo 6 kataloga), a na kraju po redosledu unosa. Isto važi i za rezultate po pravilu 10. Bez upita nema grupa. Ovo je podrazumevani red; „Najbolje ocenjeni“ i „Najnoviji“ opisuju pravila od 20 do 23 [početne](pocetna.md).
14. Na strani je 50 stripova, a strane se menjaju kao u admin delu (`&strana=2`). Neispravan ili prevelik broj strane otvara prvu.
15. Bez upita prikazuju se svi stripovi i njihov broj: „13 stripova u katalogu“. Isto važi kad u upitu nema nijednog slova ni cifre, samo što upit ostaje u polju, i kad se `q` u adresi ponovi. Prazan katalog kaže „Još nema nijednog stripa.“
16. Kad nema rezultata ni sa greškom u slovu, piše „Hm… ništa.“ i „Probaj kraće ime ili drugo slovo.“
17. Prvo se srede razmaci, pa se uzme najviše 100 znakova. Taj tekst se traži i svuda prikazuje. Polje ne prima više od 100.
18. Rezultat ima svoju adresu: može da se pošalje drugome, a „nazad“ i osvežavanje vraćaju isti upit. Stranica ima oznaku `noindex`, da je Google ne upisuje.
19. Naslov kartice je „Pretraga: Lukin | Stripoteka“, a kad važi pravilo 15 „Pretraga | Stripoteka“.
20. Kad server ne radi, važi pravilo 13 iz kataloga.

**Zaglavlje**

21. Polje „Strip, serijal, autor ili izdavač“ je u zaglavlju svake stranice osim `/pretraga`, koja ima svoje veliko polje. Enter i dugme sa lupom otvaraju `/pretraga`.
22. Na telefonu je polje u svom redu, ispod loga i menija. Stranice rade na širini od 390 px, bez pomeranja levo-desno, i samo tastaturom.

**Admin deo**

23. Pretraga stripova na `/admin`, dela u formi i autora (`GET /admin/authors?q=`) od sada radi po pravilima od 1 do 5. Ceo upit se i dalje traži kao jedan niz, i u sredini reči, i ne prašta pogrešno slovo. Stripovi i dela se nalaze i po drugim nazivima serijala. Upit bez slova i cifre u admin delu ne nalazi ništa. Ovo zamenjuje pravilo 29 iz [unosa](admin-unos.md), a tekst „Kvačice se razlikuju“ se briše. Predlozi autora u formi ostaju kakvi jesu, jer ih bira sam browser.
24. Provera da li naziv već postoji, u formama i u [uvozu](admin-uvoz.md), se ne menja: tu su „Šetač“ i „Setac“ i dalje različiti.

## Ko šta sme

Pretraga je javna i svi vide isto. Pretraga u admin delu ostaje samo za urednike.

## Server

`GET /search?q=…&page=…` vraća:

| Polje | Sadržaj |
| --- | --- |
| `items` | stripovi na strani: adresa, naslov, broj, godina, korica, serijal, izdavač, autori |
| `total`, `page`, `lastPage` | kao kod spiska u admin delu |
| `isGuess` | `true` samo kad po pravilu 10 ima bar jedan strip |

**Izmena baze:** novo polje `searchText` u tabelama `Publisher`, `Series`, `Edition`, `Author` i `Work`, sa svedenim tekstom. Popunjava ga server pri svakom upisu (forme, uvoz, probni podaci). Kod serijala sadrži i druge nazive. Postojeće redove popunjava komanda `npm run search-text`. Pokreće se odmah posle migracije, pre nove verzije servera, i posle svake izmene svođenja. Može da se ponovi. Bez nje se stari stripovi ne nalaze.

**Izmene odluka iz tehničkog dokumenta:**

| Bilo je | Predlog | Zašto |
| --- | --- | --- |
| đ → dj | „đ“ i „dj“ → d | bez kvačica se kuca i „djordje“ i „dorde“ |
| `pg_trgm`, po sličnosti | jedna greška po reči | izmereno: `pg_trgm` ne nalazi „orbita“ za „orbtia“ ni „bura“ za „buka“, a „radi ili ne radi“ se teško objašnjava i testira |

Novih paketa nema. Izmena dobija ADR, a tehnički dokument se dopunjava uz prvi pull request sa kodom.

## Koraci

Prvi pull request, server:

1. Funkcija koja svodi tekst, polje `searchText`, komanda i popunjavanje pri upisu.
2. `GET /search`, sa testovima za pravila od 1 do 10, 13, 14, 15 i 17.
3. Admin pretraga po pravilima 23 i 24, sa tekstom na `/admin` i njegovim testovima.

Drugi pull request, sajt:

4. Stranica `/pretraga` i polje u zaglavlju.
5. Playwright testovi za pravila od 11 do 22.
