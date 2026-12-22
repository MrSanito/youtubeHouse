import { NextResponse } from 'next/server';
import { getRedisHealth, listResidents } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const [health, data] = await Promise.all([getRedisHealth(), listResidents()]);
    return NextResponse.json({
      ok: true,
      service: 'youtube-house-city',
      redis: health,
      stats: data.stats,
      updatedAt: data.updatedAt,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, storage: 'redis', error: err?.message || 'Redis health check failed' },
      { status: 500 }
    );
  }
}
