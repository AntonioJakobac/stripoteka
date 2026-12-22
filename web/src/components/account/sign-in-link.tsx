'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { headerButtonClass } from '@/components/button-class';
import { safeBackPath, signInPath } from '@/lib/sign-in-path';

export function SignInLink() {
  const pathname = usePathname();
  const backParams = useSearchParams().getAll('nazad');
  const back =
    pathname === '/prijava'
      ? safeBackPath(backParams.length === 1 ? backParams[0] : undefined)
      : pathname;

  // Not a Link: someone who signed in in another tab has to get a new header too.
  return (
    <a href={signInPath(back)} className={headerButtonClass}>
      Prijavi se
    </a>
  );
}
