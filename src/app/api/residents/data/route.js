import { NextResponse } from 'next/server';
import {
  clearAllResidents,
  importResidents,
  listResidents,
  replaceWithSeed,
} from '@/lib/db';
import { unauthorizedResponse, validateAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const data = await listResidents();
    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="youtube-house-city.json"',
      },
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Export failed' },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const body = await req.json();
    const action = body?.action;
    if (action === 'seed') {
      const res = await replaceWithSeed();
      return NextResponse.json({ ok: true, ...res });
    }
    if (action === 'clear') {
      const res = await clearAllResidents();
      return NextResponse.json({ ok: true, ...res });
    }
    if (action === 'import') {
      const items = Array.isArray(body?.residents) ? body.residents : body?.data?.residents;
      const res = await importResidents(items);
      return NextResponse.json({ ok: true, ...res });
    }
    return NextResponse.json({ ok: false, error: 'Unknown action' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Action failed' },
      { status: err?.status || 500 }
    );
  }
}
