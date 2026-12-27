import { useTranslations } from 'next-intl';
import { signInPath } from '@/lib/sign-in-path';
import { ApiError } from '@/services/http/api-base';

type Props = {
  error: Error | null;
  /** The page to return to after signing in. */
  back: string;
};

/** Always on the page, so screen readers notice when a message appears in it. */
export function ShelfError({ error, back }: Props) {
  const t = useTranslations('Shelves');
  const signedOut = error instanceof ApiError && error.status === 401;

  return (
    <div role="alert" className="basis-full font-bold text-red empty:hidden">
      {error &&
        (signedOut
          ? t.rich('signedOut', {
              // Not a Link: the header has to be new too.
              link: (text) => (
                <a href={signInPath(back)} className="inline-block leading-11">
                  {text}
                </a>
              ),
            })
          : t('error'))}
    </div>
  );
}
