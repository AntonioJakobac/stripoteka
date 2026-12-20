const SITE = 'http://site.invalid';
const NOT_ALLOWED = ['prijava', 'api'];

/** Where to go after signing in: the page from ?nazad=, or home when it is not a page of our site. */
export function safeBackPath(back: string | string[] | undefined): string {
  if (typeof back !== 'string' || !back.startsWith('/')) {
    return '/';
  }
  try {
    const { origin, pathname, search, hash } = new URL(back, SITE);
    const path = decodeURIComponent(pathname);
    const allowed =
      origin === SITE &&
      !/^\/[/\\]/.test(path) &&
      !NOT_ALLOWED.includes(path.split('/')[1]);
    return allowed ? pathname + search + hash : '/';
  } catch {
    return '/';
  }
}

export type SignInTab = 'prijava' | 'registracija';

export function signInPath(back: string, tab: SignInTab = 'prijava') {
  const query = new URLSearchParams();
  if (tab === 'registracija') {
    query.set('tab', tab);
  }
  if (back !== '/') {
    query.set('nazad', back);
  }
  // Older Safari has no query.size.
  const text = query.toString();
  return text ? `/prijava?${text}` : '/prijava';
}
