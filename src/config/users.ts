/**
 * Fixed users (no database). Each entry stores a bcrypt password hash, a secret
 * ntfy topic (where the login code is delivered), and the Tailscale hostname of
 * the user's phone.
 *
 * The "admin" entry below is a seeded demo user:
 *   username: admin   password: Demo1234!
 * Add or replace users with:  npm run enroll
 * The login code is sent to NTFY_URL/<ntfyTopic>; subscribe your phone's ntfy
 * app to that topic. tailscalePhoneHostname (short name or full MagicDNS name)
 * is used to confirm the phone is on the VPN before sending the code.
 */

export interface User {
  username: string;
  /** bcrypt hash of the password (never store plaintext). */
  passwordHash: string;
  /** Secret ntfy topic the user's phone is subscribed to (over the tailnet). */
  ntfyTopic: string;
  /** Tailscale hostname of the user's phone, e.g. "pixel-8". */
  tailscalePhoneHostname: string;
}

export const users: User[] = [
  {
    username: 'admin',
    passwordHash: '$2a$12$EERQY0UHWl9eWbcswENk/eWa0Gm1eFNemapUEv2xTQOM6m8tl492a',
    ntfyTopic: 'cibersec-admin-7b3f9c2a1e64',
    tailscalePhoneHostname: 'pixel-8.tail233dc3.ts.net',
  },
];

export function findUser(username: string | undefined | null): User | undefined {
  if (!username) return undefined;
  const wanted = username.trim().toLowerCase();
  return users.find((u) => u.username.toLowerCase() === wanted);
}
