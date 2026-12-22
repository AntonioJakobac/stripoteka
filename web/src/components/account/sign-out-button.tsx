'use client';

import { headerButtonClass } from '@/components/button-class';
import { useSignOut } from '@/hooks/queries/use-account';
import { useReady } from '@/hooks/use-ready';
import { BROKEN, errorTexts } from '@/lib/error-texts';

export function SignOutButton() {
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
        Odjavi se
      </button>
      <div
        role="alert"
        className="basis-full text-right font-bold empty:hidden"
      >
        {isError && errorTexts[BROKEN]}
      </div>
    </>
  );
}
