import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createSessionToken, verifyAdminKey } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  try {
    const body = await req.json();
    const key = body?.key || '';
    if (!verifyAdminKey(key)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid admin key. Please try again.' },
        { status: 401 }
      );
    }

    const token = createSessionToken();
    const res = NextResponse.json({ ok: true, authenticated: true });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
      secure: process.env.NODE_ENV === 'production' && req.headers.get('x-forwarded-proto') === 'https',
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Login failed' },
      { status: err?.status || 500 }
    );
  }
}
