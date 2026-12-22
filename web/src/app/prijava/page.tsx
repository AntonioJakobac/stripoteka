import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SignInForm } from '@/components/account/sign-in-form';
import { SignUpForm } from '@/components/account/sign-up-form';
import { WhyAccount } from '@/components/account/why-account';
import { safeBackPath, signInPath } from '@/lib/sign-in-path';
import { getVisitor } from '@/lib/visitor';

const TABS = [
  { tab: 'prijava', name: 'Prijava' },
  { tab: 'registracija', name: 'Registracija' },
] as const;

const isSignUpTab = (tab: string | string[] | undefined) =>
  tab === 'registracija';

export async function generateMetadata({
  searchParams,
}: PageProps<'/prijava'>): Promise<Metadata> {
  return isSignUpTab((await searchParams).tab)
    ? {
        title: 'Registracija',
        description: 'Napravi nalog i vodi evidenciju o svojim stripovima.',
      }
    : { title: 'Prijava', description: 'Prijavi se na svoju policu.' };
}

export default async function SignInPage({
  searchParams,
}: PageProps<'/prijava'>) {
  const { tab, nazad } = await searchParams;
  const back = safeBackPath(nazad);
  if (typeof (await getVisitor()) === 'object') {
    redirect(back);
  }

  const signUp = isSignUpTab(tab);
  const current = signUp ? 'registracija' : 'prijava';

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-wrap gap-x-10 gap-y-8 px-[max(16px,4%)] pt-8 pb-18 md:pt-14">
      <div className="min-w-0 flex-[1_1_400px] rounded-card border border-line bg-white p-5 shadow-cover md:p-8">
        <nav
          aria-label="Prijava ili registracija"
          className="flex gap-1 rounded-control border border-field bg-paper p-1 text-center text-base font-extrabold"
        >
          {TABS.map(({ tab, name }) => (
            <Link
              key={tab}
              href={signInPath(back, tab)}
              replace
              scroll={false}
              aria-current={tab === current ? 'page' : undefined}
              className="flex-1 rounded-control leading-11 no-underline aria-[current]:bg-petrol aria-[current]:text-white"
            >
              {name}
            </Link>
          ))}
        </nav>
        <h1 className="mt-6 mb-1 font-extrabold text-[28px] leading-[1.15]">
          {signUp ? 'Napravi nalog' : 'Dobro došao nazad'}
        </h1>
        <p className="mb-4.5">
          {signUp
            ? 'Treba ti ime na polici, email i lozinka.'
            : 'Tvoje police su tamo gde si ih ostavio.'}
        </p>
        {signUp ? <SignUpForm back={back} /> : <SignInForm back={back} />}
        <p className="mt-5 text-center">
          {signUp ? 'Već imaš nalog?' : 'Nemaš nalog?'}{' '}
          <Link
            href={signInPath(back, signUp ? 'prijava' : 'registracija')}
            replace
            scroll={false}
            className="inline-block px-1 leading-11 font-extrabold underline-offset-4"
          >
            {signUp ? 'Prijavi se' : 'Registruj se'}
          </Link>
        </p>
      </div>
      <WhyAccount />
    </div>
  );
}
