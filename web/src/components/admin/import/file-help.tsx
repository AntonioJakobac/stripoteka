import { ArrowIcon } from '@/components/arrow-icon';
import { whiteButtonClass } from '@/components/button-class';

const REQUIRED = ['izdavac', 'serijal', 'naslov'];
const OPTIONAL = ['broj', 'godina', 'strana', 'autori', 'delo'];

const EXAMPLES = [
  { file: 'stripoteka-primer.csv', name: 'Primer CSV' },
  { file: 'stripoteka-primer.json', name: 'Primer JSON' },
];

const columnClass =
  'rounded-control border border-field px-3 font-spine text-base leading-7 font-extrabold';

export function FileHelp({ open }: { open: boolean }) {
  return (
    <details
      open={open}
      className="group min-w-0 flex-[999_1_min(100%,420px)] rounded-card border border-line bg-white px-5 md:px-6"
    >
      <summary className="flex min-h-13 cursor-pointer list-none items-center gap-2.5 rounded-control text-xl leading-tight font-extrabold outline-petrol focus-visible:outline-3 [&::-webkit-details-marker]:hidden">
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="size-4 group-open:rotate-90"
        >
          <path
            d="M5 2l6 6-6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Kako izgleda fajl
      </summary>
      <div className="grid gap-3.5 pt-1 pb-6">
        <p>
          CSV ili JSON, do 2 MB i 1000 stripova, u zapisu UTF-8. Jedan red je
          jedan strip.
        </p>
        <div>
          <p className="mb-2 font-extrabold">Kolone, bilo kojim redom</p>
          <div className="flex flex-wrap gap-2">
            {REQUIRED.map((name) => (
              <code key={name} className={`${columnClass} bg-sand`}>
                {name}
              </code>
            ))}
            {OPTIONAL.map((name) => (
              <code key={name} className={columnClass}>
                {name}
              </code>
            ))}
          </div>
          <p className="mt-2 text-[15px]">
            Obavezne su izdavac, serijal i naslov. Ostale smeju da fale.
          </p>
        </div>
        <div>
          <p className="mb-2 font-extrabold">Autori, svi u jednoj ćeliji</p>
          <code className="block rounded-row border border-line bg-paper px-4 py-2.5 font-spine font-extrabold">
            Vesna Murat:scenario|Damir Lukin:crtež
          </code>
          <p className="mt-2 text-[15px]">
            Uloge su scenario, crtež i boja. Osoba sa dve uloge piše se dva
            puta.
          </p>
        </div>
        <p>
          Kolonu <b>delo</b> popuni samo kad povezuješ više izdanja iste priče.
        </p>
        <p>
          Postojeći strip se prepoznaje po izdavaču, serijalu i broju. Prazna
          ćelija kod njega ne menja ništa.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-3">
          {EXAMPLES.map(({ file, name }) => (
            <a
              key={file}
              href={`/${file}`}
              download
              className={`${whiteButtonClass} bg-sand!`}
            >
              <ArrowIcon direction="down" />
              {name}
            </a>
          ))}
        </div>
      </div>
    </details>
  );
}
