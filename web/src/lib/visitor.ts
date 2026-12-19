import { cookies } from 'next/headers';
import { cache } from 'react';
import { type Account, accountApi } from '@/services/http/account';
import { ApiError } from '@/services/http/api-base';

const SESSION_COOKIE = '__Host-sid';

/** 'unknown' means the API did not say, so the page must not claim either. */
export type Visitor = Account | 'guest' | 'unknown';

/** Who is looking at the page. The header and the page share one request. */
export const getVisitor = cache(async (): Promise<Visitor> => {
  const session = (await cookies()).get(SESSION_COOKIE);
  if (!session) {
    return 'guest';
  }
  try {
    return await accountApi.getCurrent(
      `${SESSION_COOKIE}=${encodeURIComponent(session.value)}`,
    );
  } catch (error) {
    return error instanceof ApiError && error.status === 401
      ? 'guest'
      : 'unknown';
  }
});
