'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { headerButtonClass } from '@/components/button-class';
import { safeBackPath, signInPath } from '@/lib/sign-in-path';

export function SignInLink() {
  const common = useTranslations('Common');
  const pathname = usePathname();
  const params = useSearchParams();
  const backParams = params.getAll('nazad');
  const query = params.toString();
  const back =
    pathname === '/prijava'
      ? safeBackPath(backParams.length === 1 ? backParams[0] : undefined)
      : query
        ? `${pathname}?${query}`
        : pathname;

  // Not a Link: someone who signed in in another tab has to get a new header too.
  return (
    <a href={signInPath(back)} className={headerButtonClass}>
      {common('signIn')}
    </a>
  );
}
