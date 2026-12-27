import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { SignInForm } from '@/components/account/sign-in-form';
import { SignUpForm } from '@/components/account/sign-up-form';
import { WhyAccount } from '@/components/account/why-account';
import { safeBackPath, signInPath } from '@/lib/sign-in-path';
import { getVisitor } from '@/lib/visitor';

const TABS = [
  { tab: 'prijava', name: 'signInTab' },
  { tab: 'registracija', name: 'signUpTab' },
] as const;

const isSignUpTab = (tab: string | string[] | undefined) =>
  tab === 'registracija';

export async function generateMetadata({
  searchParams,
}: PageProps<'/prijava'>): Promise<Metadata> {
  const t = await getTranslations('Account');
  return isSignUpTab((await searchParams).tab)
    ? { title: t('signUpTab'), description: t('signUpDescription') }
    : { title: t('signInTab'), description: t('signInDescription') };
}

export default async function SignInPage({
  searchParams,
}: PageProps<'/prijava'>) {
  const { tab, nazad } = await searchParams;
  const back = safeBackPath(nazad);
  if (typeof (await getVisitor()) === 'object') {
    redirect(back);
  }

  const t = await getTranslations('Account');
  const common = await getTranslations('Common');
  const signUp = isSignUpTab(tab);
  const current = signUp ? 'registracija' : 'prijava';

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-wrap gap-x-10 gap-y-8 px-[max(16px,4%)] pt-8 pb-18 md:pt-14">
      <div className="min-w-0 flex-[1_1_400px] rounded-card border border-line bg-white p-5 shadow-cover md:p-8">
        <nav
          aria-label={t('tabs')}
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
              {t(name)}
            </Link>
          ))}
        </nav>
        <h1 className="mt-6 mb-1 font-extrabold text-[28px] leading-[1.15]">
          {signUp ? common('signUp') : t('signInTitle')}
        </h1>
        <p className="mb-4.5">{signUp ? t('signUpText') : t('signInText')}</p>
        {signUp ? <SignUpForm back={back} /> : <SignInForm back={back} />}
        <p className="mt-5 text-center">
          {t.rich(signUp ? 'toSignIn' : 'toSignUp', {
            link: (text) => (
              <Link
                href={signInPath(back, signUp ? 'prijava' : 'registracija')}
                replace
                scroll={false}
                className="inline-block px-1 leading-11 font-extrabold underline-offset-4"
              >
                {text}
              </Link>
            ),
          })}
        </p>
      </div>
      <WhyAccount />
    </div>
  );
}
