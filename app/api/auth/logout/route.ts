import { NextResponse } from 'next/server';
import { getSession } from '@/src/lib/session';

export const runtime = 'nodejs';

export async function POST() {
  const session = await getSession();
  session.destroy();
  return NextResponse.json({ ok: true });
}
