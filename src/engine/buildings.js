// High-craft procedural low-poly architecture for Levels 1-5, Central Plaza,
// North River Pavilion, and Community Parks. All buildings face +Z.

import * as THREE from 'three';
import { commentsToLevel, hashString, resolveResidentPalette } from '@/lib/config';

export function createBuildingMaterials() {
  return {
    windowDay: new THREE.MeshStandardMaterial({
      color: 0x3b6682,
      emissive: 0xffd98a,
      emissiveIntensity: 0,
      roughness: 0.22,
      metalness: 0.45,
      flatShading: true,
    }),
    windowSky: new THREE.MeshStandardMaterial({
      color: 0x7eb8d6,
      emissive: 0xffe29c,
      emissiveIntensity: 0,
      roughness: 0.14,
      metalness: 0.62,
      flatShading: true,
    }),
    beaconMat: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
    crownGlowMat: new THREE.MeshStandardMaterial({
      color: 0xffdf59,
      emissive: 0xffb703,
      emissiveIntensity: 0.25,
      roughness: 0.22,
      metalness: 0.58,
    }),
    porchLampMat: new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffcb66,
      emissiveIntensity: 0.18,
      roughness: 0.2,
    }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xe4e8ec, roughness: 0.86, flatShading: true }),
    marble: new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.55, flatShading: true }),
    stonePlinth: new THREE.MeshStandardMaterial({ color: 0xb7bdc4, roughness: 0.88, flatShading: true }),
    trimWhite: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.68, flatShading: true }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x3c424a, roughness: 0.82, flatShading: true }),
    brick: new THREE.MeshStandardMaterial({ color: 0xb8523d, roughness: 0.9, flatShading: true }),
    steel: new THREE.MeshStandardMaterial({ color: 0xc2d0db, roughness: 0.32, metalness: 0.55, flatShading: true }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xebf2f7, roughness: 0.18, metalness: 0.85 }),
    woodDoor: new THREE.MeshStandardMaterial({ color: 0x7c4521, roughness: 0.78, flatShading: true }),
    woodAccent: new THREE.MeshStandardMaterial({ color: 0xb87b44, roughness: 0.76, flatShading: true }),
    woodDeck: new THREE.MeshStandardMaterial({ color: 0xc9965c, roughness: 0.82, flatShading: true }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x2d8d3a, roughness: 0.9, flatShading: true }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x3aa640, roughness: 0.84, flatShading: true }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x52c24b, roughness: 0.84, flatShading: true }),
    foliagePine: new THREE.MeshStandardMaterial({ color: 0x23753d, roughness: 0.88, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.92, flatShading: true }),
    mailboxRed: new THREE.MeshStandardMaterial({ color: 0xeb4034, roughness: 0.52, flatShading: true }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x22c7eb,
      emissive: 0x0e89ab,
      emissiveIntensity: 0.16,
      roughness: 0.12,
      metalness: 0.2,
      flatShading: true,
    }),
    glassRail: new THREE.MeshStandardMaterial({
      color: 0xa6e1f4,
      transparent: true,
      opacity: 0.58,
      roughness: 0.1,
      metalness: 0.35,
    }),
    solarPanel: new THREE.MeshStandardMaterial({
      color: 0x1b3459,
      roughness: 0.2,
      metalness: 0.7,
      flatShading: true,
    }),
    lawnDark: new THREE.MeshStandardMaterial({ color: 0x76c954, roughness: 0.95, flatShading: true }),
    ytRed: new THREE.MeshStandardMaterial({
      color: 0xff2b34,
      emissive: 0xff1c25,
      emissiveIntensity: 0.2,
      roughness: 0.3,
      flatShading: true,
    }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.28, metalness: 0.7, flatShading: true }),
    garageDoor: new THREE.MeshStandardMaterial({ color: 0xe3e8ee, roughness: 0.62, flatShading: true }),
    flowerPink: new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.75, flatShading: true }),
    flowerGold: new THREE.MeshStandardMaterial({ color: 0xffd147, roughness: 0.75, flatShading: true }),
    flowerPurple: new THREE.MeshStandardMaterial({ color: 0xb175ff, roughness: 0.75, flatShading: true }),
    umbrellaCoral: new THREE.MeshStandardMaterial({ color: 0xff5a45, roughness: 0.65, flatShading: true }),
    roofCache: new Map(),
    wallCache: new Map(),
    accentCache: new Map(),
  };
}

function getCachedMat(cache, hex, props = {}) {
  if (!cache.has(hex)) {
    cache.set(hex, new THREE.MeshStandardMaterial({ color: hex, flatShading: true, ...props }));
  }
  return cache.get(hex);
}

const gableCache = new Map();
function createGableGeo(width, height, depth) {
  const key = `${width.toFixed(2)}_${height.toFixed(2)}_${depth.toFixed(2)}`;
  if (gableCache.has(key)) return gableCache.get(key);
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(0, height);
  shape.lineTo(width / 2, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  gableCache.set(key, geo);
  return geo;
}

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 7);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);
const dodecaGeo = new THREE.DodecahedronGeometry(1, 0);

function addBox(parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

// Architectural framed window with white sill, outer molding, and cross mullions
function addFramedWindow(parent, w, h, x, y, z, ry, mats, glassMat = mats.windowDay, shutterMat = null, flowerBox = false) {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = ry;

  // Outer white casing & projecting sill
  addBox(wg, w + 0.24, h + 0.22, 0.14, 0, 0, 0, mats.trimWhite, false, false);
  addBox(wg, w + 0.36, 0.12, 0.24, 0, -h / 2 - 0.1, 0.06, mats.trimWhite, false, false);
  // Glass pane
  addBox(wg, w, h, 0.16, 0, 0, 0.015, glassMat, false, false);
  // Cross mullions
  addBox(wg, 0.07, h, 0.18, 0, 0, 0.025, mats.trimWhite, false, false);
  addBox(wg, w, 0.07, 0.18, 0, 0, 0.025, mats.trimWhite, false, false);

  if (shutterMat) {
    addBox(wg, 0.3, h + 0.08, 0.1, -w / 2 - 0.24, 0, 0.04, shutterMat, false, false);
    addBox(wg, 0.3, h + 0.08, 0.1, w / 2 + 0.24, 0, 0.04, shutterMat, false, false);
  }
  if (flowerBox) {
    addBox(wg, w + 0.18, 0.24, 0.3, 0, -h / 2 - 0.22, 0.16, mats.woodDoor, false, false);
    for (let i = -1; i <= 1; i++) {
      const f = new THREE.Mesh(icosaGeo, i === 0 ? mats.flowerGold : mats.flowerPink);
      f.scale.set(0.16, 0.13, 0.16);
      f.position.set(i * (w * 0.28), -h / 2 - 0.05, 0.2);
      wg.add(f);
    }
  }
  parent.add(wg);
  return wg;
}

function addDetailedTree(parent, x, z, scale, mats, variant = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (variant % 3 === 1) {
    // Tiered conifer / pine tree
    const trunk = new THREE.Mesh(cylGeo, mats.trunk);
    trunk.scale.set(0.2 * scale, 1.4 * scale, 0.2 * scale);
    trunk.position.y = 0.7 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    for (let t = 0; t < 3; t++) {
      const tier = new THREE.Mesh(coneGeo, t === 2 ? mats.foliage2 : mats.foliagePine);
      const r = (1.35 - t * 0.28) * scale;
      tier.scale.set(r, 1.55 * scale, r);
      tier.position.y = (1.9 + t * 0.95) * scale;
      tier.castShadow = true;
      g.add(tier);
    }
  } else if (variant % 3 === 2) {
    // Stylized rounded ornamental palm / cypress cluster
    const trunk = new THREE.Mesh(cylGeo, mats.trunk);
    trunk.scale.set(0.18 * scale, 2.3 * scale, 0.18 * scale);
    trunk.position.y = 1.15 * scale;
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const frond = new THREE.Mesh(boxGeo, i % 2 === 0 ? mats.foliage2 : mats.foliage1);
      frond.scale.set(0.55 * scale, 0.16 * scale, 1.65 * scale);
      frond.position.set(Math.sin(a) * 0.7 * scale, 2.35 * scale, Math.cos(a) * 0.7 * scale);
      frond.rotation.y = a;
      frond.rotation.x = 0.35;
      frond.castShadow = true;
      g.add(frond);
    }
    const top = new THREE.Mesh(dodecaGeo, mats.foliage2);
    top.scale.set(0.45 * scale, 0.35 * scale, 0.45 * scale);
    top.position.y = 2.6 * scale;
    g.add(top);
  } else {
    // Multi-puff deciduous oak tree
    const trunk = new THREE.Mesh(cylGeo, mats.trunk);
    trunk.scale.set(0.24 * scale, 1.85 * scale, 0.24 * scale);
    trunk.position.y = 0.92 * scale;
    trunk.castShadow = true;
    g.add(trunk);

    const puffs = [
      [0, 2.55, 0, 1.12, mats.foliage1],
      [-0.65, 2.25, 0.35, 0.78, mats.foliage2],
      [0.62, 2.3, -0.3, 0.82, mats.foliage1],
      [0.15, 3.05, 0.1, 0.72, mats.foliage2],
    ];
    for (const [px, py, pz, ps, mat] of puffs) {
      const m = new THREE.Mesh(dodecaGeo, mat);
      m.scale.setScalar(ps * scale);
      m.position.set(px * scale, py * scale, pz * scale);
      m.castShadow = true;
      g.add(m);
    }
  }
  parent.add(g);
}

function addMailbox(parent, x, z, mats) {
  addBox(parent, 0.14, 1.15, 0.14, x, 0.58, z, mats.stoneDark, false, false);
  addBox(parent, 0.46, 0.32, 0.68, x, 1.2, z, mats.mailboxRed, false, false);
  addBox(parent, 0.08, 0.28, 0.08, x + 0.25, 1.32, z + 0.12, mats.gold, false, false);
}

function addHedgeBorderWithPosts(parent, mats, width = 12.8, depth = 14.6) {
  // Low front hedges with stone gate pillars flanking walkway
  addBox(parent, 3.4, 0.74, 0.64, -width / 2 + 1.9, 0.37, depth / 2 - 0.35, mats.hedge);
  addBox(parent, 3.4, 0.74, 0.64, width / 2 - 1.9, 0.37, depth / 2 - 0.35, mats.hedge);
  addBox(parent, 0.55, 0.68, depth - 1.1, -width / 2 + 0.28, 0.34, -0.2, mats.hedge);
  addBox(parent, 0.55, 0.68, depth - 1.1, width / 2 - 0.28, 0.34, -0.2, mats.hedge);
  addBox(parent, 0.55, 0.68, width - 0.4, 0, 0.34, -depth / 2 + 0.28, mats.hedge);

  // Cute stone gate posts flanking front entrance
  for (const sx of [-1.45, 1.45]) {
    addBox(parent, 0.62, 1.15, 0.62, sx, 0.58, depth / 2 - 0.35, mats.marble);
    addBox(parent, 0.74, 0.18, 0.74, sx, 1.22, depth / 2 - 0.35, mats.stonePlinth);
  }
}

function addDoor(parent, x, y, z, mats, awningMat = null) {
  addBox(parent, 1.44, 2.22, 0.14, x, y, z, mats.trimWhite, false, false);
  addBox(parent, 1.2, 2.02, 0.18, x, y - 0.05, z + 0.02, mats.woodDoor, false, false);
  addBox(parent, 0.12, 0.12, 0.1, x + 0.38, y - 0.1, z + 0.14, mats.gold, false, false);
  // Warm entry porch globe light
  const globe = new THREE.Mesh(icosaGeo, mats.porchLampMat);
  globe.scale.setScalar(0.14);
  globe.position.set(x - 0.92, y + 0.62, z + 0.18);
  parent.add(globe);
  if (awningMat) {
    addBox(parent, 2.2, 0.18, 1.15, x, y + 1.25, z + 0.55, awningMat);
  }
}

function addParkBench(parent, x, z, ry, mats) {
  const b = new THREE.Group();
  b.position.set(x, 0, z);
  b.rotation.y = ry;
  addBox(b, 2.4, 0.16, 0.7, 0, 0.52, 0, mats.woodDeck);
  addBox(b, 2.4, 0.62, 0.14, 0, 0.9, -0.32, mats.woodDeck);
  for (const sx of [-0.95, 0.95]) {
    addBox(b, 0.16, 0.55, 0.65, sx, 0.28, 0, mats.stoneDark, false, false);
  }
  parent.add(b);
}

// ------------------------------------------------------------------
// LEVEL 1 — Starter Cottage (1 comment)
// ------------------------------------------------------------------
function buildLevel1(group, pal, mats, seed) {
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.72 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.85 });
  const shutterMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.7 });

  addBox(group, 13.0, 0.08, 15.0, 0, 0.04, 0, mats.lawnDark, false, true);
  // Stepping stones walkway
  for (let i = 0; i < 4; i++) {
    addBox(group, 1.5, 0.1, 0.95, (i % 2 === 0 ? -0.1 : 0.1), 0.05, 3.3 + i * 1.25, mats.marble, false, true);
  }
  addHedgeBorderWithPosts(group, mats);

  // Stone foundation plinth + cottage body
  addBox(group, 7.6, 0.48, 6.4, 0, 0.24, -0.8, mats.stonePlinth);
  addBox(group, 7.1, 3.25, 5.9, 0, 2.08, -0.8, wallMat);

  // Gable roof with overhanging fascia eaves + ridge cap
  const roof = new THREE.Mesh(createGableGeo(8.35, 2.55, 6.85), roofMat);
  roof.position.set(0, 3.68, -0.8);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);
  addBox(group, 0.35, 0.24, 6.95, 0, 6.2, -0.8, mats.trimWhite, false, false);

  // Brick chimney with terracotta pot cap
  addBox(group, 0.82, 1.9, 0.82, 2.0, 4.9, -1.8, mats.brick);
  addBox(group, 1.0, 0.22, 1.0, 2.0, 5.9, -1.8, mats.stoneDark);

  // Entry stoop + door + warm light + awning
  addBox(group, 2.3, 0.32, 1.35, 0, 0.24, 2.65, mats.marble);
  addDoor(group, 0, 1.48, 2.15, mats, roofMat);

  // Framed cross-mullion windows with shutters & front flower boxes
  addFramedWindow(group, 1.25, 1.12, -2.2, 2.25, 2.17, 0, mats, mats.windowDay, shutterMat, true);
  addFramedWindow(group, 1.25, 1.12, 2.2, 2.25, 2.17, 0, mats, mats.windowDay, shutterMat, true);
  addFramedWindow(group, 1.4, 1.1, -1.7, 2.25, -3.77, Math.PI, mats, mats.windowDay);
  addFramedWindow(group, 1.4, 1.1, 1.7, 2.25, -3.77, Math.PI, mats, mats.windowDay);
  addFramedWindow(group, 1.4, 1.1, -3.57, 2.25, -0.8, -Math.PI / 2, mats, mats.windowDay, shutterMat);
  addFramedWindow(group, 1.4, 1.1, 3.57, 2.25, -0.8, Math.PI / 2, mats, mats.windowDay, shutterMat);

  // Attic circular vent detail on front gable
  const attic = new THREE.Mesh(cylGeo, mats.windowDay);
  attic.rotation.x = Math.PI / 2;
  attic.scale.set(0.45, 0.16, 0.45);
  attic.position.set(0, 4.75, 2.6);
  group.add(attic);

  addMailbox(group, 2.35, 6.75, mats);
  addDetailedTree(group, -4.55, 3.85, 0.92, mats, seed);
  // Colorful flowerbed
  for (let i = 0; i < 3; i++) {
    const fl = new THREE.Mesh(icosaGeo, i === 1 ? mats.flowerGold : i === 0 ? mats.flowerPink : mats.flowerPurple);
    fl.scale.set(0.42, 0.28, 0.42);
    fl.position.set(2.3 + i * 0.72, 0.3, 3.8);
    group.add(fl);
  }

  return { labelHeight: 7.7, colliderW: 4.3, colliderD: 4.0, roofY: 6.4 };
}

// ------------------------------------------------------------------
// LEVEL 2 — Two-Story Family Home (2 comments)
// ------------------------------------------------------------------
function buildLevel2(group, pal, mats, seed) {
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.68 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.84 });
  const shutterMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.68 });

  addBox(group, 13.0, 0.08, 15.0, 0, 0.04, 0, mats.lawnDark, false, true);
  addBox(group, 3.8, 0.1, 7.0, 3.5, 0.05, 4.2, mats.concrete, false, true);
  addBox(group, 1.75, 0.1, 5.2, -1.65, 0.05, 5.0, mats.marble, false, true);
  addHedgeBorderWithPosts(group, mats);

  // Two-story body with stone wainscot & mid-floor molding
  addBox(group, 7.9, 0.55, 6.7, -1.35, 0.28, -1.0, mats.stonePlinth);
  addBox(group, 7.5, 5.9, 6.3, -1.35, 3.45, -1.0, wallMat);
  addBox(group, 7.82, 0.28, 6.62, -1.35, 3.35, -1.0, mats.trimWhite);

  const mainRoof = new THREE.Mesh(createGableGeo(8.6, 2.75, 7.2), roofMat);
  mainRoof.position.set(-1.35, 6.38, -1.0);
  mainRoof.castShadow = true;
  mainRoof.receiveShadow = true;
  group.add(mainRoof);
  addBox(group, 0.35, 0.24, 7.3, -1.35, 9.1, -1.0, mats.trimWhite, false, false);

  // Chimney
  addBox(group, 0.85, 2.2, 0.85, -3.5, 7.7, -2.5, mats.brick);
  addBox(group, 1.05, 0.24, 1.05, -3.5, 8.85, -2.5, mats.stoneDark);

  // Attached garage wing with paneled door & awning
  addBox(group, 4.0, 3.5, 5.6, 3.5, 1.95, -0.4, wallMat);
  const garRoof = new THREE.Mesh(createGableGeo(4.65, 1.38, 6.2), roofMat);
  garRoof.position.set(3.5, 3.7, -0.4);
  garRoof.castShadow = true;
  group.add(garRoof);
  addBox(group, 2.95, 2.38, 0.16, 3.5, 1.4, 2.42, mats.garageDoor, false, false);
  for (let row = 0; row < 3; row++) {
    addBox(group, 2.8, 0.06, 0.2, 3.5, 0.85 + row * 0.65, 2.43, mats.stonePlinth, false, false);
  }
  addBox(group, 3.1, 0.22, 0.5, 3.5, 2.7, 2.55, roofMat);

  // Covered front porch with columns & balustrade railing
  addBox(group, 3.9, 0.38, 1.85, -1.65, 0.28, 2.95, mats.marble);
  addBox(group, 4.2, 0.26, 2.05, -1.65, 3.15, 3.05, roofMat);
  addBox(group, 4.05, 0.14, 1.92, -1.65, 2.98, 3.0, mats.trimWhite, false, false);
  for (const sx of [-3.35, 0.05]) {
    addBox(group, 0.26, 2.75, 0.26, sx, 1.65, 3.72, mats.trimWhite);
  }
  addBox(group, 1.0, 0.62, 0.12, -2.85, 0.78, 3.72, mats.trimWhite, false, false);
  addBox(group, 1.0, 0.62, 0.12, -0.45, 0.78, 3.72, mats.trimWhite, false, false);
  addDoor(group, -1.65, 1.52, 2.16, mats);

  // Framed windows ground & upper
  addFramedWindow(group, 1.35, 1.25, -3.75, 2.1, 2.17, 0, mats, mats.windowDay, shutterMat, true);
  addFramedWindow(group, 1.32, 1.25, -3.65, 4.95, 2.17, 0, mats, mats.windowDay, shutterMat);
  addFramedWindow(group, 1.32, 1.25, -1.35, 4.95, 2.17, 0, mats, mats.windowDay, shutterMat);
  addFramedWindow(group, 1.32, 1.25, 0.95, 4.95, 2.17, 0, mats, mats.windowDay, shutterMat);
  addFramedWindow(group, 1.75, 1.2, -3.2, 4.95, -4.17, Math.PI, mats, mats.windowDay);
  addFramedWindow(group, 1.75, 1.2, 0.6, 4.95, -4.17, Math.PI, mats, mats.windowDay);
  addFramedWindow(group, 1.65, 1.2, -5.12, 4.95, -1.0, -Math.PI / 2, mats, mats.windowDay, shutterMat);

  // Side AC unit detail + backyard wooden deck
  addBox(group, 0.95, 0.85, 0.72, -5.45, 0.65, -2.5, mats.concrete);
  addBox(group, 4.8, 0.2, 2.6, -1.5, 0.16, -5.4, mats.woodDeck);

  addMailbox(group, -2.95, 6.75, mats);
  addDetailedTree(group, -4.8, 4.35, 1.02, mats, seed);
  addDetailedTree(group, 4.95, -4.85, 0.9, mats, seed + 1);

  return { labelHeight: 10.6, colliderW: 5.9, colliderD: 4.5, roofY: 9.2 };
}

// ------------------------------------------------------------------
// LEVEL 3 — Modern Contemporary Villa (3 comments)
// ------------------------------------------------------------------
function buildLevel3(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.5 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.78 });

  addBox(group, 13.0, 0.1, 15.0, 0, 0.05, 0, mats.lawnDark, false, true);
  addBox(group, 12.4, 0.14, 13.2, 0, 0.07, -0.4, mats.marble, false, true);
  // Minimalist perimeter low wall with recessed entry pillar lighting
  for (const sx of [-1, 1]) {
    addBox(group, 4.0, 1.05, 0.48, sx * 4.3, 0.52, 6.9, mats.trimWhite);
    addBox(group, 0.75, 1.65, 0.75, sx * 2.15, 0.82, 6.9, mats.stoneDark);
    const gl = new THREE.Mesh(icosaGeo, mats.porchLampMat);
    gl.scale.setScalar(0.18);
    gl.position.set(sx * 2.15, 1.75, 6.9);
    group.add(gl);
  }
  addBox(group, 0.42, 1.0, 13.8, -6.2, 0.5, 0, mats.trimWhite);
  addBox(group, 0.42, 1.0, 13.8, 6.2, 0.5, 0, mats.trimWhite);

  // Lower volume + warm cedar feature wall
  addBox(group, 8.6, 4.0, 7.8, -1.5, 2.1, -1.4, wallMat);
  addBox(group, 2.4, 4.0, 7.95, -4.7, 2.1, -1.4, mats.woodAccent);
  // Horizontal cedar slats
  for (let i = 0; i < 4; i++) {
    addBox(group, 2.45, 0.08, 0.18, -4.7, 0.9 + i * 0.85, 2.6, mats.woodDoor, false, false);
  }

  // Cantilevered upper floor slab + glass balcony wrap
  addBox(group, 11.2, 0.48, 8.8, -0.1, 4.3, -0.8, mats.trimWhite);
  addBox(group, 9.2, 3.85, 6.6, 0.3, 6.42, -1.8, wallMat);
  addBox(group, 0.52, 8.4, 6.95, 5.05, 4.35, -1.6, accentMat);
  // Flat overhanging roof slab + solar panels + sky-lounge box
  addBox(group, 11.4, 0.52, 8.4, 0.3, 8.58, -1.5, mats.trimWhite);
  addBox(group, 3.4, 1.65, 3.2, -2.1, 9.65, -2.4, mats.stoneDark);
  addBox(group, 3.9, 0.24, 3.7, -2.1, 10.55, -2.4, accentMat);
  // Cedar pergola beams on roof terrace
  for (let i = 0; i < 4; i++) {
    addBox(group, 3.8, 0.14, 0.2, 2.2, 10.15, -3.1 + i * 0.85, mats.woodAccent);
  }
  addBox(group, 0.22, 1.4, 0.22, 3.9, 9.45, -3.1, mats.stoneDark);
  addBox(group, 0.22, 1.4, 0.22, 3.9, 9.45, -0.5, mats.stoneDark);
  // Solar panels
  for (const px of [-2.8, -1.2]) {
    const sp = new THREE.Mesh(boxGeo, mats.solarPanel);
    sp.scale.set(1.3, 0.08, 1.9);
    sp.position.set(px, 10.8, -2.4);
    sp.rotation.x = 0.22;
    group.add(sp);
  }

  // Wrap-around glass balcony railing
  addBox(group, 9.0, 0.9, 0.14, -0.2, 4.98, 3.4, mats.glassRail, false, false);
  addBox(group, 9.1, 0.1, 0.2, -0.2, 5.45, 3.4, mats.chrome, false, false);

  // Panoramic framed villa windows
  addFramedWindow(group, 4.0, 2.5, -0.3, 2.1, 2.52, 0, mats, mats.windowSky);
  addFramedWindow(group, 3.7, 2.35, -1.8, 6.4, 1.52, 0, mats, mats.windowSky);
  addFramedWindow(group, 3.4, 2.35, 2.4, 6.4, 1.52, 0, mats, mats.windowSky);
  addFramedWindow(group, 4.4, 2.3, -1.8, 6.4, -5.12, Math.PI, mats, mats.windowSky);
  addFramedWindow(group, 4.2, 2.25, 2.2, 2.1, -5.32, Math.PI, mats, mats.windowSky);
  addDoor(group, -3.45, 1.6, 2.54, mats);

  // Sparkling swimming pool + coping rim + chrome ladder + umbrella + 2 loungers
  addBox(group, 5.3, 0.28, 3.9, 2.75, 0.2, 4.2, mats.trimWhite, false, true);
  addBox(group, 4.6, 0.24, 3.2, 2.75, 0.24, 4.2, mats.poolWater, false, false);
  // Chrome pool ladder
  for (const sx of [1.1, 1.6]) {
    addBox(group, 0.08, 0.72, 0.08, sx, 0.56, 2.75, mats.chrome, false, false);
  }
  // Umbrella & 2 sun loungers
  const pole = new THREE.Mesh(cylGeo, mats.steel);
  pole.scale.set(0.08, 2.2, 0.08);
  pole.position.set(-1.55, 1.25, 4.5);
  group.add(pole);
  const umb = new THREE.Mesh(coneGeo, accentMat);
  umb.scale.set(1.45, 0.7, 1.45);
  umb.position.set(-1.55, 2.42, 4.5);
  umb.castShadow = true;
  group.add(umb);
  for (const lx of [-2.45, -0.65]) {
    addBox(group, 0.72, 0.22, 1.65, lx, 0.28, 4.55, mats.trimWhite);
    addBox(group, 0.68, 0.14, 0.5, lx, 0.48, 3.95, accentMat);
  }

  addDetailedTree(group, -4.95, 4.45, 0.95, mats, 2);
  addDetailedTree(group, 5.05, 4.55, 0.85, mats, seed % 2 === 0 ? 1 : 2);

  return { labelHeight: 12.2, colliderW: 6.2, colliderD: 5.7, roofY: 10.6 };
}

// ------------------------------------------------------------------
// LEVEL 4 — Boutique Mid-Rise Apartment Tower (4 comments)
// ------------------------------------------------------------------
function buildLevel4(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.42 });
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.5 });

  // Grand podium deck & steps
  addBox(group, 13.2, 0.45, 15.0, 0, 0.22, 0, mats.stonePlinth);
  addBox(group, 12.6, 0.18, 14.4, 0, 0.5, 0, mats.marble, false, true);
  addBox(group, 4.6, 0.18, 2.4, -0.8, 0.54, 5.8, mats.lawnDark, false, true);

  // Dark vertical elevator/staircore shaft
  addBox(group, 2.8, 22.4, 8.9, 3.65, 11.4, -0.8, mats.stoneDark);
  addBox(group, 3.0, 0.72, 9.1, 3.65, 22.8, -0.8, accentMat);
  addBox(group, 0.28, 21.8, 0.35, 5.1, 11.4, 2.4, accentMat, false, false);

  // 5 stacked modern residential floors
  const floors = 5;
  for (let f = 0; f < floors; f++) {
    const baseY = 0.58 + f * 4.05;
    const isLobby = f === 0;
    const bodyW = 9.0;
    const bodyD = isLobby ? 8.4 : 7.9;

    // Concrete overhanging floor slab
    addBox(group, 10.9, 0.46, 9.8, -0.6, baseY + 3.8, -0.4, mats.trimWhite);
    addBox(group, bodyW, 3.6, bodyD, -1.0, baseY + 1.8, -0.8, isLobby ? mats.stoneDark : mats.concrete);

    // Front panoramic framed windows
    addFramedWindow(group, 3.4, 2.35, -3.15, baseY + 1.85, bodyD / 2 - 0.78, 0, mats, mats.windowSky);
    addFramedWindow(group, 3.4, 2.35, 1.05, baseY + 1.85, bodyD / 2 - 0.78, 0, mats, mats.windowSky);
    // Rear & side windows
    addFramedWindow(group, 6.2, 2.25, -1.0, baseY + 1.85, -bodyD / 2 - 0.82, Math.PI, mats, mats.windowSky);
    addFramedWindow(group, 5.0, 2.25, -5.52, baseY + 1.85, -0.8, -Math.PI / 2, mats, mats.windowSky);

    if (!isLobby) {
      // Lush balcony planter boxes + glass balustrade + accent fin
      addBox(group, 9.8, 0.58, 0.96, -0.7, baseY + 0.38, 3.85, f % 2 === 0 ? mats.foliage1 : mats.foliage2);
      addBox(group, 10.0, 0.72, 0.14, -0.7, baseY + 0.62, 4.35, mats.glassRail, false, false);
      addBox(group, 10.05, 0.08, 0.18, -0.7, baseY + 1.0, 4.35, mats.chrome, false, false);
      addBox(group, 0.34, 3.65, 1.25, -5.75, baseY + 1.8, 3.5, accentMat);
    } else {
      // Grand steel-and-glass lobby canopy
      addBox(group, 5.8, 0.32, 2.5, -1.0, 3.15, 4.4, roofMat);
      addBox(group, 0.22, 2.85, 0.22, -3.65, 1.72, 5.35, mats.chrome);
      addBox(group, 0.22, 2.85, 0.22, 1.65, 1.72, 5.35, mats.chrome);
      addBox(group, 2.6, 2.6, 0.2, -1.0, 1.8, 3.45, mats.porchLampMat, false, false);
    }
  }

  // Lush rooftop sky-garden terrace + pergola + HVAC units
  const topY = 0.58 + floors * 4.05;
  addBox(group, 5.6, 2.35, 4.6, -1.6, topY + 1.18, -1.8, mats.woodAccent);
  addBox(group, 6.2, 0.34, 5.2, -1.6, topY + 2.48, -1.8, accentMat);
  addBox(group, 4.6, 0.62, 1.85, -1.8, topY + 0.35, 2.55, mats.foliage2);
  addBox(group, 1.6, 1.35, 1.6, 3.6, topY + 2.3, -2.5, mats.steel);
  const tank = new THREE.Mesh(cylGeo, mats.chrome);
  tank.scale.set(0.75, 1.4, 0.75);
  tank.position.set(3.6, topY + 2.5, 0.6);
  group.add(tank);

  addDetailedTree(group, -5.05, 5.4, 0.95, mats, 1);
  addDetailedTree(group, 5.05, 5.4, 0.95, mats, seed % 2 === 0 ? 2 : 0);

  return { labelHeight: topY + 4.4, colliderW: 6.3, colliderD: 5.9, roofY: topY + 2.8 };
}

// ------------------------------------------------------------------
// LEVEL 5 — Iconic Stepped Landmark Skyscraper (5+ comments)
// ------------------------------------------------------------------
function buildLevel5(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.32, metalness: 0.4 });
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.35, metalness: 0.45 });
  const extraH = (seed % 5) * 1.6;

  // Grand elevated marble podium plaza
  addBox(group, 13.6, 0.65, 15.4, 0, 0.32, 0, mats.stonePlinth);
  addBox(group, 12.6, 0.3, 14.0, 0, 0.78, 0, mats.marble, false, true);
  // Wide front entrance steps
  addBox(group, 4.8, 0.24, 1.2, 0, 0.6, 7.1, mats.trimWhite, false, true);

  // Twin glowing turquoise reflecting pools with fountain jets
  for (const sx of [-4.2, 4.2]) {
    addBox(group, 3.0, 0.2, 2.4, sx, 0.95, 5.1, mats.trimWhite, false, true);
    addBox(group, 2.5, 0.16, 1.9, sx, 1.0, 5.1, mats.poolWater, false, false);
    const jet = new THREE.Mesh(coneGeo, mats.chrome);
    jet.scale.set(0.18, 1.0, 0.18);
    jet.position.set(sx, 1.5, 5.1);
    group.add(jet);
  }

  // Grand glass lobby atrium canopy + sculpted YouTube Play Crest in gold frame
  addBox(group, 4.6, 0.28, 2.4, 0, 3.55, 5.3, roofMat);
  addBox(group, 0.24, 2.8, 0.24, -2.0, 2.15, 6.2, mats.gold);
  addBox(group, 0.24, 2.8, 0.24, 2.0, 2.15, 6.2, mats.gold);
  addBox(group, 2.55, 1.75, 0.34, 0, 4.75, 4.55, mats.gold);
  addBox(group, 2.25, 1.45, 0.38, 0, 4.75, 4.62, mats.ytRed);
  const playTri = new THREE.Mesh(coneGeo, mats.trimWhite);
  playTri.scale.set(0.42, 0.72, 0.2);
  playTri.rotation.z = -Math.PI / 2;
  playTri.position.set(0.06, 4.75, 4.86);
  group.add(playTri);

  // 5 tapering stepped glass-and-steel skyscraper tiers
  const tiers = [
    { w: 9.0, d: 9.0, h: 8.6 + extraH * 0.3 },
    { w: 7.2, d: 7.2, h: 7.8 + extraH * 0.26 },
    { w: 5.5, d: 5.5, h: 7.2 + extraH * 0.22 },
    { w: 3.9, d: 3.9, h: 6.2 + extraH * 0.22 },
    { w: 2.4, d: 2.4, h: 4.1 },
  ];

  let curY = 0.92;
  tiers.forEach((tier, idx) => {
    const centerY = curY + tier.h / 2;
    addBox(group, tier.w, tier.h, tier.d, 0, centerY, -0.3, mats.windowSky);

    // Sculpted corner buttress steel fins
    const cw = tier.w / 2 - 0.12;
    const cd = tier.d / 2 - 0.12;
    const finS = 0.52;
    for (const sx of [-cw, cw]) {
      for (const sz of [-cd, cd]) {
        addBox(group, finS, tier.h + 0.15, finS, sx, centerY, -0.3 + sz, mats.steel);
      }
    }
    // Center curtain-wall vertical mullions
    addBox(group, 0.24, tier.h, tier.d + 0.18, 0, centerY, -0.3, mats.steel, false, false);
    addBox(group, tier.w + 0.18, tier.h, 0.24, 0, centerY, -0.3, mats.steel, false, false);

    // Horizontal architectural floor bands
    const bands = Math.max(2, Math.floor(tier.h / 2.25));
    for (let b = 1; b <= bands; b++) {
      const by = curY + (b / bands) * tier.h;
      addBox(group, tier.w + 0.48, 0.3, tier.d + 0.48, 0, by, -0.3, mats.steel, false, false);
    }

    // Glowing setback trim + tiny corner observation pinnacles
    addBox(
      group,
      tier.w + 0.68,
      0.38,
      tier.d + 0.68,
      0,
      curY + tier.h - 0.04,
      -0.3,
      idx === tiers.length - 1 ? mats.crownGlowMat : accentMat,
      false,
      false
    );
    if (idx === 1 || idx === 3) {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const pin = new THREE.Mesh(coneGeo, mats.chrome);
          pin.scale.set(0.22, 1.8, 0.22);
          pin.position.set(sx * (tier.w / 2 + 0.1), curY + tier.h + 0.85, -0.3 + sz * (tier.d / 2 + 0.1));
          group.add(pin);
        }
      }
    }
    curY += tier.h;
  });

  // Glowing golden halo crown ring + needle spire + aviation beacon
  const crown = new THREE.Mesh(cylGeo, mats.crownGlowMat);
  crown.scale.set(1.6, 0.62, 1.6);
  crown.position.set(0, curY + 0.3, -0.3);
  group.add(crown);

  const spireH = 7.4;
  const spire = new THREE.Mesh(coneGeo, mats.chrome);
  spire.scale.set(0.34, spireH, 0.34);
  spire.position.set(0, curY + 0.6 + spireH / 2, -0.3);
  spire.castShadow = true;
  group.add(spire);

  const beacon = new THREE.Mesh(icosaGeo, mats.beaconMat);
  beacon.scale.setScalar(0.46);
  beacon.position.set(0, curY + spireH + 0.72, -0.3);
  group.add(beacon);

  addDetailedTree(group, -5.2, 6.2, 0.82, mats, 2);
  addDetailedTree(group, 5.2, 6.2, 0.82, mats, 2);

  return { labelHeight: curY + spireH + 2.6, colliderW: 6.0, colliderD: 6.0, roofY: curY + spireH };
}

// Merges child meshes that share the same material into one draw call each,
// dramatically cutting WebGL draw calls while keeping 100% identical visuals.
function mergePositionsAndNormals(meshes) {
  let totalVerts = 0;
  const prepared = [];
  const tempMat = new THREE.Matrix4();
  const normalMat = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();

  for (const mesh of meshes) {
    const src = mesh.geometry;
    const posAttr = src.getAttribute('position');
    if (!posAttr) continue;

    if (mesh.matrixAutoUpdate) mesh.updateMatrix();
    tempMat.copy(mesh.matrix);
    normalMat.getNormalMatrix(tempMat);

    const index = src.getIndex();
    const normAttr = src.getAttribute('normal');
    const count = index ? index.count : posAttr.count;
    totalVerts += count;
    prepared.push({ posAttr, normAttr, index, count, tempMat: tempMat.clone(), normalMat: normalMat.clone() });
  }

  if (!totalVerts) return null;

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  let cursor = 0;

  for (const item of prepared) {
    const { posAttr, normAttr, index, count, tempMat: m, normalMat: nm } = item;
    for (let i = 0; i < count; i++) {
      const vi = index ? index.getX(i) : i;
      v.fromBufferAttribute(posAttr, vi).applyMatrix4(m);
      positions[cursor] = v.x;
      positions[cursor + 1] = v.y;
      positions[cursor + 2] = v.z;

      if (normAttr) {
        n.fromBufferAttribute(normAttr, vi).applyMatrix3(nm).normalize();
      } else {
        n.set(0, 1, 0);
      }
      normals[cursor] = n.x;
      normals[cursor + 1] = n.y;
      normals[cursor + 2] = n.z;
      cursor += 3;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.computeBoundingSphere();
  return geo;
}

export function batchGroupByMaterial(rootGroup, castShadowFlag = true) {
  rootGroup.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(rootGroup.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];

  rootGroup.traverse((obj) => {
    if (!obj.isMesh || obj.userData?.noBatch) return;
    const mat = obj.material;
    if (!mat) return;
    // Compute mesh matrix relative to rootGroup
    const clone = new THREE.Mesh(obj.geometry, mat);
    clone.matrixAutoUpdate = false;
    clone.matrix.copy(invRoot).multiply(obj.matrixWorld);
    clone.castShadow = obj.castShadow;
    clone.receiveShadow = obj.receiveShadow;

    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    if (!buckets.has(key)) buckets.set(key, { mat, castShadow: obj.castShadow, receiveShadow: obj.receiveShadow, meshes: [] });
    buckets.get(key).meshes.push(clone);
    toRemove.push(obj);
  });

  if (toRemove.length <= buckets.size) return rootGroup;

  // Clear old unbatched hierarchy (except noBatch nodes)
  for (let i = rootGroup.children.length - 1; i >= 0; i--) {
    const ch = rootGroup.children[i];
    if (!ch.userData?.noBatch) rootGroup.remove(ch);
  }

  for (const bucket of buckets.values()) {
    const mergedGeo = mergePositionsAndNormals(bucket.meshes);
    if (!mergedGeo) continue;
    const m = new THREE.Mesh(mergedGeo, bucket.mat);
    m.castShadow = castShadowFlag && bucket.castShadow;
    m.receiveShadow = bucket.receiveShadow;
    m.userData.mergedOwned = true;
    rootGroup.add(m);
  }

  return rootGroup;
}

export function disposeBatchedGroup(group) {
  if (!group) return;
  group.traverse((obj) => {
    if (obj.isMesh && obj.userData?.mergedOwned && obj.geometry) {
      obj.geometry.dispose();
    }
  });
}

export function buildResidentHouse(resident, plot, mats) {
  const level = commentsToLevel(resident.comments);
  const pal = resolveResidentPalette(resident);
  const seed = hashString(resident.handle || resident.id || 'yt');

  const group = new THREE.Group();
  let meta;
  switch (level) {
    case 1: meta = buildLevel1(group, pal, mats, seed); break;
    case 2: meta = buildLevel2(group, pal, mats, seed); break;
    case 3: meta = buildLevel3(group, pal, mats, seed); break;
    case 4: meta = buildLevel4(group, pal, mats, seed); break;
    case 5:
    default: meta = buildLevel5(group, pal, mats, seed); break;
  }

  // Merge all meshes sharing a material inside this house (cuts ~65 draw calls -> ~8!)
  batchGroupByMaterial(group, true);

  group.position.set(plot.x, 0.18, plot.z);
  group.rotation.y = plot.rotY;

  group.userData = {
    residentId: resident.id,
    plotId: plot.id,
    level,
    handle: resident.handle,
    labelHeight: meta.labelHeight,
    colliderW: meta.colliderW,
    colliderD: meta.colliderD,
    roofY: meta.roofY,
  };

  group.traverse((obj) => {
    if (obj.isMesh) {
      obj.userData.residentId = resident.id;
      obj.userData.plotId = plot.id;
    }
  });

  return group;
}

export function buildCentralPlaza(block, mats) {
  const group = new THREE.Group();
  group.position.set(block.cx, 0.22, block.cz);

  addBox(group, block.w - 5.2, 0.16, block.d - 5.2, 0, 0.08, 0, mats.marble, false, true);
  addBox(group, block.w - 11.5, 0.22, block.d - 11.5, 0, 0.11, 0, mats.concrete, false, true);

  const cxOff = block.w / 2 - 9.2;
  const czOff = block.d / 2 - 7.5;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 9.2, 0.38, 6.8, sx * cxOff, 0.19, sz * czOff, mats.stonePlinth, false, true);
      addBox(group, 8.6, 0.48, 6.2, sx * cxOff, 0.24, sz * czOff, mats.lawnDark, false, true);
      addDetailedTree(group, sx * (cxOff + 1.8), sz * (czOff + 0.5), 1.32, mats, sx > 0 ? 0 : 1);
      addDetailedTree(group, sx * (cxOff - 2.1), sz * (czOff - 0.5), 1.05, mats, 2);
      const fl = new THREE.Mesh(icosaGeo, sx > 0 ? mats.flowerPink : mats.flowerGold);
      fl.scale.set(0.95, 0.45, 0.95);
      fl.position.set(sx * (cxOff - 0.2), 0.65, sz * (czOff + 1.6));
      group.add(fl);
    }
  }

  // Park benches facing the central fountain
  addParkBench(group, -12.5, 0, Math.PI / 2, mats);
  addParkBench(group, 12.5, 0, -Math.PI / 2, mats);
  addParkBench(group, 0, 10.6, Math.PI, mats);
  addParkBench(group, 0, -10.6, 0, mats);

  // Decorative marble tiered fountain
  const base = new THREE.Mesh(cylGeo, mats.marble);
  base.scale.set(8.6, 1.25, 8.6);
  base.position.y = 0.62;
  base.receiveShadow = true;
  group.add(base);

  const water = new THREE.Mesh(cylGeo, mats.poolWater);
  water.scale.set(7.7, 0.46, 7.7);
  water.position.y = 1.05;
  group.add(water);

  const upperBowl = new THREE.Mesh(cylGeo, mats.trimWhite);
  upperBowl.scale.set(3.8, 0.7, 3.8);
  upperBowl.position.y = 2.6;
  group.add(upperBowl);
  const upperWater = new THREE.Mesh(cylGeo, mats.poolWater);
  upperWater.scale.set(3.2, 0.28, 3.2);
  upperWater.position.y = 2.86;
  group.add(upperWater);

  const pedestal = new THREE.Mesh(cylGeo, mats.gold);
  pedestal.scale.set(1.2, 4.8, 1.2);
  pedestal.position.y = 3.2;
  pedestal.castShadow = true;
  group.add(pedestal);

  // Floating rotating gold-framed YouTube Play Monument (keep unbatched so it spins!)
  const monument = new THREE.Group();
  monument.userData.noBatch = true;
  monument.position.set(0, 7.6, 0);
  const frame = new THREE.Mesh(boxGeo, mats.gold);
  frame.scale.set(5.1, 3.55, 0.85);
  frame.castShadow = true;
  frame.userData.noBatch = true;
  monument.add(frame);
  const shield = new THREE.Mesh(boxGeo, mats.ytRed);
  shield.scale.set(4.55, 3.05, 0.98);
  shield.userData.noBatch = true;
  monument.add(shield);

  const tri = new THREE.Mesh(coneGeo, mats.trimWhite);
  tri.scale.set(0.85, 1.48, 0.35);
  tri.rotation.z = -Math.PI / 2;
  tri.position.set(0.15, 0, 0.56);
  tri.userData.noBatch = true;
  monument.add(tri);
  const triBack = tri.clone();
  triBack.rotation.x = Math.PI;
  triBack.position.z = -0.56;
  triBack.userData.noBatch = true;
  monument.add(triBack);

  batchGroupByMaterial(group, true);
  group.add(monument);
  return {
    group,
    monument,
    colliders: [{ x: block.cx, z: block.cz, r: 9.4, isCircle: true }],
  };
}

export function buildNorthRiverPlaza(block, mats) {
  const group = new THREE.Group();
  group.position.set(block.cx, 0.22, block.cz);

  addBox(group, block.w - 5.2, 0.16, block.d - 5.2, 0, 0.08, 0, mats.marble, false, true);
  addBox(group, block.w - 13, 0.22, block.d - 13, 0, 0.11, 0, mats.concrete, false, true);

  for (const sx of [-1, 1]) {
    addBox(group, 14.5, 0.38, 16.5, sx * 17.5, 0.19, 0, mats.lawnDark, false, true);
    addDetailedTree(group, sx * 18.8, -4.2, 1.35, mats, sx > 0 ? 0 : 1);
    addDetailedTree(group, sx * 15.2, 4.6, 1.12, mats, 2);
    const fl = new THREE.Mesh(icosaGeo, sx > 0 ? mats.flowerGold : mats.flowerPink);
    fl.scale.set(1.1, 0.45, 1.1);
    fl.position.set(sx * 13.5, 0.55, -4);
    group.add(fl);
  }

  addParkBench(group, -10.5, 9.5, Math.PI, mats);
  addParkBench(group, 10.5, 9.5, Math.PI, mats);

  // Grand viewing pavilion overlooking the middle river
  addBox(group, 15.2, 0.58, 10.6, 0, 0.29, 1.5, mats.marble);
  for (const sx of [-6.4, 0, 6.4]) {
    for (const sz of [-2.8, 5.8]) {
      addBox(group, 0.65, 5.6, 0.65, sx, 3.0, sz, mats.trimWhite);
    }
  }
  addBox(group, 16.6, 0.72, 12.0, 0, 6.1, 1.5, mats.ytRed);
  addBox(group, 13.0, 0.38, 8.6, 0, 6.62, 1.5, mats.gold);
  addBox(group, 10.6, 0.28, 6.8, 0, 6.92, 1.5, mats.trimWhite);
  batchGroupByMaterial(group, true);

  return {
    group,
    colliders: [{ x: block.cx, z: block.cz + 1.5, halfW: 7.8, halfD: 5.5 }],
  };
}

export function buildParkBlock(block, mats, idx) {
  const group = new THREE.Group();
  group.position.set(block.cx, 0.2, block.cz);

  addBox(group, block.w - 5.2, 0.12, block.d - 5.2, 0, 0.06, 0, mats.lawnDark, false, true);
  addBox(group, block.w - 5.2, 0.14, 3.4, 0, 0.07, 0, mats.marble, false, true);
  addBox(group, 3.4, 0.14, block.d - 5.2, 0, 0.07, 0, mats.marble, false, true);

  const colliders = [];
  if (idx % 2 === 0) {
    // Stone-rimmed koi pond with lilypads
    const rim = new THREE.Mesh(cylGeo, mats.stonePlinth);
    rim.scale.set(6.2, 0.36, 4.9);
    rim.position.y = 0.18;
    group.add(rim);
    const pond = new THREE.Mesh(cylGeo, mats.poolWater);
    pond.scale.set(5.5, 0.24, 4.25);
    pond.position.y = 0.26;
    group.add(pond);
    for (const [lx, lz] of [[-1.8, -1.0], [1.6, 0.9], [0.1, -1.3]]) {
      const pad = new THREE.Mesh(cylGeo, mats.foliage2);
      pad.scale.set(0.65, 0.08, 0.65);
      pad.position.set(lx, 0.4, lz);
      group.add(pad);
    }
    colliders.push({ x: block.cx, z: block.cz, r: 5.8, isCircle: true });
  } else {
    // Octagonal red-roofed park gazebo
    const gBase = new THREE.Mesh(cylGeo, mats.marble);
    gBase.scale.set(4.5, 0.42, 4.5);
    gBase.position.y = 0.22;
    group.add(gBase);
    const roof = new THREE.Mesh(coneGeo, mats.umbrellaCoral);
    roof.scale.set(5.0, 2.5, 5.0);
    roof.position.y = 4.15;
    roof.castShadow = true;
    group.add(roof);
    const finial = new THREE.Mesh(icosaGeo, mats.gold);
    finial.scale.setScalar(0.32);
    finial.position.y = 5.45;
    group.add(finial);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addBox(group, 0.28, 3.3, 0.28, Math.cos(a) * 3.1, 1.75, Math.sin(a) * 3.1, mats.trimWhite);
    }
    colliders.push({ x: block.cx, z: block.cz, r: 4.5, isCircle: true });
  }

  addParkBench(group, -10.5, 4.0, Math.PI, mats);
  addParkBench(group, 10.5, -4.0, 0, mats);

  const offsets = [
    [-20, -9.5], [-12.5, -10.5], [13, -9.5], [20.5, -8.5],
    [-19, 9.5], [-10.5, 10.5], [11.5, 9.5], [19.5, 10],
    [-22, 0], [22, 0],
  ];
  offsets.forEach(([x, z], i) => {
    addDetailedTree(group, x, z, 0.95 + (i % 3) * 0.26, mats, idx + i);
  });

  batchGroupByMaterial(group, true);
  return { group, colliders };
}
