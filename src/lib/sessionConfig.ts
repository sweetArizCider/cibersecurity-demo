import type { SessionOptions } from 'iron-session';

/** Shape of the data we keep inside the encrypted session cookie. */
export interface SessionData {
  username?: string;
  /** Step 2 passed: username + password were correct. */
  passwordVerified?: boolean;
  /** Step 3 passed: the delivered code was correct. Full access granted. */
  fullyAuthenticated?: boolean;
  /** Pending one-time login code (hash + expiry + attempt counter). */
  otp?: { hash: string; expiresAt: number; attempts: number };
}

/**
 * Built lazily (not at module load) so a missing SESSION_SECRET never crashes
 * the build — it only fails when a request actually needs the session.
 *
 * This module intentionally avoids importing `next/headers` so it can also be
 * used from Edge middleware.
 */
export function getSessionOptions(): SessionOptions {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error(
      'SESSION_SECRET is missing or shorter than 32 characters. ' +
        'Copy .env.example to .env and set a long random value (openssl rand -base64 32).',
    );
  }

  return {
    password,
    cookieName: 'cibersec_session',
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    },
  };
}
