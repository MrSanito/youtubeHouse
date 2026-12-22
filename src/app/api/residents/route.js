import { NextResponse } from 'next/server';
import { listResidents, upsertResident } from '@/lib/db';
import { unauthorizedResponse, validateAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await listResidents();
    return NextResponse.json({ ok: true, ...data });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to load residents' },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const body = await req.json();
    const result = await upsertResident(body);
    return NextResponse.json(
      { ok: true, ...result },
      { status: result.action === 'created' ? 201 : 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err?.message || 'Failed to save resident',
        existing: err?.existing || null,
      },
      { status: err?.status || 500 }
    );
  }
}
