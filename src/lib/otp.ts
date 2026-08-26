import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

export interface OtpState {
  hash: string;
  expiresAt: number;
  attempts: number;
}

export type OtpCheck = 'ok' | 'invalid' | 'expired' | 'too-many-attempts' | 'no-code';

const CODE_TTL_MS = 120_000; // 2 minutes
const MAX_ATTEMPTS = 5;

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

/** Cryptographically random 6-digit code, zero-padded. */
export function generateCode(): string {
  return String(randomInt(1_000_000)).padStart(6, '0');
}

export function createOtpState(code: string): OtpState {
  return { hash: sha256(code), expiresAt: Date.now() + CODE_TTL_MS, attempts: 0 };
}

/** Validate a submitted code against the pending state (constant-time). */
export function checkOtp(state: OtpState | undefined, input: string): OtpCheck {
  if (!state) return 'no-code';
  if (Date.now() > state.expiresAt) return 'expired';
  if (state.attempts >= MAX_ATTEMPTS) return 'too-many-attempts';

  const a = Buffer.from(sha256(input.trim()), 'hex');
  const b = Buffer.from(state.hash, 'hex');
  const match = a.length === b.length && timingSafeEqual(a, b);
  return match ? 'ok' : 'invalid';
}
