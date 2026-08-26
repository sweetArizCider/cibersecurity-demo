import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

// ---- Types for the subset of `tailscale status --json` we care about --------

interface TailscalePeer {
  HostName?: string;
  DNSName?: string;
  Online?: boolean;
  TailscaleIPs?: string[];
}

interface TailscaleStatus {
  Self?: TailscalePeer;
  Peer?: Record<string, TailscalePeer>;
}

async function getStatus(): Promise<TailscaleStatus> {
  const { stdout } = await execFileAsync('tailscale', ['status', '--json'], {
    timeout: 5000,
    maxBuffer: 1024 * 1024,
  });
  return JSON.parse(stdout) as TailscaleStatus;
}

/**
 * Is the given device (by Tailscale hostname) currently online on the tailnet?
 * Matches either the short HostName or the leading label of the MagicDNS name.
 */
export async function isDeviceOnline(hostname: string): Promise<boolean> {
  const wanted = hostname.trim().toLowerCase().replace(/\.$/, '');
  if (!wanted) return false;
  const wantedLabel = wanted.split('.')[0];

  const status = await getStatus();
  const peers = Object.values(status.Peer ?? {});
  const all = status.Self ? [status.Self, ...peers] : peers;

  for (const peer of all) {
    const host = (peer.HostName ?? '').toLowerCase();
    const dns = (peer.DNSName ?? '').toLowerCase().replace(/\.$/, '');
    const dnsLabel = dns.split('.')[0];
    if (
      wanted === host ||
      wanted === dns ||
      wanted === dnsLabel ||
      wantedLabel === host ||
      wantedLabel === dnsLabel
    ) {
      return peer.Online === true;
    }
  }
  return false;
}

/**
 * Is `ip` inside the Tailscale CGNAT range 100.64.0.0/10?
 * Handles IPv4-mapped IPv6 addresses like "::ffff:100.64.0.1".
 */
export function isTailnetIp(ip: string | null | undefined): boolean {
  if (!ip) return false;
  const v4 = ip.trim().replace(/^::ffff:/i, '');
  const parts = v4.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return false;
  }
  // 100.64.0.0/10  =>  first octet == 100, second octet in [64, 127]
  return parts[0] === 100 && parts[1] >= 64 && parts[1] <= 127;
}

// ---- The gate ---------------------------------------------------------------

export interface VpnGateInput {
  /** Tailscale hostname of the user's phone (from src/config/users.ts). */
  phoneHostname: string;
  /** Best-effort client IP taken from proxy headers. */
  clientIp: string | null;
  /** True when `tailscale serve` injected an identity header on the request. */
  identityHeaderPresent: boolean;
}

export interface VpnGateResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Third auth layer: the request must come through the tailnet AND the user's
 * phone must be online on the VPN. TOTP is generated offline on the phone, so
 * "phone in the VPN" is enforced here rather than via the code itself.
 */
export async function checkVpnGate(input: VpnGateInput): Promise<VpnGateResult> {
  // Escape hatch for local development (see .env.example).
  if (process.env.DISABLE_VPN_GATE === 'true') {
    return { allowed: true, reason: 'VPN gate disabled for local development' };
  }

  // 1) The request itself must originate from the tailnet.
  const originFromTailnet = isTailnetIp(input.clientIp) || input.identityHeaderPresent;
  if (!originFromTailnet) {
    return { allowed: false, reason: 'the request did not originate from the tailnet' };
  }

  // 2) The user's phone must be online on the VPN right now.
  let phoneOnline: boolean;
  try {
    phoneOnline = await isDeviceOnline(input.phoneHostname);
  } catch {
    return { allowed: false, reason: 'could not query the local tailscale daemon' };
  }
  if (!phoneOnline) {
    return { allowed: false, reason: 'your phone is not online on the VPN' };
  }

  return { allowed: true };
}
