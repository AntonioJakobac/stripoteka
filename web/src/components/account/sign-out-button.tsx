'use client';

import { useTranslations } from 'next-intl';
import { headerButtonClass } from '@/components/button-class';
import { useSignOut } from '@/hooks/queries/use-account';
import { useErrorTexts } from '@/hooks/use-error-texts';
import { useReady } from '@/hooks/use-ready';
import { BROKEN } from '@/lib/form-errors';

export function SignOutButton() {
  const t = useTranslations('Header');
  const { textOf } = useErrorTexts();
  const ready = useReady();
  const { mutate: signOut, isIdle, isError } = useSignOut();

  return (
    <>
      <button
        type="button"
        onClick={() => signOut()}
        disabled={!ready || !(isIdle || isError)}
        className={headerButtonClass}
      >
        {t('signOut')}
      </button>
      <div
        role="alert"
        className="basis-full text-right font-bold empty:hidden"
      >
        {isError && textOf(BROKEN)}
      </div>
    </>
  );
}
