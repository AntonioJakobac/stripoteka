import type { ReactNode } from 'react';
import { Burst } from './burst';

const stampClass =
  'border-2 border-petrol bg-paper px-2 py-1.5 text-sm leading-none font-extrabold whitespace-nowrap text-petrol';

const SPINES = [
  'h-13.5 bg-lamp',
  'h-15 bg-walnut',
  'h-12.5 border border-dashed border-white',
  'h-14.25 bg-sand',
  'h-13 bg-lamp',
];

function Reason({ picture, text }: { picture: ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-4">
      <div aria-hidden="true" className="w-30 flex-none">
        {picture}
      </div>
      <span>{text}</span>
    </li>
  );
}

export function WhyAccount() {
  return (
    <aside className="flex min-w-0 flex-[1_1_360px] flex-col gap-5.5 rounded-card border border-line bg-petrol p-6 text-paper md:p-8">
      <div>
        <p className="mb-2.5 inline-block rounded-control bg-sand px-3.5 leading-7.5 font-extrabold text-ink">
          Zašto nalog?
        </p>
        <h2 className="font-extrabold text-[clamp(30px,3.4vw,42px)] leading-[1.1] text-balance">
          Tvoja polica te čeka
        </h2>
      </div>
      <ul className="grid gap-5">
        <Reason
          picture={
            <div className="grid justify-items-start gap-1">
              <span className={`${stampClass} -rotate-6`}>Imam</span>
              <span className={`${stampClass} ml-4.5 rotate-4`}>Pročitano</span>
            </div>
          }
          text="Udari pečat „Imam“, „Pročitano“ ili „Želim“ na svaki broj."
        />
        <Reason
          picture={
            <div className="mx-auto w-16">
              <Burst value="5" />
            </div>
          }
          text="Oceni prascima od „Jao!“ do „BUM!“ i napiši svoj utisak."
        />
        <Reason
          picture={
            <div className="flex items-end justify-center gap-0.5">
              {SPINES.map((spine) => (
                <span key={spine} className={`w-3.25 rounded-xs ${spine}`} />
              ))}
            </div>
          }
          text="Vidi koji brojevi ti fale do cele slike na hrbatima."
        />
      </ul>
      <p className="mt-auto rounded-bubble bg-paper px-5.5 py-4 text-ink">
        Bez naloga i dalje možeš da pretražuješ katalog, čitaš utiske i gledaš
        tuđe police.
      </p>
    </aside>
  );
}
