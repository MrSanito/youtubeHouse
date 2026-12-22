// Grand walkable monumental landmarks:
// 1. Shri Ram Mandir (Ayodhya) — Upgraded architectural Nagara-style complex with:
//    - Curved Rekha-Prasada banded sandstone Shikharas (LatheGeometry + Bhumi ribs + Urushringas)
//    - Triangular fluttering saffron Dhwaja flags animated in the wind
//    - Molded octagonal carved Mandapa pillars (Adhishthana, collar bands, lotus capital, brackets)
//    - Flanking courtyard lotus kunds, Deepstambh brass lamp posts & Ashoka temple trees
//    - Grand Singh Dwar Torana gate ("श्री राम मंदिर") + inner "|| जय श्री राम ||" banner
//    - Sculpted Ram Lalla (Balak Ram) Murti in authentic dark Krishna-shila stone with golden
//      Mukut crown, Prabhavali sun-ray halo arch, Kodanda golden bow & arrow, Pitambara silk
//      dhoti, layered har necklaces, marigold/rose garland, tilak, lotus pedestal, dancing brass
//      diya flames & swinging flanged golden temple bells!
// 2. Jama Masjid (Delhi) — Elevated red-sandstone Mughal complex with marble Sahn courtyard,
//    Hauz ablution pool, cloisters, chhatris, Pishtaq arch, 3 striped onion domes & twin minarets.
// Batched via batchGroupByMaterial() so both remain ~12-16 draw calls for low-end devices!

import * as THREE from 'three';
import { batchGroupByMaterial } from './buildings';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
const cyl8Geo = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeo = new THREE.ConeGeometry(1, 1, 10);
const sphereGeo = new THREE.SphereGeometry(1, 12, 10);

function addBox(parent, w, h, d, x, y, z, mat, cast = true, recv = true) {
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = recv;
  parent.add(m);
  return m;
}

function makeBannerMesh(text, bg, border, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
  ctx.fillStyle = '#fff9eb';
  ctx.font = 'bold 50px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  plane.userData.noBatch = true;
  return plane;
}

function makeTilakTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  // Crisp white U-shaped Urdhva Pundra Tilak with bright vermilion/gold center line
  ctx.strokeStyle = '#fff9e6';
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(42, 24);
  ctx.lineTo(42, 82);
  ctx.quadraticCurveTo(64, 108, 86, 82);
  ctx.lineTo(86, 24);
  ctx.stroke();

  ctx.strokeStyle = '#ff3d24';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(64, 28);
  ctx.lineTo(64, 86);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Cached flag geometry & shared materials (zero duplicate allocations per flag/flame/landmark!)
const flagGeoCache = new Map();
function getFlagGeo(width, height) {
  const key = `${width.toFixed(1)}_${height.toFixed(1)}`;
  if (flagGeoCache.has(key)) return flagGeoCache.get(key);
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(width, -height * 0.42);
  shape.lineTo(0, -height);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  flagGeoCache.set(key, geo);
  return geo;
}

const onionDomeGeoCache = new Map();
function getSharedOnionDomeGeo(radius, height) {
  const key = `${radius.toFixed(1)}_${height.toFixed(1)}`;
  if (onionDomeGeoCache.has(key)) return onionDomeGeoCache.get(key);
  const geo = createOnionDomeGeo(radius, height);
  onionDomeGeoCache.set(key, geo);
  return geo;
}

let sharedFlameMat = null;
let sharedFlagMat = null;
let sharedLandmarkGold = null;
let sharedLandmarkWater = null;
function getSharedMaterials() {
  if (!sharedFlameMat) {
    sharedFlameMat = new THREE.MeshBasicMaterial({ color: 0xffea70 });
    sharedFlagMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xd9480f,
      emissiveIntensity: 0.22,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    sharedLandmarkGold = new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.24, metalness: 0.74 });
    sharedLandmarkWater = new THREE.MeshStandardMaterial({
      color: 0x2cc2e8,
      emissive: 0x107da1,
      emissiveIntensity: 0.14,
      roughness: 0.16,
    });
  }
  return { sharedFlameMat, sharedFlagMat, sharedLandmarkGold, sharedLandmarkWater };
}

// Triangular waving saffron Dhwaja flag mesh (reuses shared material & cached geometry)
function createFlagMesh(goldMat, width = 5.4, height = 2.6, yOffset = 0) {
  const { sharedFlagMat } = getSharedMaterials();
  const g = new THREE.Group();
  g.userData.noBatch = true;

  const pole = new THREE.Mesh(cylGeo, goldMat);
  pole.scale.set(0.14, height + 3.2, 0.14);
  pole.position.y = (height + 3.2) / 2;
  pole.userData.noBatch = true;
  g.add(pole);

  const cloth = new THREE.Mesh(getFlagGeo(width, height), sharedFlagMat);
  cloth.position.set(0.12, height + 3.1 + yOffset, 0);
  cloth.userData.noBatch = true;
  g.add(cloth);

  return { group: g, cloth };
}

// Curved Rekha-Prasada Nagara Shikhara profile (authentic parabolic Ayodhya silhouette!)
const shikharaGeoCache = new Map();
function getCurvedShikharaGeo(baseR, height) {
  const key = `${baseR.toFixed(1)}_${height.toFixed(1)}`;
  if (shikharaGeoCache.has(key)) return shikharaGeoCache.get(key);
  const pts = [];
  const segs = 12;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    // Authentic inward-curving Nagara Rekha curve
    const r = Math.max(baseR * 0.24, baseR * Math.pow(1 - t * 0.78, 0.62));
    pts.push(new THREE.Vector2(r, t * height));
  }
  const geo = new THREE.LatheGeometry(pts, 12);
  shikharaGeoCache.set(key, geo);
  return geo;
}

function addNagaraShikhara(
  parent,
  x,
  baseY,
  z,
  baseR,
  height,
  bands,
  matLight,
  matDark,
  goldMat,
  saffronMat,
  animatedFlags = null,
  withFlag = false
) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  // Curved main sandstone spire core
  const body = new THREE.Mesh(getCurvedShikharaGeo(baseR, height), matLight);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Crisp projecting horizontal carved Bhumi rib bands wrapping the curved profile
  for (let i = 0; i < bands; i++) {
    const t = (i + 0.5) / bands;
    const r = Math.max(baseR * 0.26, baseR * Math.pow(1 - t * 0.78, 0.62));
    const rib = new THREE.Mesh(cyl8Geo, i % 2 === 0 ? matDark : matLight);
    rib.scale.set(r * 1.12, (height / bands) * 0.34, r * 1.12);
    rib.position.y = t * height;
    rib.rotation.y = Math.PI / 8;
    g.add(rib);

    // 4 cardinal Ratha vertical offset buttress ribs
    if (i < bands - 1) {
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const proj = new THREE.Mesh(boxGeo, matDark);
        proj.scale.set(r * 0.56, (height / bands) * 0.92, r * 0.24);
        proj.position.set(Math.sin(a) * r * 0.96, t * height, Math.cos(a) * r * 0.96);
        proj.rotation.y = a;
        g.add(proj);
      }
    }
  }

  // Deeply fluted golden Amalaka crown disc + urn Kalasha spire
  const topR = baseR * 0.36;
  const amalaka = new THREE.Mesh(cylGeo, goldMat);
  amalaka.scale.set(topR * 1.38, Math.max(0.85, height * 0.045), topR * 1.38);
  amalaka.position.y = height + height * 0.02;
  g.add(amalaka);

  const amalakaTop = new THREE.Mesh(cylGeo, goldMat);
  amalakaTop.scale.set(topR * 0.9, Math.max(0.6, height * 0.03), topR * 0.9);
  amalakaTop.position.y = height + height * 0.055;
  g.add(amalakaTop);

  const kalashaOrb = new THREE.Mesh(sphereGeo, goldMat);
  kalashaOrb.scale.setScalar(topR * 0.56);
  kalashaOrb.position.y = height + height * 0.088;
  g.add(kalashaOrb);

  const kalashaTip = new THREE.Mesh(coneGeo, goldMat);
  kalashaTip.scale.set(topR * 0.36, Math.max(2.0, height * 0.12), topR * 0.36);
  kalashaTip.position.y = height + height * 0.155;
  g.add(kalashaTip);

  parent.add(g);

  if (withFlag && animatedFlags) {
    const fw = Math.max(3.6, baseR * 0.62);
    const fh = Math.max(1.8, baseR * 0.31);
    const flag = createFlagMesh(goldMat, fw, fh);
    flag.group.position.set(x, baseY + height + height * 0.16, z);
    animatedFlags.push(flag);
  }
}

// Ornate carved Mandapa pillar (Adhishthana base, octagonal shaft, collar rings, lotus capital, bracket)
function addCarvedPillar(parent, x, floorY, z, height, sandLight, sandDark, goldMat) {
  // Molded square base plinth
  addBox(parent, 2.35, 0.72, 2.35, x, floorY + 0.36, z, sandDark);
  addBox(parent, 1.98, 0.55, 1.98, x, floorY + 0.95, z, sandLight);
  // Octagonal shaft
  const shaftH = height - 3.6;
  const shaft = new THREE.Mesh(cyl8Geo, sandLight);
  shaft.scale.set(0.76, shaftH, 0.76);
  shaft.position.set(x, floorY + 1.2 + shaftH / 2, z);
  shaft.castShadow = true;
  parent.add(shaft);
  // Mid-shaft carved collar bands + subtle gold ring accent
  for (const frac of [0.35, 0.68]) {
    const ring = new THREE.Mesh(cyl8Geo, sandDark);
    ring.scale.set(0.92, 0.42, 0.92);
    ring.position.set(x, floorY + 1.2 + shaftH * frac, z);
    parent.add(ring);
  }
  const goldRing = new THREE.Mesh(cylGeo, goldMat);
  goldRing.scale.set(0.84, 0.18, 0.84);
  goldRing.position.set(x, floorY + 1.2 + shaftH * 0.52, z);
  parent.add(goldRing);
  // Flared lotus capital + cross-bracket (Madala)
  const cap = new THREE.Mesh(cylGeo, sandDark);
  cap.scale.set(1.08, 0.75, 1.08);
  cap.position.set(x, floorY + height - 1.9, z);
  parent.add(cap);
  addBox(parent, 2.75, 0.72, 1.25, x, floorY + height - 1.0, z, sandLight, false, false);
  addBox(parent, 1.25, 0.72, 2.75, x, floorY + height - 1.0, z, sandLight, false, false);
  addBox(parent, 2.2, 0.55, 2.2, x, floorY + height - 0.35, z, sandDark, false, false);
}

// ============================================================================
// SCULPTED RAM LALLA (BALAK RAM) MURTI + PRABHAVALI ARCH + LOTUS PEDESTAL
// Authentic Ayodhya dark Krishna-shila stone idol, golden Mukut, Kodanda bow,
// arrow, Pitambara silk dhoti, garland, radiant Tilak & dancing brass diyas!
// ============================================================================
function buildRamLallaStatue(parent, floorY, sanctumZ, mats, animatedFlames) {
  const { marbleCream, goldMat, saffronMat, sanctumGlow, sanctumRed, marigoldMat } = mats;
  const shilaMat = new THREE.MeshStandardMaterial({
    color: 0x22262f,
    roughness: 0.32,
    metalness: 0.28,
  });
  const silkYellow = new THREE.MeshStandardMaterial({ color: 0xffc31f, roughness: 0.45, metalness: 0.25 });
  const silkCrimson = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.52 });
  const roseMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.65 });
  const rubyMat = new THREE.MeshStandardMaterial({ color: 0xff2b44, emissive: 0xb80f24, emissiveIntensity: 0.35 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.22 });
  const haloGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffdf70,
    emissive: 0xffa619,
    emissiveIntensity: 0.62,
    roughness: 0.25,
    metalness: 0.55,
  });

  const shrine = new THREE.Group();
  shrine.position.set(0, floorY, sanctumZ);

  // 1. Stepped Makrana White-Marble Altar (Sinhasana) with gilded trim
  addBox(shrine, 11.4, 0.55, 6.2, 0, 0.275, 0.8, marbleCream, false, true);
  addBox(shrine, 11.65, 0.14, 6.45, 0, 0.56, 0.8, goldMat, false, false);
  addBox(shrine, 8.8, 0.72, 4.6, 0, 0.92, 0.4, marbleCream, false, true);
  addBox(shrine, 9.0, 0.14, 4.8, 0, 1.3, 0.4, goldMat, false, false);

  // Deep crimson & radiant gold Garbhagriha sanctum backdrop recess
  addBox(shrine, 12.2, 10.6, 0.6, 0, 5.3, -1.65, sanctumRed, false, false);
  addBox(shrine, 9.4, 8.8, 0.38, 0, 5.0, -1.35, sanctumGlow, false, false);

  // Outer carved golden sanctum doorframe + side brass pilasters
  for (const sx of [-1, 1]) {
    addBox(shrine, 0.72, 10.2, 1.1, sx * 5.6, 5.1, -0.7, goldMat, false, false);
    // Flanking ornate brass Deepstambh floor lamps!
    const lx = sx * 4.55;
    const base = new THREE.Mesh(cylGeo, goldMat);
    base.scale.set(0.55, 0.28, 0.55);
    base.position.set(lx, 0.14, 3.15);
    shrine.add(base);
    const stem = new THREE.Mesh(cylGeo, goldMat);
    stem.scale.set(0.11, 2.9, 0.11);
    stem.position.set(lx, 1.6, 3.15);
    shrine.add(stem);
    const dish = new THREE.Mesh(cylGeo, goldMat);
    dish.scale.set(0.45, 0.18, 0.45);
    dish.position.set(lx, 3.05, 3.15);
    shrine.add(dish);
    // Record flame descriptor for single batched InstancedMesh (1 draw call for all 9 flames!)
    animatedFlames.push({ x: lx, y: floorY + 3.38, z: sanctumZ + 3.15, sx: 0.18, sy: 0.48, phase: sx * 1.4 });
  }
  addBox(shrine, 12.2, 0.78, 1.25, 0, 10.2, -0.7, goldMat, false, false);

  // 2. Sculpted Golden Lotus Pedestal (Padmasana)
  const pedY = 1.38;
  const plinth = new THREE.Mesh(cylGeo, shilaMat);
  plinth.scale.set(2.15, 0.55, 1.55);
  plinth.position.set(0, pedY + 0.275, 0.1);
  shrine.add(plinth);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const petal = new THREE.Mesh(coneGeo, goldMat);
    petal.scale.set(0.42, 0.58, 0.22);
    petal.position.set(Math.sin(a) * 1.92, pedY + 0.52, 0.1 + Math.cos(a) * 1.35);
    petal.rotation.y = a;
    petal.rotation.x = 0.55;
    shrine.add(petal);
  }

  // 3. Ornate Carved Golden PRABHAVALI Arch Frame + 12 Radiating Sunbeams
  const archBaseY = pedY + 0.4;
  const archCenterY = archBaseY + 3.85;
  const prabhavali = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.28, 8, 28, Math.PI), goldMat);
  prabhavali.position.set(0, archCenterY, -0.42);
  shrine.add(prabhavali);
  const innerArch = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.12, 6, 24, Math.PI), haloGlowMat);
  innerArch.position.set(0, archCenterY, -0.35);
  shrine.add(innerArch);

  for (const sx of [-1, 1]) {
    addBox(shrine, 0.56, 3.9, 0.46, sx * 3.05, archBaseY + 1.95, -0.42, goldMat, false, false);
    // Decorative side medallion jewels along Prabhavali pillars
    for (let mi = 0; mi < 4; mi++) {
      const jewel = new THREE.Mesh(sphereGeo, mi % 2 === 0 ? rubyMat : emeraldMat);
      jewel.scale.setScalar(0.16);
      jewel.position.set(sx * 3.05, archBaseY + 0.75 + mi * 0.9, -0.15);
      shrine.add(jewel);
    }
  }
  // 11 sculpted golden sun rays fanning out around the arch crown
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI;
    const rx = Math.cos(a) * 3.45;
    const ry = archCenterY + Math.sin(a) * 3.45;
    const ray = new THREE.Mesh(coneGeo, haloGlowMat);
    ray.scale.set(0.19, i === 5 ? 1.05 : 0.68, 0.14);
    ray.position.set(rx, ry, -0.42);
    ray.rotation.z = a - Math.PI / 2;
    shrine.add(ray);
  }
  // Radiant apex Surya gem at top of arch
  const surya = new THREE.Mesh(sphereGeo, rubyMat);
  surya.scale.setScalar(0.28);
  surya.position.set(0, archCenterY + 3.05, -0.12);
  shrine.add(surya);

  // 4. SCULPTED RAM LALLA (BALAK RAM) MURTI — Dark Krishna-Shila Stone + Gold Ornaments!
  const fig = new THREE.Group();
  fig.position.set(0, pedY + 0.55, 0.15);

  // Feet + golden Payal anklets + legs
  for (const sx of [-0.36, 0.36]) {
    const foot = new THREE.Mesh(boxGeo, shilaMat);
    foot.scale.set(0.32, 0.18, 0.52);
    foot.position.set(sx, 0.09, 0.1);
    fig.add(foot);
    const payal = new THREE.Mesh(cylGeo, goldMat);
    payal.scale.set(0.22, 0.09, 0.22);
    payal.position.set(sx, 0.22, 0);
    fig.add(payal);
    const leg = new THREE.Mesh(cylGeo, shilaMat);
    leg.scale.set(0.24, 1.85, 0.24);
    leg.position.set(sx, 1.12, 0);
    fig.add(leg);
  }

  // Royal yellow Pitambara silk Dhoti with pleated drape & zari gold border
  const dhotiGeo = new THREE.CylinderGeometry(0.68, 0.94, 1.95, 10);
  const dhoti = new THREE.Mesh(dhotiGeo, silkYellow);
  dhoti.position.set(0, 1.48, 0.02);
  fig.add(dhoti);
  const zariHem = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.97, 0.16, 10), goldMat);
  zariHem.position.set(0, 0.56, 0.02);
  fig.add(zariHem);
  // Central crimson pleated sash drape & Kamarbandh golden waist belt
  addBox(fig, 0.44, 1.85, 0.22, 0, 1.42, 0.72, silkCrimson, false, false);
  const belt = new THREE.Mesh(cylGeo, goldMat);
  belt.scale.set(0.75, 0.22, 0.62);
  belt.position.set(0, 2.38, 0.02);
  fig.add(belt);
  const beltGem = new THREE.Mesh(sphereGeo, rubyMat);
  beltGem.scale.setScalar(0.14);
  beltGem.position.set(0, 2.38, 0.65);
  fig.add(beltGem);

  // Sculpted graceful Krishna-shila torso & shoulders
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.6, 1.55, 10), shilaMat);
  torso.position.set(0, 3.12, 0);
  fig.add(torso);
  const chest = new THREE.Mesh(sphereGeo, shilaMat);
  chest.scale.set(0.84, 0.52, 0.48);
  chest.position.set(0, 3.68, 0.05);
  fig.add(chest);

  // Layered golden Har necklaces + red silk Uttariya drape
  const har1 = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.085, 6, 18), goldMat);
  har1.rotation.x = Math.PI / 2 + 0.35;
  har1.position.set(0, 3.66, 0.2);
  fig.add(har1);
  const har2 = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 6, 18), goldMat);
  har2.rotation.x = Math.PI / 2 + 0.42;
  har2.position.set(0, 3.32, 0.26);
  fig.add(har2);

  // Fresh orange marigold & red rose Vaijayanti garland sweeping from shoulders to knees!
  const garlandPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = Math.sin((t - 0.5) * Math.PI) * 0.72;
    const y = 3.68 - Math.sin(t * Math.PI) * 2.55;
    const z = 0.26 + Math.sin(t * Math.PI) * 0.42;
    garlandPts.push(new THREE.Vector3(x, y, z));
  }
  garlandPts.forEach((pt, idx) => {
    const flower = new THREE.Mesh(sphereGeo, idx % 3 === 0 ? roseMat : marigoldMat);
    flower.scale.setScalar(idx % 3 === 0 ? 0.16 : 0.19);
    flower.position.copy(pt);
    fig.add(flower);
  });

  // Neck & serene sculpted head
  const neck = new THREE.Mesh(cylGeo, shilaMat);
  neck.scale.set(0.26, 0.42, 0.26);
  neck.position.set(0, 4.02, 0);
  fig.add(neck);

  const head = new THREE.Mesh(sphereGeo, shilaMat);
  head.scale.set(0.58, 0.68, 0.56);
  head.position.set(0, 4.62, 0.04);
  fig.add(head);

  // Radiant golden Prabha Chakra aura disc directly behind the head
  const headHalo = new THREE.Mesh(cylGeo, haloGlowMat);
  headHalo.rotation.x = Math.PI / 2;
  headHalo.scale.set(1.22, 0.12, 1.22);
  headHalo.position.set(0, 4.72, -0.34);
  fig.add(headHalo);

  // Iconic Urdhva Pundra Tilak on forehead (crisp CanvasTexture!)
  const tilakMat = new THREE.MeshBasicMaterial({ map: makeTilakTexture(), transparent: true });
  const tilak = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), tilakMat);
  tilak.position.set(0, 4.82, 0.6);
  tilak.userData.noBatch = true;
  fig.add(tilak);

  // Peaceful gentle eyes & subtle serene smile highlights
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xfefae8 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0b0c10 });
  for (const sx of [-0.19, 0.19]) {
    const ew = new THREE.Mesh(sphereGeo, eyeWhiteMat);
    ew.scale.set(0.085, 0.05, 0.03);
    ew.position.set(sx, 4.62, 0.56);
    const ep = new THREE.Mesh(sphereGeo, pupilMat);
    ep.scale.set(0.04, 0.042, 0.035);
    ep.position.set(sx, 4.62, 0.58);
    fig.add(ew, ep);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 4, 12, Math.PI), goldMat);
  smile.position.set(0, 4.38, 0.55);
  smile.rotation.z = Math.PI;
  fig.add(smile);

  // Golden Kundal earrings
  for (const sx of [-0.62, 0.62]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 5, 12), goldMat);
    ear.position.set(sx, 4.46, 0.04);
    ear.rotation.y = Math.PI / 2;
    fig.add(ear);
  }

  // Tall Multi-Tiered Golden Royal Mukut (Crown) with gems
  const crownBase = new THREE.Mesh(cylGeo, goldMat);
  crownBase.scale.set(0.58, 0.28, 0.58);
  crownBase.position.set(0, 5.18, 0.02);
  fig.add(crownBase);
  const crownMid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.54, 0.72, 10), goldMat);
  crownMid.position.set(0, 5.65, 0.02);
  fig.add(crownMid);
  const crownTop = new THREE.Mesh(coneGeo, goldMat);
  crownTop.scale.set(0.34, 0.92, 0.34);
  crownTop.position.set(0, 6.42, 0.02);
  fig.add(crownTop);
  const crownRuby = new THREE.Mesh(sphereGeo, rubyMat);
  crownRuby.scale.setScalar(0.14);
  crownRuby.position.set(0, 5.38, 0.55);
  fig.add(crownRuby);
  const crownEmer = new THREE.Mesh(sphereGeo, emeraldMat);
  crownEmer.scale.setScalar(0.1);
  crownEmer.position.set(0, 5.8, 0.42);
  fig.add(crownEmer);

  // Left arm raised gracefully holding the tall golden KODANDA BOW (Dhanush)!
  const armL = new THREE.Mesh(cylGeo, shilaMat);
  armL.scale.set(0.2, 1.35, 0.2);
  armL.position.set(-0.98, 3.25, 0.14);
  armL.rotation.z = -0.35;
  armL.rotation.x = -0.45;
  fig.add(armL);
  const bangleL = new THREE.Mesh(cylGeo, goldMat);
  bangleL.scale.set(0.23, 0.1, 0.23);
  bangleL.position.set(-1.18, 3.65, 0.38);
  fig.add(bangleL);

  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.35, 0.55, 0.35),
    new THREE.Vector3(-1.68, 2.25, 0.42),
    new THREE.Vector3(-1.26, 3.68, 0.48),
    new THREE.Vector3(-1.72, 5.1, 0.42),
    new THREE.Vector3(-1.3, 6.65, 0.32),
  ]);
  const bowGeo = new THREE.TubeGeometry(bowCurve, 22, 0.09, 7, false);
  const bowMesh = new THREE.Mesh(bowGeo, goldMat);
  fig.add(bowMesh);
  // Silver bowstring
  const stringGeo = new THREE.CylinderGeometry(0.025, 0.025, 6.1, 5);
  const bowString = new THREE.Mesh(stringGeo, marbleCream);
  bowString.position.set(-1.32, 3.6, 0.34);
  fig.add(bowString);

  // Right arm holding the golden ARROW (Baan) with tip & fletching!
  const armR = new THREE.Mesh(cylGeo, shilaMat);
  armR.scale.set(0.2, 1.4, 0.2);
  armR.position.set(0.95, 3.05, 0.18);
  armR.rotation.z = 0.25;
  armR.rotation.x = -0.35;
  fig.add(armR);
  const bangleR = new THREE.Mesh(cylGeo, goldMat);
  bangleR.scale.set(0.23, 0.1, 0.23);
  bangleR.position.set(1.08, 2.58, 0.42);
  fig.add(bangleR);

  const arrowShaft = new THREE.Mesh(cylGeo, goldMat);
  arrowShaft.scale.set(0.045, 3.4, 0.045);
  arrowShaft.position.set(1.12, 2.5, 0.56);
  arrowShaft.rotation.z = -0.22;
  fig.add(arrowShaft);
  const arrowTip = new THREE.Mesh(coneGeo, goldMat);
  arrowTip.scale.set(0.11, 0.34, 0.11);
  arrowTip.position.set(1.48, 4.18, 0.56);
  arrowTip.rotation.z = -0.22;
  fig.add(arrowTip);

  // Keep Murti crisp & unbatched tilak safely attached after batching
  tilak.position.set(0, pedY + 0.55 + 4.82, 0.15 + 0.6);
  fig.remove(tilak);
  shrine.add(fig);

  // 5. Row of warm glowing brass Diya oil lamps along the altar step!
  for (let i = -3; i <= 3; i++) {
    const dx = i * 1.4;
    const cup = new THREE.Mesh(cylGeo, goldMat);
    cup.scale.set(0.22, 0.1, 0.22);
    cup.position.set(dx, 0.66, 3.55);
    shrine.add(cup);
    animatedFlames.push({ x: dx, y: floorY + 0.85, z: sanctumZ + 3.55, sx: 0.1, sy: 0.28, phase: i * 0.9 });
  }

  // Respectful low brass viewing railing in front of altar
  addBox(shrine, 11.4, 0.12, 0.14, 0, 1.35, 5.2, goldMat, false, false);
  for (let rx = -5; rx <= 5; rx += 2.5) {
    addBox(shrine, 0.14, 1.35, 0.14, rx, 0.68, 5.2, goldMat, false, false);
  }

  parent.add(shrine);

  // Return unbatched tilak plane in parent-local space so batchGroupByMaterial never drops it!
  tilak.position.set(0, floorY + pedY + 0.55 + 4.82, sanctumZ + 0.15 + 0.62);
  tilak.userData.noBatch = true;
  return tilak;
}

// Onion dome LatheGeometry for Jama Masjid
function createOnionDomeGeo(radius, height) {
  const pts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let r;
    if (t < 0.22) r = radius * (0.86 + Math.sin((t / 0.22) * (Math.PI / 2)) * 0.14);
    else if (t < 0.65) r = radius * Math.cos(((t - 0.22) / 0.43) * Math.PI * 0.42);
    else r = Math.max(0.02, radius * 0.25 * (1 - (t - 0.65) / 0.35));
    pts.push(new THREE.Vector2(r, t * height));
  }
  return new THREE.LatheGeometry(pts, 18);
}

function addStripedOnionDome(parent, x, baseY, z, radius, height, marbleMat, stripeMat, goldMat) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  const drum = new THREE.Mesh(cylGeo, marbleMat);
  drum.scale.set(radius * 0.9, 3.0, radius * 0.9);
  drum.position.y = 1.5;
  drum.castShadow = true;
  g.add(drum);

  const dome = new THREE.Mesh(getSharedOnionDomeGeo(radius, height), marbleMat);
  dome.position.y = 2.8;
  dome.castShadow = true;
  g.add(dome);

  for (let i = 0; i < 12; i++) {
    const rib = new THREE.Mesh(boxGeo, stripeMat);
    rib.scale.set(0.28, height * 0.66, radius * 1.98);
    rib.position.y = 2.8 + height * 0.36;
    rib.rotation.y = (i / 12) * Math.PI * 2;
    g.add(rib);
  }
  const collar = new THREE.Mesh(cylGeo, goldMat);
  collar.scale.set(radius * 0.16, 1.0, radius * 0.16);
  collar.position.y = 2.8 + height + 0.3;
  g.add(collar);
  const spire = new THREE.Mesh(coneGeo, goldMat);
  spire.scale.set(0.45, 5.2, 0.45);
  spire.position.y = 2.8 + height + 3.0;
  g.add(spire);
  const orb = new THREE.Mesh(sphereGeo, goldMat);
  orb.scale.setScalar(0.65);
  orb.position.y = 2.8 + height + 1.4;
  g.add(orb);
  parent.add(g);
}

// ============================================================================
// 1. SHRI RAM MANDIR (AYODHYA)
// ============================================================================
export function buildRamMandir(block) {
  const group = new THREE.Group();
  const cx = block.cx;
  const cz = block.cz;
  group.position.set(cx, 0.18, cz);

  const { sharedFlameMat, sharedFlagMat: saffronMat, sharedLandmarkGold: goldMat, sharedLandmarkWater: waterMat } = getSharedMaterials();
  const sandLight = new THREE.MeshStandardMaterial({ color: 0xe6c8a0, roughness: 0.8, flatShading: true });
  const sandMid = new THREE.MeshStandardMaterial({ color: 0xcba175, roughness: 0.84, flatShading: true });
  const sandDark = new THREE.MeshStandardMaterial({ color: 0xa3784e, roughness: 0.88, flatShading: true });
  const marbleCream = new THREE.MeshStandardMaterial({ color: 0xf6f1e7, roughness: 0.54, flatShading: true });
  const marbleAlt = new THREE.MeshStandardMaterial({ color: 0xe2d4bc, roughness: 0.64, flatShading: true });
  const sanctumGlow = new THREE.MeshStandardMaterial({ color: 0xffdf7a, emissive: 0xffa62b, emissiveIntensity: 0.78, roughness: 0.28 });
  const sanctumRed = new THREE.MeshStandardMaterial({ color: 0xa31c1c, roughness: 0.62 });
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0x6ec653, roughness: 0.94, flatShading: true });
  const foliageMat = new THREE.MeshStandardMaterial({ color: 0x2f8f3b, roughness: 0.85, flatShading: true });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4528, roughness: 0.92, flatShading: true });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xffa600, roughness: 0.58 });
  const lotusPink = new THREE.MeshStandardMaterial({ color: 0xff7eb6, roughness: 0.5 });

  const animatedFlags = [];
  const animatedFlames = [];
  const cw = block.w - 4;
  const cd = block.d - 4;
  const halfW = cw / 2;
  const halfD = cd / 2;

  // Sacred marble campus + checkered stone paths
  addBox(group, cw + 4, 0.28, cd + 4, 0, 0.14, 0, marbleCream, false, true);
  for (let gx = -56; gx <= 56; gx += 16) {
    addBox(group, 6.2, 0.3, cd - 10, gx, 0.15, 0, marbleAlt, false, true);
  }

  // Flanking courtyard gardens, lotus Pushkarini kunds & Ashoka ornamental trees
  for (const sx of [-1, 1]) {
    addBox(group, 24, 0.42, 16, sx * 39, 0.21, 24, gardenMat, false, true);
    addBox(group, 10.6, 0.5, 8.6, sx * 39, 0.25, 24, marbleCream, false, true);
    addBox(group, 8.8, 0.44, 6.8, sx * 39, 0.31, 24, waterMat, false, false);
    for (const [lx, lz] of [[-2.0, -1.2], [2.0, 1.0], [0, -0.4]]) {
      const lot = new THREE.Mesh(sphereGeo, lotusPink);
      lot.scale.set(0.55, 0.28, 0.55);
      lot.position.set(sx * 39 + lx, 0.6, 24 + lz);
      group.add(lot);
    }
    // Tall slender Ashoka temple trees
    for (const tx of [sx * 52, sx * 56]) {
      const tr = new THREE.Mesh(cylGeo, trunkMat);
      tr.scale.set(0.28, 3.0, 0.28);
      tr.position.set(tx, 1.5, 24);
      group.add(tr);
      const cn = new THREE.Mesh(coneGeo, foliageMat);
      cn.scale.set(1.9, 6.8, 1.9);
      cn.position.set(tx, 5.8, 24);
      cn.castShadow = true;
      group.add(cn);
    }
  }

  // Walkway Deepstambh brass lamp posts from Singh Dwar gate to grand stairs
  for (const sx of [-1, 1]) {
    for (const lz of [34, 29]) {
      const post = new THREE.Mesh(cylGeo, goldMat);
      post.scale.set(0.18, 3.2, 0.18);
      post.position.set(sx * 9.5, 1.8, lz);
      group.add(post);
      const dish = new THREE.Mesh(cylGeo, goldMat);
      dish.scale.set(0.45, 0.2, 0.45);
      dish.position.set(sx * 9.5, 3.45, lz);
      group.add(dish);
      const top = new THREE.Mesh(sphereGeo, marigoldMat);
      top.scale.setScalar(0.24);
      top.position.set(sx * 9.5, 3.72, lz);
      group.add(top);
    }
  }

  // Parkota Perimeter Compound Wall + carved top cornice + 4 corner curved Shikharas
  const wallH = 6.2;
  addBox(group, cw, wallH, 2.6, 0, wallH / 2, -halfD + 1.3, sandMid);
  addBox(group, 2.6, wallH, cd, -halfW + 1.3, wallH / 2, 0, sandMid);
  addBox(group, 2.6, wallH, cd, halfW - 1.3, wallH / 2, 0, sandMid);
  const frontSegW = (cw - 18) / 2;
  addBox(group, frontSegW, wallH, 2.6, -9 - frontSegW / 2, wallH / 2, halfD - 1.3, sandMid);
  addBox(group, frontSegW, wallH, 2.6, 9 + frontSegW / 2, wallH / 2, halfD - 1.3, sandMid);
  addBox(group, cw + 0.8, 0.72, 3.3, 0, wallH + 0.36, -halfD + 1.3, sandLight, false, false);
  addBox(group, 3.3, 0.72, cd + 0.8, -halfW + 1.3, wallH + 0.36, 0, sandLight, false, false);
  addBox(group, 3.3, 0.72, cd + 0.8, halfW - 1.3, wallH + 0.36, 0, sandLight, false, false);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * (halfW - 2.4);
      const tz = sz * (halfD - 2.4);
      addBox(group, 9.0, 8.6, 9.0, tx, 4.3, tz, sandMid);
      addBox(group, 9.8, 0.95, 9.8, tx, 8.75, tz, sandLight);
      addNagaraShikhara(group, tx, 9.2, tz, 4.2, 13.0, 7, sandLight, sandDark, goldMat, saffronMat, animatedFlags, true);
    }
  }

  // Grand Singh Dwar Torana Gateway with "श्री राम मंदिर" banner & twin curved towers
  const gateZ = halfD - 1.3;
  for (const sx of [-1, 1]) {
    addBox(group, 7.8, 12.8, 7.8, sx * 12.2, 6.4, gateZ, sandLight);
    addBox(group, 8.8, 0.95, 8.8, sx * 12.2, 12.95, gateZ, sandDark);
    addNagaraShikhara(group, sx * 12.2, 13.4, gateZ, 3.9, 14.2, 8, sandLight, sandDark, goldMat, saffronMat, animatedFlags, sx === 1);
  }
  addBox(group, 19.6, 4.4, 5.2, 0, 11.4, gateZ, sandLight);
  addBox(group, 21.0, 0.85, 6.0, 0, 13.8, gateZ, sandDark);
  for (let gx = -7.5; gx <= 7.5; gx += 1.5) {
    const gBall = new THREE.Mesh(sphereGeo, marigoldMat);
    gBall.scale.setScalar(0.45);
    gBall.position.set(gx, 9.15, gateZ + 2.4);
    group.add(gBall);
  }
  const mainBanner = makeBannerMesh('श्री राम मंदिर', '#e04f1e', '#ffd147', 16.2, 3.5);
  mainBanner.position.set(0, 11.4, gateZ + 2.75);
  const mainBannerBack = mainBanner.clone();
  mainBannerBack.position.z = gateZ - 2.75;
  mainBannerBack.rotation.y = Math.PI;

  // Elevated double-tiered Jagati Podium & Wide Central Marble Staircase
  const podiumY = 4.6;
  const podW = 84;
  const podD = 54;
  const podZ = -6;
  addBox(group, podW + 2.4, 1.4, podD + 2.4, 0, 0.7, podZ, sandDark, false, true);
  addBox(group, podW, podiumY, podD, 0, podiumY / 2, podZ, sandMid, true, true);
  addBox(group, podW + 1.6, 0.58, podD + 1.6, 0, podiumY + 0.1, podZ, sandLight, false, true);
  addBox(group, podW - 2.4, 0.25, podD - 2.4, 0, podiumY + 0.35, podZ, marbleCream, false, true);

  for (const sx of [-1, 1]) {
    addBox(group, (podW - 14) / 2, 1.8, 0.9, sx * (7 + (podW - 14) / 4), podiumY + 1.2, podZ + podD / 2 - 0.6, sandLight);
    addBox(group, 0.9, 1.8, podD, sx * (podW / 2 - 0.6), podiumY + 1.2, podZ, sandLight);
  }

  const stairSteps = 10;
  const stairStartZ = podZ + podD / 2 + 9.2;
  const stairEndZ = podZ + podD / 2;
  for (let i = 0; i < stairSteps; i++) {
    const h = ((i + 1) / stairSteps) * podiumY;
    const z = stairStartZ - (i / stairSteps) * (stairStartZ - stairEndZ) - 0.45;
    addBox(group, 13.6, h, 1.25, 0, h / 2, z, marbleCream, false, true);
  }
  // Guardian carved stone plinths flanking the grand staircase
  for (const sx of [-1, 1]) {
    addBox(group, 1.3, 3.4, 10.4, sx * 7.25, 2.2, (stairStartZ + stairEndZ) / 2, sandMid);
    addBox(group, 2.4, 2.1, 2.4, sx * 7.9, 1.05, stairStartZ + 0.5, sandDark);
    const guard = new THREE.Mesh(sphereGeo, goldMat);
    guard.scale.set(0.85, 1.15, 0.95);
    guard.position.set(sx * 7.9, 2.9, stairStartZ + 0.5);
    group.add(guard);
  }

  // Walkable Carved Octagonal-Pillar Mandapa Hall
  const floorTopY = podiumY + 0.48;
  const pillarH = 12.6;
  const mandapaRoofY = floorTopY + pillarH;
  const pillarXs = [-26, -15, -6.8, 6.8, 15, 26];
  const pillarZs = [16, 8, 0, -8, -16, -24];
  for (const px of pillarXs) {
    for (const pz of pillarZs) {
      if (Math.abs(px) < 4) continue;
      addCarvedPillar(group, px, floorTopY, pz, pillarH, sandLight, sandDark, goldMat);
    }
  }

  // Flat Mandapa coffered ceiling + stepped sandstone cornice
  addBox(group, 60, 1.6, 46, 0, mandapaRoofY + 0.8, -4, sandMid);
  addBox(group, 62.8, 0.95, 48.8, 0, mandapaRoofY + 2.0, -4, sandLight);
  addBox(group, 54, 1.3, 40, 0, mandapaRoofY + 3.0, -4, sandDark);

  const jaiBanner = makeBannerMesh('|| जय श्री राम ||', '#d9480f', '#ffe066', 12.6, 2.6);
  jaiBanner.position.set(0, mandapaRoofY - 1.1, 19.2);

  // Flanged Brass Temple Bells gently swinging down the walkable central aisle!
  const bells = [];
  for (let bi = 0; bi < 5; bi++) {
    const bz = 14 - bi * 7.2;
    const bellG = new THREE.Group();
    bellG.position.set(0, mandapaRoofY - 0.15, bz);
    bellG.userData.noBatch = true;
    const chain = new THREE.Mesh(cylGeo, goldMat);
    chain.scale.set(0.08, 2.9, 0.08);
    chain.position.y = -1.45;
    bellG.add(chain);
    const bell = new THREE.Mesh(coneGeo, goldMat);
    bell.scale.set(0.95, 1.38, 0.95);
    bell.position.y = -3.2;
    const lip = new THREE.Mesh(cylGeo, goldMat);
    lip.scale.set(1.02, 0.22, 1.02);
    lip.position.y = -3.88;
    const clapper = new THREE.Mesh(sphereGeo, goldMat);
    clapper.scale.setScalar(0.24);
    clapper.position.y = -4.05;
    bellG.add(bell, lip, clapper);
    bells.push(bellG);
  }

  // Curved Samvarana domes above the front & side Mandapas + soaring MAIN SHIKHARA
  addNagaraShikhara(group, 0, mandapaRoofY + 3.6, 9, 9.4, 15.2, 8, sandLight, sandDark, goldMat, saffronMat, animatedFlags, true);
  addNagaraShikhara(group, -19, mandapaRoofY + 3.6, 2, 7.0, 11.8, 6, sandLight, sandDark, goldMat, saffronMat, animatedFlags, false);
  addNagaraShikhara(group, 19, mandapaRoofY + 3.6, 2, 7.0, 11.8, 6, sandLight, sandDark, goldMat, saffronMat, animatedFlags, false);

  const shikharaZ = -19;
  addNagaraShikhara(group, 0, mandapaRoofY + 3.6, shikharaZ, 12.8, 37.5, 12, sandLight, sandDark, goldMat, saffronMat, animatedFlags, true);
  for (const [ux, uz, ur, uh] of [
    [-11.5, shikharaZ + 2, 5.2, 19],
    [11.5, shikharaZ + 2, 5.2, 19],
    [0, shikharaZ + 11.5, 5.8, 20],
    [-8.5, shikharaZ - 8.5, 4.5, 16],
    [8.5, shikharaZ - 8.5, 4.5, 16],
  ]) {
    addNagaraShikhara(group, ux, mandapaRoofY + 3.6, uz, ur, uh, 7, sandLight, sandDark, goldMat, saffronMat, animatedFlags, false);
  }

  // --- REAL SCULPTED RAM LALLA STATUE & GARBHAGRIHA SANCTUM ---
  addBox(group, 14.8, 12.2, 3.2, 0, floorTopY + 6.1, -24.8, sandMid);
  const tilakMesh = buildRamLallaStatue(
    group,
    floorTopY,
    -22.2,
    { marbleCream, goldMat, saffronMat, sanctumGlow, sanctumRed, marigoldMat },
    animatedFlames
  );

  // Batch all static architecture (~450 pieces -> ~14 draw calls!)
  batchGroupByMaterial(group, true);

  // Re-attach dynamic unbatched elements safely on top!
  group.add(mainBanner, mainBannerBack, jaiBanner, tilakMesh);
  for (const b of bells) group.add(b);
  for (const f of animatedFlags) group.add(f.group);
  // Single batched InstancedMesh for ALL 9 dancing sanctum diya flames (1 draw call!)
  const flamesInst = new THREE.InstancedMesh(coneGeo, sharedFlameMat, animatedFlames.length);
  const fDummy = new THREE.Object3D();
  animatedFlames.forEach((fl, i) => {
    fDummy.position.set(fl.x, fl.y, fl.z);
    fDummy.scale.set(fl.sx, fl.sy, fl.sx);
    fDummy.updateMatrix();
    flamesInst.setMatrixAt(i, fDummy.matrix);
  });
  flamesInst.instanceMatrix.needsUpdate = true;
  group.add(flamesInst);

  const colliders = [
    { x: cx, z: cz - halfD + 1.3, halfW: halfW, halfD: 1.8 },
    { x: cx - halfW + 1.3, z: cz, halfW: 1.8, halfD: halfD },
    { x: cx + halfW - 1.3, z: cz, halfW: 1.8, halfD: halfD },
    { x: cx - 9 - frontSegW / 2, z: cz + gateZ, halfW: frontSegW / 2, halfD: 1.8 },
    { x: cx + 9 + frontSegW / 2, z: cz + gateZ, halfW: frontSegW / 2, halfD: 1.8 },
    // Respectful railing in front of Ram Lalla altar so player stands with perfect darshan sightline!
    { x: cx, z: cz - 17.5, halfW: 6.2, halfD: 1.2 },
    { x: cx, z: cz - 24.5, halfW: 8.2, halfD: 2.2 },
    { x: cx - (podW + 14) / 4 - 3.5, z: cz + podZ + podD / 2 - 2, halfW: (podW - 14) / 4 + 2, halfD: 1.8 },
    { x: cx + (podW + 14) / 4 + 3.5, z: cz + podZ + podD / 2 - 2, halfW: (podW - 14) / 4 + 2, halfD: 1.8 },
    { x: cx - podW / 2 + 1.2, z: cz + podZ, halfW: 1.8, halfD: podD / 2 },
    { x: cx + podW / 2 - 1.2, z: cz + podZ, halfW: 1.8, halfD: podD / 2 },
  ];

  function sampleGroundY(wx, wz) {
    const lx = wx - cx;
    const lz = wz - cz;
    if (Math.abs(lx) <= 6.8 && lz <= stairStartZ && lz >= stairEndZ) {
      const t = (stairStartZ - lz) / (stairStartZ - stairEndZ);
      return 0.22 + Math.max(0, Math.min(1, t)) * floorTopY;
    }
    if (Math.abs(lx) <= podW / 2 - 1.2 && lz >= podZ - podD / 2 + 1 && lz <= podZ + podD / 2 - 0.5) {
      return 0.18 + floorTopY;
    }
    if (Math.abs(lx) <= halfW && Math.abs(lz) <= halfD) return 0.46;
    return null;
  }

  return {
    id: block.id,
    name: 'Shri Ram Mandir',
    badgeIcon: '🛕',
    badgeColor: '#e8590c',
    group,
    bells,
    flags: animatedFlags,
    flames: animatedFlames,
    flamesInst,
    colliders,
    sampleGroundY,
    labelPos: { x: cx, y: 69, z: cz + shikharaZ },
    darshanSpot: { x: cx, y: floorTopY + 0.18, z: cz - 6.5, yaw: Math.PI },
    bounds: block,
  };
}

// ============================================================================
// 2. JAMA MASJID (DELHI)
// ============================================================================
export function buildJamaMasjid(block) {
  const group = new THREE.Group();
  const cx = block.cx;
  const cz = block.cz;
  group.position.set(cx, 0.18, cz);

  const { sharedLandmarkGold: goldMat, sharedLandmarkWater: waterMat } = getSharedMaterials();
  const redStone = new THREE.MeshStandardMaterial({ color: 0xb24433, roughness: 0.84, flatShading: true });
  const redDark = new THREE.MeshStandardMaterial({ color: 0x8f3326, roughness: 0.88, flatShading: true });
  const marbleWhite = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.48, flatShading: true });
  const marbleGrey = new THREE.MeshStandardMaterial({ color: 0xd8d3c9, roughness: 0.58, flatShading: true });
  const domeStripe = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.65 });
  const archVoid = new THREE.MeshStandardMaterial({ color: 0x231a18, roughness: 0.9 });

  const cw = block.w - 4;
  const cd = block.d - 4;
  const halfW = cw / 2;
  const halfD = cd / 2;

  const plinthY = 3.2;
  addBox(group, cw - 4, plinthY, cd - 4, 0, plinthY / 2, 0, redDark, true, true);
  addBox(group, cw - 6, 0.35, cd - 6, 0, plinthY + 0.12, 0, marbleWhite, false, true);
  for (let gx = -52; gx <= 52; gx += 16) {
    addBox(group, 4.2, 0.38, cd - 24, gx, plinthY + 0.14, 6, marbleGrey, false, true);
  }

  const stairSteps = 8;
  const stairStartZ = halfD - 0.5;
  const stairEndZ = halfD - 9.0;
  for (let i = 0; i < stairSteps; i++) {
    const h = ((i + 1) / stairSteps) * plinthY;
    const z = stairStartZ - (i / stairSteps) * (stairStartZ - stairEndZ);
    addBox(group, 22, h, 1.35, 0, h / 2, z, redStone, false, true);
  }

  const hauzZ = 8;
  addBox(group, 18.5, 1.15, 14.5, 0, plinthY + 0.72, hauzZ, marbleWhite);
  addBox(group, 16.0, 0.6, 12.0, 0, plinthY + 0.92, hauzZ, waterMat, false, false);

  const arcH = 7.4;
  addBox(group, 3.2, arcH, cd - 10, -halfW + 4.5, plinthY + arcH / 2, 0, redStone);
  addBox(group, 3.2, arcH, cd - 10, halfW - 4.5, plinthY + arcH / 2, 0, redStone);
  const fSegW = (cw - 32) / 2;
  addBox(group, fSegW, arcH, 3.2, -12 - fSegW / 2, plinthY + arcH / 2, halfD - 5.5, redStone);
  addBox(group, fSegW, arcH, 3.2, 12 + fSegW / 2, plinthY + arcH / 2, halfD - 5.5, redStone);
  addBox(group, cw - 8, 0.65, 3.6, 0, plinthY + arcH + 0.3, halfD - 5.5, marbleWhite, false, false);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const kx = sx * (halfW - 5.5);
      const kz = sz * (halfD - 6.5);
      const ky = plinthY + arcH + 0.5;
      for (const px of [-2.0, 2.0]) {
        for (const pz of [-2.0, 2.0]) {
          addBox(group, 0.55, 4.4, 0.55, kx + px, ky + 2.2, kz + pz, marbleWhite);
        }
      }
      addBox(group, 5.4, 0.6, 5.4, kx, ky + 4.5, kz, redStone);
      const kdome = new THREE.Mesh(sphereGeo, marbleWhite);
      kdome.scale.set(2.4, 2.1, 2.4);
      kdome.position.set(kx, ky + 6.0, kz);
      group.add(kdome);
      const kfin = new THREE.Mesh(coneGeo, goldMat);
      kfin.scale.set(0.24, 2.0, 0.24);
      kfin.position.set(kx, ky + 8.6, kz);
      group.add(kfin);
    }
  }

  const gateZ = halfD - 5.5;
  for (const sx of [-1, 1]) {
    addBox(group, 5.2, 14.5, 5.2, sx * 12.2, plinthY + 7.25, gateZ, redStone);
    addBox(group, 5.8, 0.7, 5.8, sx * 12.2, plinthY + 14.8, gateZ, marbleWhite);
  }
  addBox(group, 29.6, 4.6, 4.8, 0, plinthY + 12.6, gateZ, redStone);
  addBox(group, 30.8, 0.85, 5.4, 0, plinthY + 15.2, gateZ, marbleWhite);
  const jmBanner = makeBannerMesh('जामा मस्जिद · JAMA MASJID', '#146c43', '#ffe066', 18.5, 3.3);
  jmBanner.position.set(0, plinthY + 12.6, gateZ + 2.55);

  const hallZ = -21;
  const hallW = 86;
  const hallD = 24;
  const hallH = 16.5;
  addBox(group, hallW, hallH, hallD, 0, plinthY + hallH / 2, hallZ, redStone);
  addBox(group, hallW + 1.4, 1.0, hallD + 1.4, 0, plinthY + hallH + 0.5, hallZ, marbleWhite);

  addBox(group, 24, 24.5, 25.5, 0, plinthY + 12.25, hallZ + 1.5, redStone);
  addBox(group, 25.6, 1.3, 26.8, 0, plinthY + 24.9, hallZ + 1.5, marbleWhite);
  addBox(group, 20.5, 21.0, 0.9, 0, plinthY + 10.5, hallZ + 14.2, marbleWhite, false, false);
  addBox(group, 15.2, 16.5, 1.2, 0, plinthY + 8.3, hallZ + 14.3, archVoid, false, false);

  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const bx = sx * (17.5 + i * 7.4);
      addBox(group, 5.2, 10.2, 0.7, bx, plinthY + 5.1, hallZ + 12.1, marbleWhite, false, false);
      addBox(group, 4.0, 8.2, 1.0, bx, plinthY + 4.1, hallZ + 12.2, archVoid, false, false);
    }
  }

  addStripedOnionDome(group, 0, plinthY + 25.4, hallZ - 1.0, 9.6, 18.2, marbleWhite, domeStripe, goldMat);
  addStripedOnionDome(group, -26, plinthY + hallH + 0.9, hallZ - 1.0, 6.8, 13.0, marbleWhite, domeStripe, goldMat);
  addStripedOnionDome(group, 26, plinthY + hallH + 0.9, hallZ - 1.0, 6.8, 13.0, marbleWhite, domeStripe, goldMat);

  for (const sx of [-1, 1]) {
    const mx = sx * (hallW / 2 + 5.2);
    const mz = hallZ + 10;
    const minH = 40;
    const bands = 10;
    const bH = minH / bands;
    for (let i = 0; i < bands; i++) {
      const r = 4.2 - (i / bands) * 1.15;
      const seg = new THREE.Mesh(cylGeo, i % 2 === 0 ? redStone : marbleWhite);
      seg.scale.set(r, bH * 1.02, r);
      seg.position.set(mx, plinthY + i * bH + bH / 2, mz);
      seg.castShadow = true;
      group.add(seg);
      if (i === 3 || i === 6 || i === 9) {
        const bal = new THREE.Mesh(cylGeo, marbleWhite);
        bal.scale.set(r + 1.05, 0.75, r + 1.05);
        bal.position.set(mx, plinthY + (i + 1) * bH, mz);
        group.add(bal);
      }
    }
    const topY = plinthY + minH + 0.5;
    for (let pi = 0; pi < 6; pi++) {
      const a = (pi / 6) * Math.PI * 2;
      addBox(group, 0.45, 4.2, 0.45, mx + Math.cos(a) * 2.1, topY + 2.1, mz + Math.sin(a) * 2.1, marbleWhite);
    }
    const mdome = new THREE.Mesh(sphereGeo, marbleWhite);
    mdome.scale.set(2.5, 2.3, 2.5);
    mdome.position.set(mx, topY + 5.2, mz);
    group.add(mdome);
    const mfin = new THREE.Mesh(coneGeo, goldMat);
    mfin.scale.set(0.32, 3.8, 0.32);
    mfin.position.set(mx, topY + 8.6, mz);
    group.add(mfin);
  }

  batchGroupByMaterial(group, true);
  group.add(jmBanner);

  const colliders = [
    { x: cx - halfW + 4.5, z: cz, halfW: 2.0, halfD: halfD - 4 },
    { x: cx + halfW - 4.5, z: cz, halfW: 2.0, halfD: halfD - 4 },
    { x: cx, z: cz + hallZ, halfW: hallW / 2 + 1, halfD: hallD / 2 + 1 },
    { x: cx, z: cz + hauzZ, halfW: 9.6, halfD: 7.5 },
    { x: cx - 12 - fSegW / 2, z: cz + gateZ, halfW: fSegW / 2, halfD: 2.0 },
    { x: cx + 12 + fSegW / 2, z: cz + gateZ, halfW: fSegW / 2, halfD: 2.0 },
    { x: cx - (hallW / 2 + 5.2), z: cz + hallZ + 10, r: 4.5, isCircle: true },
    { x: cx + (hallW / 2 + 5.2), z: cz + hallZ + 10, r: 4.5, isCircle: true },
  ];

  function sampleGroundY(wx, wz) {
    const lx = wx - cx;
    const lz = wz - cz;
    if (Math.abs(lx) <= 10.5 && lz <= stairStartZ && lz >= stairEndZ) {
      const t = (stairStartZ - lz) / (stairStartZ - stairEndZ);
      return 0.22 + Math.max(0, Math.min(1, t)) * (plinthY + 0.35);
    }
    if (Math.abs(lx) <= halfW - 3 && Math.abs(lz) <= halfD - 3) return 0.18 + plinthY + 0.3;
    return null;
  }

  return {
    id: block.id,
    name: 'Jama Masjid',
    badgeIcon: '🕌',
    badgeColor: '#198754',
    group,
    bells: [],
    flags: [],
    flames: [],
    colliders,
    sampleGroundY,
    labelPos: { x: cx, y: 58, z: cz + hallZ },
    bounds: block,
  };
}
