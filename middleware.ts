import { NextRequest, NextResponse } from 'next/server';
import { getIronSession } from 'iron-session';
import { getSessionOptions, type SessionData } from '@/src/lib/sessionConfig';

export async function middleware(request: NextRequest) {
  const res = NextResponse.next();
  const session = await getIronSession<SessionData>(request, res, getSessionOptions());
  const { pathname } = request.nextUrl;

  // /dashboard requires the full 3-layer authentication.
  if (pathname.startsWith('/dashboard') && !session.fullyAuthenticated) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // /verify requires at least the password step to be done.
  if (pathname.startsWith('/verify') && !session.passwordVerified) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  return res;
}

export const config = {
  matcher: ['/dashboard/:path*', '/verify/:path*'],
};
