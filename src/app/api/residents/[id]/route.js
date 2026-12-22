import { NextResponse } from 'next/server';
import { deleteResident, updateResident } from '@/lib/db';
import { unauthorizedResponse, validateAdminRequest } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req, context) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const { id } = await context.params;
    const body = await req.json();
    const result = await updateResident(id, body);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to update resident' },
      { status: err?.status || 500 }
    );
  }
}

export async function DELETE(req, context) {
  const allowed = await validateAdminRequest(req);
  if (!allowed) return unauthorizedResponse();

  try {
    const { id } = await context.params;
    const result = await deleteResident(id);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to delete resident' },
      { status: err?.status || 500 }
    );
  }
}
