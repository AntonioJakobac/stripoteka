import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { RecordKind } from './admin-records';
import { orNotFound } from './page-data';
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

/** Loads what the page for changing one record needs. The page and its metadata share one request. */
export const recordForEditor = <Data>(
  { path }: RecordKind,
  load: (cookie: string, id: string) => Promise<Data>,
) =>
  cache(async (id: string) => {
    const cookie = await requireEditor(`${path}/${id}`);
    return orNotFound(load(cookie, id));
  });
