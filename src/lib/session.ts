import { getIronSession } from 'iron-session';
import { cookies } from 'next/headers';
import { getSessionOptions, type SessionData } from './sessionConfig';

export { getSessionOptions } from './sessionConfig';
export type { SessionData } from './sessionConfig';

/** Read/write the session from a Route Handler or Server Component. */
export async function getSession() {
  return getIronSession<SessionData>(cookies(), getSessionOptions());
}
