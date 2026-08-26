import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/src/lib/session';
import { findUser } from '@/src/config/users';
import { rateLimit } from '@/src/lib/rateLimit';
import { clientIpFrom } from '@/src/lib/request';

export const runtime = 'nodejs';

// Valid bcrypt hash of a throwaway value. Comparing against it when the username
// is unknown keeps response timing constant (mitigates user enumeration).
const DUMMY_HASH = bcrypt.hashSync('unused-constant-time-value', 12);

export async function POST(request: NextRequest) {
  const ip = clientIpFrom(request) ?? 'unknown';
  const limit = rateLimit(`login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const user = findUser(username);
  const hash = user?.passwordHash.startsWith('$2') ? user.passwordHash : DUMMY_HASH;
  const passwordOk = await bcrypt.compare(password, hash);

  if (!user || !passwordOk) {
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const session = await getSession();
  session.username = user.username;
  session.passwordVerified = true;
  session.fullyAuthenticated = false;
  await session.save();

  return NextResponse.json({ ok: true });
}
