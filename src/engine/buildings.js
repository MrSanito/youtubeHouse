// Procedural low-poly building factory for Levels 1-5 + Central Plaza & Parks.
// All buildings face +Z so the city grid rotates them cleanly toward their street.

import * as THREE from 'three';
import { commentsToLevel, hashString, resolveResidentPalette } from '@/lib/config';

export function createBuildingMaterials() {
  return {
    windowDay: new THREE.MeshStandardMaterial({
      color: 0x3b6078,
      emissive: 0xffd98a,
      emissiveIntensity: 0,
      roughness: 0.25,
      metalness: 0.45,
      flatShading: true,
    }),
    windowSky: new THREE.MeshStandardMaterial({
      color: 0x9ac3d8,
      emissive: 0xffdf99,
      emissiveIntensity: 0,
      roughness: 0.18,
      metalness: 0.55,
      flatShading: true,
    }),
    beaconMat: new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2d20,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    }),
    crownGlowMat: new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0xffb703,
      emissiveIntensity: 0.2,
      roughness: 0.25,
      metalness: 0.5,
    }),
    concrete: new THREE.MeshStandardMaterial({ color: 0xe3e7ea, roughness: 0.88, flatShading: true }),
    trimWhite: new THREE.MeshStandardMaterial({ color: 0xf9fafb, roughness: 0.72, flatShading: true }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x45494f, roughness: 0.85, flatShading: true }),
    steel: new THREE.MeshStandardMaterial({ color: 0xbac7d1, roughness: 0.4, metalness: 0.45, flatShading: true }),
    woodDoor: new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.82, flatShading: true }),
    woodAccent: new THREE.MeshStandardMaterial({ color: 0xb07542, roughness: 0.78, flatShading: true }),
    hedge: new THREE.MeshStandardMaterial({ color: 0x2f8f3b, roughness: 0.9, flatShading: true }),
    foliage1: new THREE.MeshStandardMaterial({ color: 0x3ea642, roughness: 0.85, flatShading: true }),
    foliage2: new THREE.MeshStandardMaterial({ color: 0x52bd49, roughness: 0.85, flatShading: true }),
    trunk: new THREE.MeshStandardMaterial({ color: 0x6b472a, roughness: 0.92, flatShading: true }),
    mailboxRed: new THREE.MeshStandardMaterial({ color: 0xeb4034, roughness: 0.55, flatShading: true }),
    poolWater: new THREE.MeshStandardMaterial({
      color: 0x2ec7e6,
      emissive: 0x168ea8,
      emissiveIntensity: 0.12,
      roughness: 0.18,
      metalness: 0.1,
      flatShading: true,
    }),
    glassRail: new THREE.MeshStandardMaterial({
      color: 0xa6e1f4,
      transparent: true,
      opacity: 0.65,
      roughness: 0.1,
      metalness: 0.3,
    }),
    lawnDark: new THREE.MeshStandardMaterial({ color: 0x76c954, roughness: 0.95, flatShading: true }),
    ytRed: new THREE.MeshStandardMaterial({
      color: 0xff2e36,
      emissive: 0xff1f28,
      emissiveIntensity: 0.18,
      roughness: 0.35,
      flatShading: true,
    }),
    gold: new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.32, metalness: 0.65, flatShading: true }),
    garageDoor: new THREE.MeshStandardMaterial({ color: 0xdbe2e8, roughness: 0.65, flatShading: true }),
    flowerPink: new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.75, flatShading: true }),
    flowerGold: new THREE.MeshStandardMaterial({ color: 0xffd147, roughness: 0.75, flatShading: true }),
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

// Helper for a clean pitched gable roof mesh extruded along Z or X
const gableCache = new Map();
function createGableGeo(width, height, depth) {
  const key = `${width}_${height}_${depth}`;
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
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 7);
const coneGeo = new THREE.ConeGeometry(1, 1, 6);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);

function addBox(parent, w, h, d, x, y, z, mat, castShadow = true, receiveShadow = true) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
}

function addWindow(parent, w, h, x, y, z, ry, mat) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, 0.14);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  parent.add(m);
  return m;
}

function addTree(parent, x, z, scale, mats, alt = false) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const trunk = new THREE.Mesh(cylGeo, mats.trunk);
  trunk.scale.set(0.22 * scale, 1.8 * scale, 0.22 * scale);
  trunk.position.y = 0.9 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const crown = new THREE.Mesh(alt ? coneGeo : icosaGeo, alt ? mats.foliage2 : mats.foliage1);
  if (alt) {
    crown.scale.set(1.1 * scale, 2.5 * scale, 1.1 * scale);
    crown.position.y = 2.6 * scale;
  } else {
    crown.scale.set(1.15 * scale, 1.25 * scale, 1.15 * scale);
    crown.position.y = 2.35 * scale;
  }
  crown.castShadow = true;
  g.add(crown);
  parent.add(g);
}

function addMailbox(parent, x, z, mats) {
  const post = new THREE.Mesh(boxGeo, mats.stoneDark);
  post.scale.set(0.14, 1.1, 0.14);
  post.position.set(x, 0.55, z);
  parent.add(post);

  const box = new THREE.Mesh(boxGeo, mats.mailboxRed);
  box.scale.set(0.45, 0.34, 0.65);
  box.position.set(x, 1.16, z);
  parent.add(box);
}

function addHedgeBorder(parent, mats, width = 12.6, depth = 14.4) {
  // Low green hedges flanking the front & sides with a front path opening
  addBox(parent, 3.6, 0.72, 0.62, -width / 2 + 1.8, 0.36, depth / 2 - 0.35, mats.hedge);
  addBox(parent, 3.6, 0.72, 0.62, width / 2 - 1.8, 0.36, depth / 2 - 0.35, mats.hedge);
  addBox(parent, 0.55, 0.68, depth - 1.2, -width / 2 + 0.3, 0.34, -0.2, mats.hedge);
  addBox(parent, 0.55, 0.68, depth - 1.2, width / 2 - 0.3, 0.34, -0.2, mats.hedge);
}

function buildLevel1(group, pal, mats, seed) {
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.72 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.85 });

  // Slightly richer lawn pad + walkway
  addBox(group, 13.0, 0.08, 15.0, 0, 0.04, 0, mats.lawnDark, false, true);
  addBox(group, 1.8, 0.1, 5.2, 0, 0.05, 5.2, mats.concrete, false, true);
  addHedgeBorder(group, mats);

  // Cottage body
  addBox(group, 7.2, 0.35, 6.2, 0, 0.18, -0.8, mats.concrete);
  addBox(group, 6.8, 3.1, 5.8, 0, 1.85, -0.8, wallMat);

  // Gable roof
  const roof = new THREE.Mesh(createGableGeo(7.9, 2.35, 6.6), roofMat);
  roof.position.set(0, 3.38, -0.8);
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  // Chimney
  if (seed % 2 === 0) {
    addBox(group, 0.72, 1.5, 0.72, 1.9, 4.5, -1.8, mats.stoneDark);
  }

  // Front door + stoop + windows
  addBox(group, 1.2, 2.0, 0.18, 0, 1.25, 2.12, mats.woodDoor);
  addBox(group, 1.9, 0.25, 1.1, 0, 0.25, 2.55, mats.concrete);
  addWindow(group, 1.25, 1.1, -2.05, 2.0, 2.13, 0, mats.windowDay);
  addWindow(group, 1.25, 1.1, 2.05, 2.0, 2.13, 0, mats.windowDay);
  addWindow(group, 1.4, 1.1, -1.6, 2.0, -3.73, 0, mats.windowDay);
  addWindow(group, 1.4, 1.1, 1.6, 2.0, -3.73, 0, mats.windowDay);
  addWindow(group, 1.4, 1.1, -3.43, 2.0, -0.8, Math.PI / 2, mats.windowDay);
  addWindow(group, 1.4, 1.1, 3.43, 2.0, -0.8, Math.PI / 2, mats.windowDay);

  // Cute yard details
  addMailbox(group, 2.4, 6.6, mats);
  addTree(group, -4.4, 3.8, 0.9, mats, seed % 3 === 0);
  const flower = new THREE.Mesh(icosaGeo, seed % 2 ? mats.flowerPink : mats.flowerGold);
  flower.scale.set(0.55, 0.35, 0.55);
  flower.position.set(2.3, 0.32, 3.6);
  group.add(flower);

  return { labelHeight: 7.2, colliderW: 4.1, colliderD: 3.8 };
}

function buildLevel2(group, pal, mats, seed) {
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.68 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.84 });

  addBox(group, 13.0, 0.08, 15.0, 0, 0.04, 0, mats.lawnDark, false, true);
  // Driveway + walkway
  addBox(group, 3.6, 0.1, 6.6, 3.2, 0.05, 4.3, mats.concrete, false, true);
  addBox(group, 1.6, 0.1, 4.8, -1.6, 0.05, 5.1, mats.concrete, false, true);
  addHedgeBorder(group, mats);

  // Two-story main house
  addBox(group, 7.6, 0.4, 6.6, -1.2, 0.2, -1.0, mats.concrete);
  addBox(group, 7.2, 5.6, 6.2, -1.2, 3.15, -1.0, wallMat);
  // Mid floor trim band
  addBox(group, 7.45, 0.26, 6.45, -1.2, 3.1, -1.0, mats.trimWhite);

  const mainRoof = new THREE.Mesh(createGableGeo(8.2, 2.55, 7.0), roofMat);
  mainRoof.position.set(-1.2, 5.95, -1.0);
  mainRoof.castShadow = true;
  mainRoof.receiveShadow = true;
  group.add(mainRoof);

  // Attached garage wing
  addBox(group, 3.8, 3.3, 5.4, 3.5, 1.85, -0.4, wallMat);
  const garRoof = new THREE.Mesh(createGableGeo(4.3, 1.25, 5.9), roofMat);
  garRoof.position.set(3.5, 3.5, -0.4);
  garRoof.castShadow = true;
  group.add(garRoof);
  addBox(group, 2.75, 2.3, 0.16, 3.5, 1.35, 2.32, mats.garageDoor);

  // Front porch & awning
  addBox(group, 3.0, 0.26, 1.6, -1.6, 0.3, 2.8, mats.concrete);
  addBox(group, 3.2, 0.24, 1.7, -1.6, 2.8, 2.85, roofMat);
  addBox(group, 0.2, 2.5, 0.2, -2.95, 1.55, 3.5, mats.trimWhite);
  addBox(group, 0.2, 2.5, 0.2, -0.25, 1.55, 3.5, mats.trimWhite);
  addBox(group, 1.2, 2.15, 0.18, -1.6, 1.45, 2.12, mats.woodDoor);

  // Windows ground & upper
  addWindow(group, 1.35, 1.2, -3.5, 1.9, 2.13, 0, mats.windowDay);
  addWindow(group, 1.35, 1.2, -3.4, 4.6, 2.13, 0, mats.windowDay);
  addWindow(group, 1.35, 1.2, -1.2, 4.6, 2.13, 0, mats.windowDay);
  addWindow(group, 1.35, 1.2, 1.0, 4.6, 2.13, 0, mats.windowDay);
  addWindow(group, 1.8, 1.15, -3.1, 4.6, -4.13, 0, mats.windowDay);
  addWindow(group, 1.8, 1.15, 0.7, 4.6, -4.13, 0, mats.windowDay);
  addWindow(group, 1.8, 1.15, -4.83, 4.6, -1.0, Math.PI / 2, mats.windowDay);

  addMailbox(group, -2.9, 6.7, mats);
  addTree(group, -4.7, 4.2, 1.05, mats, seed % 2 === 0);
  addTree(group, 4.7, -4.7, 0.85, mats, true);

  return { labelHeight: 10.2, colliderW: 5.8, colliderD: 4.3 };
}

function buildLevel3(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.55 });
  const wallMat = getCachedMat(mats.wallCache, pal.wall, { roughness: 0.8 });

  // Crisp tiled courtyard base
  addBox(group, 13.0, 0.1, 15.0, 0, 0.05, 0, mats.lawnDark, false, true);
  addBox(group, 12.2, 0.12, 12.6, 0, 0.06, -0.5, mats.concrete, false, true);
  // Low modern perimeter wall segments
  addBox(group, 3.8, 0.9, 0.42, -4.2, 0.45, 6.8, mats.trimWhite);
  addBox(group, 3.8, 0.9, 0.42, 4.2, 0.45, 6.8, mats.trimWhite);

  // Lower volume (left + back)
  addBox(group, 8.2, 3.8, 7.6, -1.6, 2.0, -1.4, wallMat);
  addBox(group, 2.1, 3.8, 7.7, -4.65, 2.0, -1.4, mats.woodAccent);

  // Cantilevered upper floor slab
  addBox(group, 10.6, 0.42, 8.4, -0.2, 4.1, -0.8, mats.trimWhite);
  // Upper volume
  addBox(group, 8.8, 3.7, 6.4, 0.2, 6.1, -1.8, wallMat);
  // Accent side ribbon
  addBox(group, 0.45, 7.8, 6.7, 4.75, 4.1, -1.6, accentMat);
  // Flat overhanging roof slab with rooftop terrace rail
  addBox(group, 10.8, 0.48, 8.0, 0.2, 8.15, -1.5, mats.trimWhite);
  addBox(group, 9.6, 0.9, 7.0, 0.2, 8.5, -1.5, accentMat, false, false).visible = false;
  // Rooftop sky-lounge box
  addBox(group, 3.2, 1.35, 3.0, -2.0, 9.0, -2.4, mats.stoneDark);
  addBox(group, 3.6, 0.2, 3.4, -2.0, 9.75, -2.4, accentMat);

  // Upper glass balcony railing overlooking the front pool
  addBox(group, 8.4, 0.85, 0.14, -0.2, 4.72, 3.2, mats.glassRail, false, false);
  addBox(group, 8.5, 0.1, 0.2, -0.2, 5.18, 3.2, mats.trimWhite);

  // Wide panoramic windows
  addWindow(group, 3.6, 2.3, -0.4, 2.0, 2.42, 0, mats.windowSky);
  addWindow(group, 3.6, 2.2, -1.8, 6.0, 1.43, 0, mats.windowSky);
  addWindow(group, 3.2, 2.2, 2.2, 6.0, 1.43, 0, mats.windowSky);
  addWindow(group, 4.2, 2.2, -1.8, 6.0, -5.03, 0, mats.windowSky);
  addWindow(group, 4.2, 2.2, 2.2, 2.0, -5.23, 0, mats.windowSky);
  addWindow(group, 4.6, 2.0, -5.73, 2.0, -1.4, Math.PI / 2, mats.windowSky);
  addBox(group, 1.45, 2.6, 0.2, -3.8, 1.45, 2.42, mats.woodDoor);

  // Turquoise swimming pool + deck rim + coral umbrella
  addBox(group, 4.9, 0.26, 3.6, 2.9, 0.18, 4.2, mats.trimWhite, false, true);
  addBox(group, 4.2, 0.22, 2.9, 2.9, 0.22, 4.2, mats.poolWater, false, false);
  const pole = new THREE.Mesh(cylGeo, mats.steel);
  pole.scale.set(0.08, 2.1, 0.08);
  pole.position.set(-1.3, 1.15, 4.6);
  group.add(pole);
  const umb = new THREE.Mesh(coneGeo, accentMat);
  umb.scale.set(1.35, 0.65, 1.35);
  umb.position.set(-1.3, 2.25, 4.6);
  umb.castShadow = true;
  group.add(umb);

  addTree(group, -4.8, 4.4, 0.95, mats, true);
  addTree(group, 4.8, 4.4, 0.85, mats, seed % 2 === 0);

  return { labelHeight: 11.4, colliderW: 5.9, colliderD: 5.4 };
}

function buildLevel4(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.45 });
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.55 });

  // Paved plaza podium
  addBox(group, 13.0, 0.35, 14.8, 0, 0.18, 0, mats.concrete);
  addBox(group, 4.2, 0.12, 2.6, 0, 0.38, 5.6, mats.lawnDark, false, true);

  // Dark vertical elevator core (Dreamer City Image 3 modern mid-rise vibe!)
  addBox(group, 2.6, 17.6, 8.6, 3.6, 9.0, -0.8, mats.stoneDark);
  addBox(group, 2.75, 0.6, 8.75, 3.6, 17.9, -0.8, accentMat);

  // 4 sleek stacked apartment floors with projecting slabs + balcony planters
  const floors = 4;
  for (let f = 0; f < floors; f++) {
    const baseY = 0.36 + f * 3.8;
    const isLobby = f === 0;
    const bodyW = 9.0;
    const bodyD = isLobby ? 8.2 : 7.8;

    // Floor slab overhang
    addBox(group, 10.6, 0.42, 9.6, -0.6, baseY + 3.55, -0.4, mats.trimWhite);
    // Floor volume
    addBox(group, bodyW, 3.35, bodyD, -1.0, baseY + 1.68, -0.8, isLobby ? mats.stoneDark : mats.concrete);

    // Front wrap windows
    addWindow(group, 3.5, 2.2, -3.1, baseY + 1.7, bodyD / 2 - 0.72, 0, mats.windowSky);
    addWindow(group, 3.5, 2.2, 1.0, baseY + 1.7, bodyD / 2 - 0.72, 0, mats.windowSky);
    // Back windows
    addWindow(group, 6.8, 2.1, -1.0, baseY + 1.7, -bodyD / 2 - 0.88, 0, mats.windowSky);
    // Side windows
    addWindow(group, 5.2, 2.1, -5.58, baseY + 1.7, -0.8, Math.PI / 2, mats.windowSky);

    if (!isLobby) {
      // Green balcony planter strip & glass rail
      addBox(group, 9.6, 0.52, 0.9, -0.7, baseY + 0.36, 3.7, mats.foliage1);
      addBox(group, 9.8, 0.65, 0.14, -0.7, baseY + 0.55, 4.18, mats.glassRail, false, false);
      // Corner side accent fin
      addBox(group, 0.32, 3.4, 1.2, -5.65, baseY + 1.7, 3.4, accentMat);
    } else {
      // Grand lobby canopy
      addBox(group, 5.2, 0.3, 2.2, -1.0, 2.8, 4.2, roofMat);
      addBox(group, 0.2, 2.6, 0.2, -3.3, 1.5, 5.0, mats.steel);
      addBox(group, 0.2, 2.6, 0.2, 1.3, 1.5, 5.0, mats.steel);
    }
  }

  // Rooftop garden pergola & penthouse unit
  addBox(group, 5.2, 2.1, 4.4, -1.6, 16.6, -1.8, mats.woodAccent);
  addBox(group, 5.8, 0.32, 5.0, -1.6, 17.8, -1.8, accentMat);
  addBox(group, 4.2, 0.55, 1.8, -1.8, 15.85, 2.4, mats.foliage2);

  addTree(group, -4.9, 5.2, 0.9, mats, true);
  addTree(group, 4.9, 5.2, 0.9, mats, seed % 2 === 0);

  return { labelHeight: 20.1, colliderW: 6.1, colliderD: 5.7 };
}

function buildLevel5(group, pal, mats, seed) {
  const accentMat = getCachedMat(mats.accentCache, pal.accent, { roughness: 0.35, metalness: 0.35 });
  const roofMat = getCachedMat(mats.roofCache, pal.roof, { roughness: 0.4, metalness: 0.4 });
  const extraH = (seed % 5) * 1.45; // Organic varied skyscraper heights!

  // Grand landscaped podium plaza
  addBox(group, 13.4, 0.55, 15.2, 0, 0.28, 0, mats.concrete);
  addBox(group, 11.8, 0.25, 13.4, 0, 0.62, 0, mats.trimWhite);

  // Twin turquoise reflecting pools flanking the front entrance
  addBox(group, 2.8, 0.16, 2.2, -4.1, 0.72, 5.0, mats.poolWater, false, false);
  addBox(group, 2.8, 0.16, 2.2, 4.1, 0.72, 5.0, mats.poolWater, false, false);
  addBox(group, 3.6, 0.24, 2.0, 0, 3.2, 5.2, roofMat);

  // Signature YouTube Play crest badge mounted above podium entrance
  addBox(group, 2.2, 1.45, 0.3, 0, 4.2, 4.45, mats.ytRed);
  const playTri = new THREE.Mesh(coneGeo, mats.trimWhite);
  playTri.scale.set(0.42, 0.7, 0.18);
  playTri.rotation.z = -Math.PI / 2;
  playTri.position.set(0.05, 4.2, 4.65);
  group.add(playTri);

  // Stepped tapering glass & silver skyscraper tiers (Dreamer City Image 3 Petronas/Burj vibes!)
  const tiers = [
    { w: 8.6, d: 8.6, h: 7.5 + extraH * 0.32 },
    { w: 6.9, d: 6.9, h: 7.0 + extraH * 0.26 },
    { w: 5.2, d: 5.2, h: 6.5 + extraH * 0.22 },
    { w: 3.6, d: 3.6, h: 5.6 + extraH * 0.20 },
    { w: 2.2, d: 2.2, h: 3.6 },
  ];

  let curY = 0.75;
  tiers.forEach((tier, idx) => {
    const centerY = curY + tier.h / 2;
    // Glass curtain core
    addBox(group, tier.w, tier.h, tier.d, 0, centerY, -0.3, mats.windowSky);
    // Corner steel fins for iconic crisp silhouette
    const cw = tier.w / 2 - 0.12;
    const cd = tier.d / 2 - 0.12;
    const finS = 0.44;
    addBox(group, finS, tier.h + 0.1, finS, -cw, centerY, -0.3 + cd, mats.steel);
    addBox(group, finS, tier.h + 0.1, finS, cw, centerY, -0.3 + cd, mats.steel);
    addBox(group, finS, tier.h + 0.1, finS, -cw, centerY, -0.3 - cd, mats.steel);
    addBox(group, finS, tier.h + 0.1, finS, cw, centerY, -0.3 - cd, mats.steel);

    // Horizontal silver floor bands every ~2.2 units
    const bands = Math.max(2, Math.floor(tier.h / 2.2));
    for (let b = 1; b <= bands; b++) {
      const by = curY + (b / bands) * tier.h;
      addBox(group, tier.w + 0.42, 0.28, tier.d + 0.42, 0, by, -0.3, mats.steel, false, false);
    }

    // Accent trim band at top setback of each tier
    addBox(group, tier.w + 0.56, 0.34, tier.d + 0.56, 0, curY + tier.h - 0.05, -0.3, idx === tiers.length - 1 ? mats.crownGlowMat : accentMat, false, false);
    curY += tier.h;
  });

  // Glowing golden crown ring + needle spire + aviation beacon
  const crown = new THREE.Mesh(cylGeo, mats.crownGlowMat);
  crown.scale.set(1.45, 0.55, 1.45);
  crown.position.set(0, curY + 0.25, -0.3);
  group.add(crown);

  const spireH = 6.2;
  const spire = new THREE.Mesh(coneGeo, mats.steel);
  spire.scale.set(0.32, spireH, 0.32);
  spire.position.set(0, curY + 0.5 + spireH / 2, -0.3);
  spire.castShadow = true;
  group.add(spire);

  const beacon = new THREE.Mesh(icosaGeo, mats.beaconMat);
  beacon.scale.set(0.42, 0.42, 0.42);
  beacon.position.set(0, curY + spireH + 0.65, -0.3);
  group.add(beacon);

  // Corner podium palms
  addTree(group, -5.1, 6.2, 0.8, mats, true);
  addTree(group, 5.1, 6.2, 0.8, mats, true);

  return { labelHeight: curY + spireH + 2.4, colliderW: 5.5, colliderD: 5.5 };
}

export function buildResidentHouse(resident, plot, mats) {
  const level = commentsToLevel(resident.comments);
  const pal = resolveResidentPalette(resident);
  const seed = hashString(resident.handle || resident.id || 'yt');

  const group = new THREE.Group();
  group.position.set(plot.x, 0.18, plot.z);
  group.rotation.y = plot.rotY;

  let meta;
  switch (level) {
    case 1:
      meta = buildLevel1(group, pal, mats, seed);
      break;
    case 2:
      meta = buildLevel2(group, pal, mats, seed);
      break;
    case 3:
      meta = buildLevel3(group, pal, mats, seed);
      break;
    case 4:
      meta = buildLevel4(group, pal, mats, seed);
      break;
    case 5:
    default:
      meta = buildLevel5(group, pal, mats, seed);
      break;
  }

  group.userData = {
    residentId: resident.id,
    plotId: plot.id,
    level,
    handle: resident.handle,
    labelHeight: meta.labelHeight,
    colliderW: meta.colliderW,
    colliderD: meta.colliderD,
  };

  // Mark every child mesh with residentId so raycasting resolves instantly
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

  // Decorative patterned plaza floor
  addBox(group, block.w - 6, 0.14, block.d - 6, 0, 0.07, 0, mats.trimWhite, false, true);
  addBox(group, block.w - 12, 0.18, block.d - 12, 0, 0.09, 0, mats.concrete, false, true);

  // Four lush corner garden planters with trees
  const cxOff = block.w / 2 - 9;
  const czOff = block.d / 2 - 7.5;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBox(group, 8.6, 0.45, 6.2, sx * cxOff, 0.22, sz * czOff, mats.lawnDark, false, true);
      addBox(group, 9.0, 0.3, 6.6, sx * cxOff, 0.15, sz * czOff, mats.stoneDark, false, true);
      addTree(group, sx * (cxOff + 1.8), sz * (czOff + 0.5), 1.35, mats, (sx + sz) === 0);
      addTree(group, sx * (cxOff - 2.0), sz * (czOff - 0.6), 1.05, mats, true);
      const fl = new THREE.Mesh(icosaGeo, sx > 0 ? mats.flowerPink : mats.flowerGold);
      fl.scale.set(0.9, 0.45, 0.9);
      fl.position.set(sx * (cxOff - 0.2), 0.6, sz * (czOff + 1.6));
      group.add(fl);
    }
  }

  // Grand tiered circular fountain
  const base = new THREE.Mesh(cylGeo, mats.trimWhite);
  base.scale.set(8.2, 1.1, 8.2);
  base.position.y = 0.55;
  base.receiveShadow = true;
  group.add(base);

  const water = new THREE.Mesh(cylGeo, mats.poolWater);
  water.scale.set(7.4, 0.45, 7.4);
  water.position.y = 0.92;
  group.add(water);

  const pedestal = new THREE.Mesh(cylGeo, mats.steel);
  pedestal.scale.set(1.8, 4.4, 1.8);
  pedestal.position.y = 2.6;
  pedestal.castShadow = true;
  group.add(pedestal);

  // Floating YouTube House rotating monument sculpture at center!
  const monument = new THREE.Group();
  monument.position.set(0, 6.9, 0);
  monument.name = 'plazaMonument';
  const shield = new THREE.Mesh(boxGeo, mats.ytRed);
  shield.scale.set(4.6, 3.1, 0.9);
  shield.castShadow = true;
  monument.add(shield);

  const tri = new THREE.Mesh(coneGeo, mats.trimWhite);
  tri.scale.set(0.85, 1.45, 0.35);
  tri.rotation.z = -Math.PI / 2;
  tri.position.set(0.15, 0, 0.52);
  monument.add(tri);

  const triBack = new THREE.Mesh(coneGeo, mats.trimWhite);
  triBack.scale.set(0.85, 1.45, 0.35);
  triBack.rotation.z = -Math.PI / 2;
  triBack.rotation.x = Math.PI;
  triBack.position.set(0.15, 0, -0.52);
  monument.add(triBack);

  group.add(monument);
  return { group, monument };
}

export function buildNorthRiverPlaza(block, mats) {
  const group = new THREE.Group();
  group.position.set(block.cx, 0.22, block.cz);

  addBox(group, block.w - 6, 0.14, block.d - 6, 0, 0.07, 0, mats.trimWhite, false, true);
  addBox(group, block.w - 14, 0.18, block.d - 14, 0, 0.09, 0, mats.concrete, false, true);

  // Decorative terraced lawn bands flanking a river-viewing pergola
  for (const sx of [-1, 1]) {
    addBox(group, 14, 0.36, 16, sx * 17.5, 0.18, 0, mats.lawnDark, false, true);
    addTree(group, sx * 18.5, -4, 1.35, mats, false);
    addTree(group, sx * 15.5, 4.5, 1.1, mats, true);
    const fl = new THREE.Mesh(icosaGeo, sx > 0 ? mats.flowerGold : mats.flowerPink);
    fl.scale.set(1.1, 0.45, 1.1);
    fl.position.set(sx * 13.5, 0.52, -4);
    group.add(fl);
  }

  // Grand viewing pavilion overlooking the central river
  addBox(group, 14, 0.5, 10, 0, 0.25, 1.5, mats.trimWhite);
  for (const sx of [-5.8, 0, 5.8]) {
    for (const sz of [-2.4, 5.4]) {
      addBox(group, 0.55, 5.2, 0.55, sx, 2.8, sz, mats.trimWhite);
    }
  }
  addBox(group, 15.4, 0.65, 11.4, 0, 5.65, 1.5, mats.ytRed);
  addBox(group, 12.2, 0.35, 8.2, 0, 6.1, 1.5, mats.trimWhite);

  return group;
}

export function buildParkBlock(block, mats, idx) {
  const group = new THREE.Group();
  group.position.set(block.cx, 0.2, block.cz);

  addBox(group, block.w - 5.2, 0.1, block.d - 5.2, 0, 0.05, 0, mats.lawnDark, false, true);
  // Cross park paths
  addBox(group, block.w - 5.2, 0.12, 3.2, 0, 0.06, 0, mats.concrete, false, true);
  addBox(group, 3.2, 0.12, block.d - 5.2, 0, 0.06, 0, mats.concrete, false, true);

  // Cute decorative mini-pond or gazebo
  if (idx % 2 === 0) {
    const pond = new THREE.Mesh(cylGeo, mats.poolWater);
    pond.scale.set(5.4, 0.18, 4.2);
    pond.position.set(0, 0.14, 0);
    group.add(pond);
  } else {
    const gBase = new THREE.Mesh(cylGeo, mats.trimWhite);
    gBase.scale.set(4.2, 0.35, 4.2);
    gBase.position.y = 0.2;
    group.add(gBase);
    const roof = new THREE.Mesh(coneGeo, mats.umbrellaCoral);
    roof.scale.set(4.6, 2.2, 4.6);
    roof.position.y = 3.8;
    roof.castShadow = true;
    group.add(roof);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const p = new THREE.Mesh(boxGeo, mats.trimWhite);
      p.scale.set(0.28, 3.0, 0.28);
      p.position.set(Math.cos(a) * 2.9, 1.6, Math.sin(a) * 2.9);
      group.add(p);
    }
  }

  const offsets = [
    [-19, -9], [-12, -10], [13, -9], [20, -8],
    [-18, 9], [-10, 10], [11, 9], [19, 10],
    [-21, 0], [21, 0],
  ];
  offsets.forEach(([x, z], i) => {
    addTree(group, x, z, 0.95 + (i % 3) * 0.28, mats, i % 2 === 0);
  });

  return group;
}
