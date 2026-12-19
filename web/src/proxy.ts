import { type NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  try {
    decodeURIComponent(pathname);
  } catch {
    // Next answers 500 to an address it cannot decode, such as /strip/100%, so send it to the 404 page.
    return NextResponse.rewrite(new URL('/nema-te-stranice', request.url));
  }

  if (pathname.startsWith('/api/')) {
    // Joined as text: new URL('//x.rs', api) would send the request to x.rs.
    const api = process.env.API_URL ?? 'http://localhost:3000';
    return NextResponse.rewrite(
      new URL(api + pathname.slice('/api'.length) + search),
    );
  }
}
