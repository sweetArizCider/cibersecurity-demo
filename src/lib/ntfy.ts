export interface SendResult {
  ok: boolean;
  reason?: string;
  /** True when the code was only logged to the server console (dev fallback). */
  devConsole?: boolean;
}

/**
 * Deliver a login code to the user's phone through a self-hosted ntfy server that
 * is reachable ONLY on the tailnet — so the code cannot arrive unless the phone
 * is connected to the VPN.
 *
 * In development, if NTFY_URL is empty the code is logged to the server console
 * instead (never in production).
 */
export async function sendLoginCode(topic: string, code: string): Promise<SendResult> {
  const base = process.env.NTFY_URL?.replace(/\/+$/, '');

  if (!base) {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[dev] Login code for ntfy topic "${topic}": ${code}\n`);
      return { ok: true, devConsole: true };
    }
    return { ok: false, reason: 'NTFY_URL is not configured' };
  }

  const headers: Record<string, string> = {
    'Content-Type': 'text/plain',
    Title: 'Codigo de acceso',
    Priority: 'high',
    Tags: 'lock',
  };
  if (process.env.NTFY_TOKEN) {
    headers.Authorization = `Bearer ${process.env.NTFY_TOKEN}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${base}/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers,
      body: `Tu codigo de acceso es ${code} (vence en 2 minutos)`,
      signal: controller.signal,
    });
    if (!res.ok) return { ok: false, reason: `ntfy responded ${res.status}` };
    return { ok: true };
  } catch {
    return { ok: false, reason: 'could not reach the ntfy server (is the phone/server on the VPN?)' };
  } finally {
    clearTimeout(timer);
  }
}
