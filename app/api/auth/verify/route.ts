import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/src/lib/session';
import { findUser } from '@/src/config/users';
import { checkOtp } from '@/src/lib/otp';
import { rateLimit } from '@/src/lib/rateLimit';
import { clientIpFrom } from '@/src/lib/request';

export const runtime = 'nodejs';

const MESSAGES: Record<string, string> = {
  invalid: 'Invalid code',
  expired: 'The code expired. Request a new one.',
  'too-many-attempts': 'Too many attempts. Request a new code.',
  'no-code': 'Request a code first.',
};

export async function POST(request: NextRequest) {
  const ip = clientIpFrom(request) ?? 'unknown';
  const limit = rateLimit(`verify:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many attempts. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const session = await getSession();
  if (!session.passwordVerified || !session.username) {
    return NextResponse.json({ error: 'Complete the password step first' }, { status: 401 });
  }
  if (!findUser(session.username)) {
    return NextResponse.json({ error: 'Unknown user' }, { status: 401 });
  }

  let body: { token?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }
  const token = typeof body.token === 'string' ? body.token : '';

  const result = checkOtp(session.otp, token);
  if (result === 'ok') {
    session.fullyAuthenticated = true;
    session.otp = undefined;
    await session.save();
    return NextResponse.json({ ok: true });
  }

  if (result === 'invalid' && session.otp) {
    session.otp.attempts += 1;
    await session.save();
  }

  return NextResponse.json({ error: MESSAGES[result] }, { status: 401 });
}
