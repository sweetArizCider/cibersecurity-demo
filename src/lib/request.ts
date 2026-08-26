import type { NextRequest } from 'next/server';

/**
 * Best-effort client IP from proxy headers. Behind `tailscale serve` the
 * X-Forwarded-For header carries the caller's tailnet (100.64.0.0/10) IP.
 */
export function clientIpFrom(request: NextRequest): string | null {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]?.trim() ?? null;

  const real = request.headers.get('x-real-ip');
  if (real) return real.trim();

  return null;
}
