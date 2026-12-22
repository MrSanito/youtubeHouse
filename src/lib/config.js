// Shared city, house-level, and palette configuration used by both server DB and 3D engine.

export const MAX_LEVEL = 5;

export const LEVELS = {
  1: {
    level: 1,
    name: 'Starter Cottage',
    shortName: 'Cottage',
    minComments: 1,
    description: 'Cozy pitched-roof home with lawn, hedge & mailbox',
    badgeBg: '#22c55e',
    badgeText: '#ffffff',
  },
  2: {
    level: 2,
    name: 'Family Home',
    shortName: 'Family',
    minComments: 2,
    description: 'Two-story home with garage, porch & driveway',
    badgeBg: '#0ea5e9',
    badgeText: '#ffffff',
  },
  3: {
    level: 3,
    name: 'Modern Villa',
    shortName: 'Villa',
    minComments: 3,
    description: 'Contemporary balcony duplex with turquoise mini-pool',
    badgeBg: '#f59e0b',
    badgeText: '#ffffff',
  },
  4: {
    level: 4,
    name: 'Boutique Apartment',
    shortName: 'Apartment',
    minComments: 4,
    description: 'Glass mid-rise tower with green balcony planters',
    badgeBg: '#8b5cf6',
    badgeText: '#ffffff',
  },
  5: {
    level: 5,
    name: 'Iconic Skyscraper',
    shortName: 'Skyscraper',
    minComments: 5,
    description: 'Stepped glass spire, reflecting pools & glowing crown',
    badgeBg: '#ff4e3a',
    badgeText: '#ffffff',
  },
};

export const COLOR_THEMES = {
  auto: { id: 'auto', label: 'Auto', swatch: 'conic-gradient(#ff4e3a,#f59e0b,#22c55e,#0ea5e9,#8b5cf6,#ff4e3a)', roof: null, wall: null, accent: null },
  crimson: { id: 'crimson', label: 'Crimson', swatch: '#dc2626', roof: 0xdc2626, wall: 0xf7efe8, accent: 0xf87171 },
  coral: { id: 'coral', label: 'Coral', swatch: '#ff5d47', roof: 0xf25f4c, wall: 0xfff3eb, accent: 0xff8b73 },
  amber: { id: 'amber', label: 'Amber', swatch: '#f59e0b', roof: 0xe69517, wall: 0xfff8e7, accent: 0xfbbf24 },
  emerald: { id: 'emerald', label: 'Emerald', swatch: '#10b981', roof: 0x169c6f, wall: 0xedf8f2, accent: 0x34d399 },
  teal: { id: 'teal', label: 'Teal', swatch: '#0d9488', roof: 0x0f8b80, wall: 0xebf6f5, accent: 0x2dd4bf },
  sky: { id: 'sky', label: 'Sky', swatch: '#0284c7', roof: 0x1c7cc7, wall: 0xedf5fc, accent: 0x38bdf8 },
  indigo: { id: 'indigo', label: 'Indigo', swatch: '#4f46e5', roof: 0x4540c9, wall: 0xefeffb, accent: 0x818cf8 },
  violet: { id: 'violet', label: 'Violet', swatch: '#9333ea', roof: 0x8432cf, wall: 0xf6effc, accent: 0xc084fc },
  rose: { id: 'rose', label: 'Rose', swatch: '#e11d48', roof: 0xc82857, wall: 0xfcf0f4, accent: 0xfb7185 },
};

export const AUTO_PALETTES = [
  { roof: 0xdc3b48, wall: 0xf4eee6, accent: 0xff6b72 },
  { roof: 0x2675c9, wall: 0xedf4fa, accent: 0x5ca8f5 },
  { roof: 0x169873, wall: 0xecf6f1, accent: 0x3fd0a3 },
  { roof: 0xe6961e, wall: 0xfff6e5, accent: 0xffbd4f },
  { roof: 0x6b3ec7, wall: 0xf2eefb, accent: 0xa179f0 },
  { roof: 0xe8643c, wall: 0xfcf1ea, accent: 0xff926b },
  { roof: 0x0e8aa1, wall: 0xeaf6f9, accent: 0x42c2d9 },
  { roof: 0xbe3477, wall: 0xf9eff4, accent: 0xec6ea9 },
  { roof: 0x3f8f34, wall: 0xf0f7ec, accent: 0x73c964 },
  { roof: 0x384d78, wall: 0xeff2f7, accent: 0x6d89bd },
];

export const CAR_PAINTS = [
  { name: 'YouTube Red', hex: 0xff2d46 },
  { name: 'Sunburst', hex: 0xffb703 },
  { name: 'Electric Blue', hex: 0x2589ff },
  { name: 'Mint Turbo', hex: 0x14c48a },
  { name: 'Hyper Violet', hex: 0x8b46ff },
  { name: 'Pearl White', hex: 0xf3f6fa },
];

export function commentsToLevel(comments) {
  const n = Math.max(1, Math.floor(Number(comments) || 1));
  return Math.min(MAX_LEVEL, n);
}

export function normalizeHandle(raw) {
  if (typeof raw !== 'string') return '';
  let h = raw.trim().replace(/^@+/, '').replace(/\s+/g, '_');
  h = h.replace(/[^a-zA-Z0-9._-]/g, '');
  return h.slice(0, 36);
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function resolveResidentPalette(resident) {
  const theme = resident?.color && COLOR_THEMES[resident.color];
  if (theme && theme.roof !== null) {
    return { roof: theme.roof, wall: theme.wall, accent: theme.accent };
  }
  const idx = hashString((resident?.handle || 'user').toLowerCase()) % AUTO_PALETTES.length;
  return AUTO_PALETTES[idx];
}

export function computeStats(residents) {
  const byLevel = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  let totalComments = 0;
  for (const r of residents) {
    const lvl = commentsToLevel(r.comments);
    byLevel[lvl] += 1;
    totalComments += Math.max(1, Math.floor(Number(r.comments) || 1));
  }
  return {
    houses: residents.length,
    totalComments,
    byLevel,
  };
}
