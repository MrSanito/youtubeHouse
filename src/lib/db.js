// Server-side Redis state store using ioredis (singleton cached on globalThis for Next.js HMR).
// Reads REDIS_URL from server environment (.env.local) and starts cleanly EMPTY by default.

import crypto from 'node:crypto';
import Redis from 'ioredis';
import {
  COLOR_THEMES,
  commentsToLevel,
  computeStats,
  normalizeHandle,
} from './config.js';
import { getCityLayout } from './cityLayout.js';
import { DEMO_RESIDENTS } from './seed.js';

const KEY_RESIDENTS = 'yth:residents'; // Redis Hash: id -> JSON string
const KEY_META = 'yth:meta';           // Redis Hash: updatedAt, version

function getRedisClient() {
  const url = process.env.REDIS_URL;
  if (!url) {
    const err = new Error('REDIS_URL is not configured in environment (.env.local).');
    err.status = 500;
    throw err;
  }

  const g = globalThis;
  if (!g.__ytHouseRedis || g.__ytHouseRedisUrl !== url) {
    if (g.__ytHouseRedis) {
      g.__ytHouseRedis.disconnect();
    }
    const client = new Redis(url, {
      maxRetriesPerRequest: 3,
      connectTimeout: 10000,
      enableReadyCheck: true,
      lazyConnect: false,
      retryStrategy(times) {
        if (times > 5) return null;
        return Math.min(times * 400, 2000);
      },
    });
    client.on('error', (err) => {
      console.error('[YouTubeHouse Redis]', err?.message || err);
    });
    g.__ytHouseRedis = client;
    g.__ytHouseRedisUrl = url;
  }
  return g.__ytHouseRedis;
}

function makeId() {
  return `res_${crypto.randomBytes(6).toString('hex')}`;
}

function sanitizeColor(color) {
  if (typeof color === 'string' && COLOR_THEMES[color]) return color;
  return 'auto';
}

function sanitizeNote(note) {
  if (typeof note !== 'string') return '';
  return note.trim().slice(0, 180);
}

function normalizeResidentRecord(r) {
  const comments = Math.max(1, Math.min(999, Math.floor(Number(r.comments) || 1)));
  return {
    ...r,
    comments,
    level: commentsToLevel(comments),
    color: sanitizeColor(r.color),
    note: sanitizeNote(r.note),
  };
}

function pickAvailablePlotId(existingResidents, requestedPlotId = null) {
  const layout = getCityLayout();
  const occupied = new Set(existingResidents.map((r) => r.plotId));

  if (requestedPlotId && layout.plotMap.has(requestedPlotId) && !occupied.has(requestedPlotId)) {
    return requestedPlotId;
  }

  for (const plot of layout.plots) {
    if (!occupied.has(plot.id)) {
      return plot.id;
    }
  }
  return null;
}

function buildDemoRecords() {
  const now = Date.now();
  const list = [];
  for (let i = 0; i < DEMO_RESIDENTS.length; i++) {
    const item = DEMO_RESIDENTS[i];
    const plotId = pickAvailablePlotId(list);
    if (!plotId) break;
    const comments = Math.max(1, Math.min(999, Math.floor(item.comments || 1)));
    list.push({
      id: makeId(),
      handle: normalizeHandle(item.handle),
      comments,
      level: commentsToLevel(comments),
      note: sanitizeNote(item.note),
      color: sanitizeColor(item.color),
      plotId,
      createdAt: new Date(now - (DEMO_RESIDENTS.length - i) * 3600 * 1000).toISOString(),
      updatedAt: new Date(now - (DEMO_RESIDENTS.length - i) * 1800 * 1000).toISOString(),
    });
  }
  return list;
}

async function readAllResidents(redis) {
  const rawHash = await redis.hgetall(KEY_RESIDENTS);
  const residents = [];
  for (const val of Object.values(rawHash || {})) {
    try {
      const parsed = JSON.parse(val);
      if (parsed && parsed.id && parsed.handle) {
        residents.push(normalizeResidentRecord(parsed));
      }
    } catch {
      // Skip malformed entry safely
    }
  }
  residents.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  return residents;
}

async function touchMeta(redis, updatedAt = new Date().toISOString()) {
  await redis.hset(KEY_META, 'version', '1', 'updatedAt', updatedAt);
  // Invalidate cached snapshot immediately on any write
  globalThis.__ytHouseCache = null;
  return updatedAt;
}

export async function getRedisHealth() {
  const redis = getRedisClient();
  const start = Date.now();
  const pong = await redis.ping();
  const pingMs = Date.now() - start;
  const count = await redis.hlen(KEY_RESIDENTS);
  return {
    connected: pong === 'PONG',
    storage: 'redis',
    pingMs,
    count,
  };
}

export async function listResidents() {
  const redis = getRedisClient();
  const t0 = Date.now();
  const remoteUpdatedAt = (await redis.hget(KEY_META, 'updatedAt')) || '';
  const cached = globalThis.__ytHouseCache;

  // Fast path: 15-byte meta check avoids transferring full HGETALL over Redis Cloud on unchanged reads!
  if (cached && cached.url === process.env.REDIS_URL && cached.updatedAt === remoteUpdatedAt && remoteUpdatedAt !== '') {
    return {
      residents: cached.residents,
      stats: cached.stats,
      updatedAt: cached.updatedAt || null,
      storage: 'redis',
      cached: true,
      pingMs: Date.now() - t0,
    };
  }

  const residents = await readAllResidents(redis);
  const stats = computeStats(residents);
  const pingMs = Date.now() - t0;

  if (remoteUpdatedAt !== '') {
    globalThis.__ytHouseCache = {
      url: process.env.REDIS_URL,
      updatedAt: remoteUpdatedAt,
      residents,
      stats,
    };
  }

  return {
    residents,
    stats,
    updatedAt: remoteUpdatedAt || null,
    storage: 'redis',
    cached: false,
    pingMs,
  };
}

export async function upsertResident(input) {
  const redis = getRedisClient();
  const handle = normalizeHandle(input?.handle);
  if (!handle) {
    const err = new Error('Please enter a valid YouTube @handle.');
    err.status = 400;
    throw err;
  }

  const residents = await readAllResidents(redis);
  const lower = handle.toLowerCase();
  const existing = residents.find((r) => r.handle.toLowerCase() === lower);
  const incomingComments = Math.max(1, Math.min(999, Math.floor(Number(input?.comments) || 1)));
  const note = sanitizeNote(input?.note);
  const color = sanitizeColor(input?.color);
  const nowIso = new Date().toISOString();

  if (existing) {
    if (input?.mode === 'reject_duplicate') {
      const err = new Error(`@${existing.handle} already has a house in the city.`);
      err.status = 409;
      err.existing = existing;
      throw err;
    }

    const prevLevel = commentsToLevel(existing.comments);
    const nextComments =
      input?.mode === 'add_comments'
        ? Math.min(999, existing.comments + incomingComments)
        : incomingComments;
    const nextLevel = commentsToLevel(nextComments);

    const updated = {
      ...existing,
      handle,
      comments: nextComments,
      level: nextLevel,
      note: note || existing.note,
      color: input?.color ? color : existing.color,
      updatedAt: nowIso,
    };

    await redis.hset(KEY_RESIDENTS, updated.id, JSON.stringify(updated));
    await touchMeta(redis, nowIso);
    const nextList = residents.map((r) => (r.id === updated.id ? updated : r));

    return {
      action: 'updated',
      leveledUp: nextLevel > prevLevel,
      resident: updated,
      stats: computeStats(nextList),
      storage: 'redis',
    };
  }

  const plotId = pickAvailablePlotId(residents, input?.plotId || null);
  if (!plotId) {
    const err = new Error('All plots in the city grid are currently occupied!');
    err.status = 409;
    throw err;
  }

  const created = {
    id: makeId(),
    handle,
    comments: incomingComments,
    level: commentsToLevel(incomingComments),
    note,
    color,
    plotId,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await redis.hset(KEY_RESIDENTS, created.id, JSON.stringify(created));
  await touchMeta(redis, nowIso);
  residents.push(created);

  return {
    action: 'created',
    leveledUp: true,
    resident: created,
    stats: computeStats(residents),
    storage: 'redis',
  };
}

export async function updateResident(id, patch) {
  const redis = getRedisClient();
  const raw = await redis.hget(KEY_RESIDENTS, id);
  if (!raw) {
    const err = new Error('Resident not found in Redis.');
    err.status = 404;
    throw err;
  }

  const residents = await readAllResidents(redis);
  const prev = normalizeResidentRecord(JSON.parse(raw));
  const prevLevel = commentsToLevel(prev.comments);

  let nextHandle = prev.handle;
  if (typeof patch?.handle === 'string') {
    const cleaned = normalizeHandle(patch.handle);
    if (!cleaned) {
      const err = new Error('Handle cannot be empty.');
      err.status = 400;
      throw err;
    }
    const dupe = residents.find(
      (r) => r.id !== id && r.handle.toLowerCase() === cleaned.toLowerCase()
    );
    if (dupe) {
      const err = new Error(`@${dupe.handle} is already taken.`);
      err.status = 409;
      throw err;
    }
    nextHandle = cleaned;
  }

  let nextComments = prev.comments;
  if (typeof patch?.delta === 'number' && Number.isFinite(patch.delta)) {
    nextComments = Math.max(1, Math.min(999, prev.comments + Math.trunc(patch.delta)));
  } else if (patch?.comments !== undefined) {
    nextComments = Math.max(1, Math.min(999, Math.floor(Number(patch.comments) || 1)));
  }

  const nextLevel = commentsToLevel(nextComments);
  let nextPlotId = prev.plotId;
  if (patch?.plotId && patch.plotId !== prev.plotId) {
    const layout = getCityLayout();
    const occupied = residents.some((r) => r.id !== id && r.plotId === patch.plotId);
    if (layout.plotMap.has(patch.plotId) && !occupied) {
      nextPlotId = patch.plotId;
    }
  }

  const nowIso = new Date().toISOString();
  const updated = {
    ...prev,
    handle: nextHandle,
    comments: nextComments,
    level: nextLevel,
    note: patch?.note !== undefined ? sanitizeNote(patch.note) : prev.note,
    color: patch?.color !== undefined ? sanitizeColor(patch.color) : prev.color,
    plotId: nextPlotId,
    updatedAt: nowIso,
  };

  await redis.hset(KEY_RESIDENTS, updated.id, JSON.stringify(updated));
  await touchMeta(redis, nowIso);
  const nextList = residents.map((r) => (r.id === updated.id ? updated : r));

  return {
    resident: updated,
    leveledUp: nextLevel > prevLevel,
    commentsIncreased: nextComments > prev.comments,
    stats: computeStats(nextList),
    storage: 'redis',
  };
}

export async function deleteResident(id) {
  const redis = getRedisClient();
  const raw = await redis.hget(KEY_RESIDENTS, id);
  if (!raw) {
    const err = new Error('Resident not found.');
    err.status = 404;
    throw err;
  }
  const removed = JSON.parse(raw);
  await redis.hdel(KEY_RESIDENTS, id);
  await touchMeta(redis);
  const residents = await readAllResidents(redis);
  return {
    removed,
    stats: computeStats(residents),
    storage: 'redis',
  };
}

export function parseBulkLines(rawText) {
  if (typeof rawText !== 'string') return [];
  const lines = rawText.split(/\r?\n/);
  const parsed = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    let left = line;
    let note = '';
    const pipeIdx = line.indexOf('|');
    if (pipeIdx !== -1) {
      left = line.slice(0, pipeIdx).trim();
      note = line.slice(pipeIdx + 1).trim();
    }

    const parts = left.split(/\s+/).filter(Boolean);
    if (!parts.length) continue;

    const handle = normalizeHandle(parts[0]);
    if (!handle) continue;

    let count = 1;
    if (parts.length > 1) {
      const maybeNum = Number(parts[1]);
      if (Number.isFinite(maybeNum) && maybeNum >= 1) {
        count = Math.min(99, Math.floor(maybeNum));
      } else if (!note) {
        note = parts.slice(1).join(' ');
      }
    }

    parsed.push({ handle, count, note: sanitizeNote(note) });
  }
  return parsed;
}

export async function bulkUpsertResidents(rawText) {
  const entries = parseBulkLines(rawText);
  if (!entries.length) {
    const err = new Error('No valid handles found in the pasted text.');
    err.status = 400;
    throw err;
  }

  const redis = getRedisClient();
  const residents = await readAllResidents(redis);
  const nowIso = new Date().toISOString();
  let createdCount = 0;
  let updatedCount = 0;
  let skippedFull = 0;
  const touchedIds = new Set();
  const dirtyMap = {};

  for (const entry of entries) {
    const lower = entry.handle.toLowerCase();
    const idx = residents.findIndex((r) => r.handle.toLowerCase() === lower);
    if (idx !== -1) {
      const prev = residents[idx];
      const nextComments = Math.min(999, prev.comments + entry.count);
      const updated = {
        ...prev,
        comments: nextComments,
        level: commentsToLevel(nextComments),
        note: entry.note || prev.note,
        updatedAt: nowIso,
      };
      residents[idx] = updated;
      dirtyMap[updated.id] = JSON.stringify(updated);
      updatedCount += 1;
      touchedIds.add(updated.id);
    } else {
      const plotId = pickAvailablePlotId(residents);
      if (!plotId) {
        skippedFull += 1;
        continue;
      }
      const created = {
        id: makeId(),
        handle: entry.handle,
        comments: entry.count,
        level: commentsToLevel(entry.count),
        note: entry.note,
        color: 'auto',
        plotId,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      residents.push(created);
      dirtyMap[created.id] = JSON.stringify(created);
      createdCount += 1;
      touchedIds.add(created.id);
    }
  }

  if (Object.keys(dirtyMap).length) {
    const pipeline = redis.multi();
    pipeline.hset(KEY_RESIDENTS, dirtyMap);
    pipeline.hset(KEY_META, 'version', '1', 'updatedAt', nowIso);
    await pipeline.exec();
    globalThis.__ytHouseCache = null;
  }

  return {
    createdCount,
    updatedCount,
    skippedFull,
    touchedIds: Array.from(touchedIds),
    residents,
    stats: computeStats(residents),
    storage: 'redis',
  };
}

export async function replaceWithSeed() {
  const redis = getRedisClient();
  const seeded = buildDemoRecords();
  const nowIso = new Date().toISOString();
  const payload = {};
  for (const r of seeded) payload[r.id] = JSON.stringify(r);

  const pipeline = redis.multi();
  pipeline.del(KEY_RESIDENTS);
  if (seeded.length) pipeline.hset(KEY_RESIDENTS, payload);
  pipeline.hset(KEY_META, 'version', '1', 'updatedAt', nowIso);
  await pipeline.exec();
  globalThis.__ytHouseCache = null;

  return {
    residents: seeded,
    stats: computeStats(seeded),
    storage: 'redis',
  };
}

export async function clearAllResidents() {
  const redis = getRedisClient();
  const nowIso = new Date().toISOString();
  const pipeline = redis.multi();
  pipeline.del(KEY_RESIDENTS);
  pipeline.hset(KEY_META, 'version', '1', 'updatedAt', nowIso);
  await pipeline.exec();
  globalThis.__ytHouseCache = null;

  return {
    residents: [],
    stats: computeStats([]),
    storage: 'redis',
  };
}

export async function importResidents(items) {
  if (!Array.isArray(items)) {
    const err = new Error('Imported JSON must contain a residents array.');
    err.status = 400;
    throw err;
  }

  const redis = getRedisClient();
  const layout = getCityLayout();
  const usedHandles = new Set();
  const list = [];
  const nowIso = new Date().toISOString();

  for (const raw of items) {
    const handle = normalizeHandle(raw?.handle);
    if (!handle) continue;
    const lower = handle.toLowerCase();
    if (usedHandles.has(lower)) continue;

    const requested = raw?.plotId && layout.plotMap.has(raw.plotId) ? raw.plotId : null;
    const plotId = pickAvailablePlotId(list, requested);
    if (!plotId) break;

    const comments = Math.max(1, Math.min(999, Math.floor(Number(raw?.comments) || 1)));
    usedHandles.add(lower);
    list.push({
      id: typeof raw?.id === 'string' && raw.id.length > 3 ? raw.id : makeId(),
      handle,
      comments,
      level: commentsToLevel(comments),
      note: sanitizeNote(raw?.note),
      color: sanitizeColor(raw?.color),
      plotId,
      createdAt: typeof raw?.createdAt === 'string' ? raw.createdAt : nowIso,
      updatedAt: nowIso,
    });
  }

  const payload = {};
  for (const r of list) payload[r.id] = JSON.stringify(r);

  const pipeline = redis.multi();
  pipeline.del(KEY_RESIDENTS);
  if (list.length) pipeline.hset(KEY_RESIDENTS, payload);
  pipeline.hset(KEY_META, 'version', '1', 'updatedAt', nowIso);
  await pipeline.exec();
  globalThis.__ytHouseCache = null;

  return {
    residents: list,
    stats: computeStats(list),
    storage: 'redis',
  };
}
