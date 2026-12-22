import { NextResponse } from 'next/server';
import { bulkUpsertResidents } from '@/lib/db';
import { unauthorizedResponse, validateAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const body = await req.json();
    const result = await bulkUpsertResidents(body?.text || '');
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Bulk add failed' },
      { status: err?.status || 500 }
    );
  }
}
