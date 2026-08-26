import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/src/lib/session';
import { findUser } from '@/src/config/users';
import { checkVpnGate } from '@/src/lib/tailscale';
import { generateCode, createOtpState } from '@/src/lib/otp';
import { sendLoginCode } from '@/src/lib/ntfy';
import { rateLimit } from '@/src/lib/rateLimit';
import { clientIpFrom } from '@/src/lib/request';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const ip = clientIpFrom(request) ?? 'unknown';
  const limit = rateLimit(`request-code:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please wait and try again.' },
      { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
    );
  }

  const session = await getSession();
  if (!session.passwordVerified || !session.username) {
    return NextResponse.json({ error: 'Complete the password step first' }, { status: 401 });
  }

  const user = findUser(session.username);
  if (!user) {
    return NextResponse.json({ error: 'Unknown user' }, { status: 401 });
  }

  // Confirm the request comes from the tailnet and the user's phone is online on
  // the VPN, so the delivered code can actually reach it.
  const gate = await checkVpnGate({
    phoneHostname: user.tailscalePhoneHostname,
    clientIp: clientIpFrom(request),
    identityHeaderPresent: request.headers.has('tailscale-user-login'),
  });
  if (!gate.allowed) {
    return NextResponse.json({ error: `VPN check failed: ${gate.reason}` }, { status: 403 });
  }

  const code = generateCode();
  session.otp = createOtpState(code);
  await session.save();

  const sent = await sendLoginCode(user.ntfyTopic, code);
  if (!sent.ok) {
    return NextResponse.json({ error: `Could not send the code: ${sent.reason}` }, { status: 502 });
  }

  return NextResponse.json({ ok: true, dev: sent.devConsole ?? false });
}
