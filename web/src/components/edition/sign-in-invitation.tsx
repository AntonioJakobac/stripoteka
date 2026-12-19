import { redButtonClass } from '@/components/button-class';
import { signInPath } from '@/lib/sign-in-path';
import { getVisitor } from '@/lib/visitor';

const stampClass =
  'border-3 border-dashed border-ink bg-paper px-2.5 py-2 font-title text-[15px] leading-none';

export async function SignInInvitation({ back }: { back: string }) {
  if ((await getVisitor()) !== 'guest') {
    return null;
  }

  return (
    <div className="mt-5.5 flex max-w-[620px] flex-wrap items-center gap-x-6 gap-y-4 rounded-card border-3 border-ink bg-lamp px-6 py-5.5 shadow-panel">
      <div
        aria-hidden="true"
        className="grid flex-none justify-items-start gap-1.5"
      >
        <span className={`${stampClass} -rotate-6`}>Imam</span>
        <span className={`${stampClass} ml-4 rotate-4`}>Želim</span>
      </div>
      <p className="min-w-0 flex-[1_1_220px] text-[19px] leading-[1.35] font-extrabold">
        Prijavi se da vodiš svoju policu i ocenjuješ stripove
      </p>
      {/* Not Links: someone who signed in in another tab has to get a new header too. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <a href={signInPath(back)} className={redButtonClass}>
          Prijavi se
        </a>
        <a
          href={signInPath(back, 'registracija')}
          className="leading-11 font-extrabold"
        >
          Napravi nalog
        </a>
      </div>
    </div>
  );
}
