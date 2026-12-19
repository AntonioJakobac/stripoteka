import { type NextRequest, NextResponse } from 'next/server';

/** Next answers 500 to an address it cannot decode, such as /strip/100%, so send it to the 404 page. */
export function proxy(request: NextRequest) {
  try {
    decodeURIComponent(request.nextUrl.pathname);
  } catch {
    return NextResponse.rewrite(new URL('/nema-te-stranice', request.url));
  }
}
