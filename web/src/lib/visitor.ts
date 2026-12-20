import { cookies } from 'next/headers';
import { cache } from 'react';
import { accountApi, type CurrentUser } from '@/services/http/account';
import { ApiError } from '@/services/http/api-base';

const SESSION_COOKIE = '__Host-sid';

/** 'unknown' means the API did not say, so the page must not claim either. */
export type Visitor = CurrentUser | 'guest' | 'unknown';

/** The visitor's cookie, to pass on to the API. */
export async function getSessionCookie() {
  const session = (await cookies()).get(SESSION_COOKIE);
  return session && `${SESSION_COOKIE}=${encodeURIComponent(session.value)}`;
}

/** Who is looking at the page. The header and the page share one request. */
export const getVisitor = cache(async (): Promise<Visitor> => {
  const cookie = await getSessionCookie();
  if (!cookie) {
    return 'guest';
  }
  try {
    const user: CurrentUser | null = await accountApi.getCurrent(cookie);
    // A broken answer must not break the header, which is on every page.
    return user?.shelfName ? user : 'unknown';
  } catch (error) {
    return error instanceof ApiError && error.status === 401
      ? 'guest'
      : 'unknown';
  }
});
