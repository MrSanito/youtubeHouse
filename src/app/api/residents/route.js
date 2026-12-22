import { NextResponse } from 'next/server';
import { listResidents, upsertResident } from '@/lib/db';
import { unauthorizedResponse, validateAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  try {
    const data = await listResidents();
    const etag = `W/"${data.updatedAt || 'empty'}_${data.stats?.houses || 0}"`;
    if (req.headers.get('if-none-match') === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: { ETag: etag, 'Cache-Control': 'no-cache' },
      });
    }
    return NextResponse.json(
      { ok: true, ...data },
      { headers: { ETag: etag, 'Cache-Control': 'no-cache' } }
    );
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
