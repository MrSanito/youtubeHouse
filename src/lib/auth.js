// Server-side admin key validation & HMAC-signed HttpOnly session cookie helpers.
// Reads ADMIN_KEY strictly from server environment (.env.local).

import crypto from 'node:crypto';
import { cookies } from 'next/headers';

export const ADMIN_COOKIE_NAME = 'yth_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

function getAdminKey() {
  const key = process.env.ADMIN_KEY;
  if (!key || !key.trim()) {
    const err = new Error('ADMIN_KEY is not configured in server environment (.env.local).');
    err.status = 500;
    throw err;
  }
  return key.trim();
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function verifyAdminKey(candidate) {
  if (typeof candidate !== 'string' || !candidate.trim()) return false;
  const expected = getAdminKey();
  return safeEqual(candidate.trim(), expected);
}

export function createSessionToken() {
  const secret = getAdminKey();
  const exp = String(Date.now() + SESSION_TTL_MS);
  const sig = crypto.createHmac('sha256', secret).update(`yth-admin:${exp}`).digest('hex');
  return `${exp}.${sig}`;
}

export function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return false;
  const [expStr, sig] = token.split('.');
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp || !sig) return false;
  const secret = getAdminKey();
  const expectedSig = crypto.createHmac('sha256', secret).update(`yth-admin:${expStr}`).digest('hex');
  return safeEqual(sig, expectedSig);
}

export async function isServerAdminAuthenticated() {
  try {
    const store = await cookies();
    const token = store.get(ADMIN_COOKIE_NAME)?.value;
    return verifySessionToken(token);
  } catch {
    return false;
  }
}

export async function validateAdminRequest(req) {
  // 1. Explicit header x-admin-key
  const headerKey = req.headers.get('x-admin-key');
  if (headerKey && verifyAdminKey(headerKey)) {
    return true;
  }

  // 2. Authorization: Bearer <key>
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (verifyAdminKey(bearer)) return true;
  }

  // 3. HttpOnly signed cookie from /admin login
  try {
    const cookieVal = req.cookies?.get?.(ADMIN_COOKIE_NAME)?.value;
    if (verifySessionToken(cookieVal)) return true;
  } catch {
    // ignore
  }

  const store = await cookies();
  const token = store.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export function unauthorizedResponse(message = 'Admin key required. Sign in at /admin or provide x-admin-key.') {
  return new Response(JSON.stringify({ ok: false, error: message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
