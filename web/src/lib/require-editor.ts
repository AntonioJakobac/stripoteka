import { redirect } from 'next/navigation';
import { signInPath } from './sign-in-path';
import { getSessionCookie, getVisitor } from './visitor';

/**
 * Lets only editors open the page at `path`, and returns the cookie its API calls need.
 * Every admin page calls it, because Next does not run a layout again when the page changes.
 */
export async function requireEditor(path: string): Promise<string> {
  const visitor = await getVisitor();
  if (visitor === 'unknown') {
    throw new Error('The API did not say who is looking at the page');
  }
  const cookie = await getSessionCookie();
  if (visitor === 'guest' || !cookie) {
    redirect(signInPath(path));
  }
  if (!visitor.isEditor) {
    redirect('/');
  }
  return cookie;
}
