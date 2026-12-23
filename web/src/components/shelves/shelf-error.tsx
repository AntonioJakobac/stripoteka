import { BROKEN, errorTexts } from '@/lib/error-texts';
import { signInPath } from '@/lib/sign-in-path';
import { ApiError } from '@/services/http/api-base';

type Props = {
  error: Error | null;
  /** The page to return to after signing in. */
  back: string;
};

/** Always on the page, so screen readers notice when a message appears in it. */
export function ShelfError({ error, back }: Props) {
  const signedOut = error instanceof ApiError && error.status === 401;

  return (
    <div role="alert" className="basis-full font-bold text-red empty:hidden">
      {error &&
        (signedOut ? (
          <>
            Prijava je istekla.{' '}
            {/* Not a Link: the header has to be new too. */}
            <a href={signInPath(back)} className="inline-block leading-11">
              Prijavi se ponovo
            </a>
          </>
        ) : (
          `${errorTexts[BROKEN]}.`
        ))}
    </div>
  );
}
