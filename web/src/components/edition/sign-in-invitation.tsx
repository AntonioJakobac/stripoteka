import { getTranslations } from 'next-intl/server';
import { buttonClass } from '@/components/button-class';
import { signInPath } from '@/lib/sign-in-path';
import { getVisitor } from '@/lib/visitor';

const stampClass =
  'border border-dashed border-field bg-paper px-2.5 py-2 text-[15px] leading-none font-extrabold';

export async function SignInInvitation({ back }: { back: string }) {
  if ((await getVisitor()) !== 'guest') {
    return null;
  }
  const t = await getTranslations('Edition');
  const common = await getTranslations('Common');
  const shelfLabel = await getTranslations('Shelves');

  return (
    <div className="mt-5.5 flex max-w-[620px] flex-wrap items-center gap-x-6 gap-y-4 rounded-card border border-line bg-sand px-6 py-5.5 shadow-cover">
      <div
        aria-hidden="true"
        className="grid flex-none justify-items-start gap-1.5"
      >
        <span className={`${stampClass} -rotate-6`}>{shelfLabel('owned')}</span>
        <span className={`${stampClass} ml-4 rotate-4`}>
          {shelfLabel('wanted')}
        </span>
      </div>
      <p className="min-w-0 flex-[1_1_220px] text-[19px] leading-[1.35] font-extrabold">
        {t('invitation')}
      </p>
      {/* Not Links: someone who signed in in another tab has to get a new header too. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <a href={signInPath(back)} className={buttonClass}>
          {common('signIn')}
        </a>
        <a
          href={signInPath(back, 'registracija')}
          className="leading-11 font-extrabold"
        >
          {common('signUp')}
        </a>
      </div>
    </div>
  );
}
