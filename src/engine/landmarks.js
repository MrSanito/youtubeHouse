// Grand walkable monumental landmarks inspired by the user's reference screenshots:
// 1. Shri Ram Mandir (Ayodhya) — Nagara-style Bansi Paharpur sandstone complex with Parkota
//    wall, 4 corner shikhara towers, front Torana gate banner ("श्री राम मंदिर"), wide marble
//    stairs, 36-pillar walkable Mandapa hall with hanging golden bells & "|| जय श्री राम ||"
//    banner, warm glowing Garbhagriha sanctum, banded main Shikhara with Urushringas, golden
//    amalaka, kalasha & fluttering saffron flags!
// 2. Jama Masjid (Delhi) — Elevated red-sandstone Mughal complex with wide grand staircases,
//    marble Sahn courtyard, central turquoise Hauz ablution tank, cloister arcades, corner
//    chhatri kiosks, grand central Pishtaq arch, 3 bulbous black-and-white striped marble onion
//    domes, and twin towering red-and-white banded minarets!
// Uses batchGroupByMaterial() so both monumental landmarks stay ~10-12 draw calls each!

import * as THREE from 'three';
import { batchGroupByMaterial } from './buildings';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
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
  ctx.font = 'bold 54px "Noto Sans Devanagari", "Segoe UI", Arial, sans-serif';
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

// Smooth tapered Nagara Shikhara tower with alternating carved sandstone bands!
function addBandedShikhara(parent, x, baseY, z, baseR, height, bands, matLight, matDark, goldMat, saffronMat, addFlag = false) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);
  const segH = height / bands;

  for (let i = 0; i < bands; i++) {
    const t0 = i / bands;
    const t1 = (i + 1) / bands;
    // Graceful Nagara parabolic taper
    const r0 = baseR * Math.pow(1 - t0 * 0.72, 0.78);
    const r1 = baseR * Math.pow(1 - t1 * 0.72, 0.78);
    const mat = i % 2 === 0 ? matLight : matDark;
    const layer = new THREE.Mesh(boxGeo, mat);
    const w = (r0 + r1) * 0.94;
    layer.scale.set(w, segH * 1.02, w);
    layer.position.y = i * segH + segH / 2;
    layer.castShadow = true;
    layer.receiveShadow = true;
    g.add(layer);

    // Subtle protruding carved cornice every other tier
    if (i % 2 === 1 && i < bands - 1) {
      const rib = new THREE.Mesh(boxGeo, matLight);
      rib.scale.set(w * 1.08, segH * 0.22, w * 1.08);
      rib.position.y = (i + 1) * segH;
      g.add(rib);
    }
  }

  // Fluted golden Amalaka disc + Kalasha spire finial
  const topY = height;
  const topR = baseR * 0.34;
  const amalaka = new THREE.Mesh(cylGeo, goldMat);
  amalaka.scale.set(topR * 1.45, segH * 0.65, topR * 1.45);
  amalaka.position.y = topY + segH * 0.25;
  g.add(amalaka);

  const kalasha = new THREE.Mesh(coneGeo, goldMat);
  kalasha.scale.set(topR * 0.72, segH * 2.2, topR * 0.72);
  kalasha.position.y = topY + segH * 1.55;
  g.add(kalasha);

  if (addFlag) {
    const pole = new THREE.Mesh(cylGeo, goldMat);
    pole.scale.set(0.14, 5.2, 0.14);
    pole.position.y = topY + segH * 2.2 + 2.4;
    g.add(pole);

    const flag = new THREE.Mesh(boxGeo, saffronMat);
    flag.scale.set(4.6, 2.2, 0.16);
    flag.position.set(2.35, topY + segH * 2.2 + 4.0, 0);
    g.add(flag);
  }
  parent.add(g);
}

// Onion dome LatheGeometry for Jama Masjid
function createOnionDomeGeo(radius, height) {
  const pts = [];
  const segs = 14;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    let r;
    if (t < 0.22) {
      r = radius * (0.86 + Math.sin((t / 0.22) * (Math.PI / 2)) * 0.14);
    } else if (t < 0.65) {
      const k = (t - 0.22) / 0.43;
      r = radius * Math.cos(k * Math.PI * 0.42);
    } else {
      const k = (t - 0.65) / 0.35;
      r = Math.max(0.02, radius * 0.25 * (1 - k));
    }
    pts.push(new THREE.Vector2(r, t * height));
  }
  return new THREE.LatheGeometry(pts, 18);
}

function addStripedOnionDome(parent, x, baseY, z, radius, height, marbleMat, stripeMat, goldMat) {
  const g = new THREE.Group();
  g.position.set(x, baseY, z);

  // Marble drum base
  const drum = new THREE.Mesh(cylGeo, marbleMat);
  drum.scale.set(radius * 0.9, 3.0, radius * 0.9);
  drum.position.y = 1.5;
  drum.castShadow = true;
  g.add(drum);

  // Smooth bulbous onion dome
  const dome = new THREE.Mesh(createOnionDomeGeo(radius, height), marbleMat);
  dome.position.y = 2.8;
  dome.castShadow = true;
  g.add(dome);

  // Signature Delhi Jama Masjid vertical dark charcoal marble rib stripes!
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    const a = (i / stripes) * Math.PI * 2;
    const rib = new THREE.Mesh(boxGeo, stripeMat);
    rib.scale.set(0.28, height * 0.66, radius * 1.98);
    rib.position.y = 2.8 + height * 0.36;
    rib.rotation.y = a;
    g.add(rib);
  }

  // Inverted lotus collar & tall golden crescent finial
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

  // Bansi Paharpur pink-sandstone & cream-marble palette
  const sandLight = new THREE.MeshStandardMaterial({ color: 0xe3c39a, roughness: 0.82, flatShading: true });
  const sandMid = new THREE.MeshStandardMaterial({ color: 0xc99f72, roughness: 0.85, flatShading: true });
  const sandDark = new THREE.MeshStandardMaterial({ color: 0xa67c52, roughness: 0.88, flatShading: true });
  const marbleCream = new THREE.MeshStandardMaterial({ color: 0xf4eee4, roughness: 0.58, flatShading: true });
  const marbleAlt = new THREE.MeshStandardMaterial({ color: 0xe2d4be, roughness: 0.65, flatShading: true });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.25, metalness: 0.72 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xd9480f, emissiveIntensity: 0.18, roughness: 0.6 });
  const sanctumGlow = new THREE.MeshStandardMaterial({ color: 0xffdf7a, emissive: 0xffa62b, emissiveIntensity: 0.75, roughness: 0.3 });
  const sanctumRed = new THREE.MeshStandardMaterial({ color: 0xa31c1c, roughness: 0.65 });
  const gardenMat = new THREE.MeshStandardMaterial({ color: 0x6ec653, roughness: 0.94, flatShading: true });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2cc2e8, emissive: 0x107da1, emissiveIntensity: 0.12, roughness: 0.18 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xffa600, roughness: 0.6 });

  const cw = block.w - 4; // ~130
  const cd = block.d - 4; // ~82
  const halfW = cw / 2;   // 65
  const halfD = cd / 2;   // 41

  // Base sacred marble campus ground
  addBox(group, cw + 4, 0.28, cd + 4, 0, 0.14, 0, marbleCream, false, true);
  // Subtle checkered marble courtyard bands
  for (let gx = -56; gx <= 56; gx += 16) {
    addBox(group, 6.2, 0.3, cd - 10, gx, 0.15, 0, marbleAlt, false, true);
  }

  // Flanking courtyard garden beds & mini water ponds near front entrance
  for (const sx of [-1, 1]) {
    addBox(group, 22, 0.42, 16, sx * 38, 0.21, 24, gardenMat, false, true);
    addBox(group, 10, 0.48, 8, sx * 38, 0.24, 24, marbleCream, false, true);
    addBox(group, 8.2, 0.42, 6.2, sx * 38, 0.29, 24, waterMat, false, false);
  }

  // --- Parkota Perimeter Wall + 4 Corner Tiered Shikhara Pavilions ---
  const wallH = 6.2;
  addBox(group, cw, wallH, 2.6, 0, wallH / 2, -halfD + 1.3, sandMid); // Back (North)
  addBox(group, 2.6, wallH, cd, -halfW + 1.3, wallH / 2, 0, sandMid); // Left (West)
  addBox(group, 2.6, wallH, cd, halfW - 1.3, wallH / 2, 0, sandMid);  // Right (East)
  // Front wall split cleanly for grand Singh Dwar gateway opening (18 units wide!)
  const frontSegW = (cw - 18) / 2;
  addBox(group, frontSegW, wallH, 2.6, -9 - frontSegW / 2, wallH / 2, halfD - 1.3, sandMid);
  addBox(group, frontSegW, wallH, 2.6, 9 + frontSegW / 2, wallH / 2, halfD - 1.3, sandMid);
  // Decorative sandstone top coping band on walls
  addBox(group, cw + 0.8, 0.7, 3.3, 0, wallH + 0.35, -halfD + 1.3, sandLight, false, false);

  // 4 Corner Shikhara Towers on Parkota
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const tx = sx * (halfW - 2.4);
      const tz = sz * (halfD - 2.4);
      addBox(group, 8.8, 8.5, 8.8, tx, 4.25, tz, sandMid);
      addBox(group, 9.6, 0.9, 9.6, tx, 8.7, tz, sandLight);
      addBandedShikhara(group, tx, 9.1, tz, 4.1, 12.5, 8, sandLight, sandDark, goldMat, saffronMat, true);
    }
  }

  // --- Iconic Front Entrance Gate (Singh Dwar Torana with "श्री राम मंदिर" banner) ---
  const gateZ = halfD - 1.3;
  for (const sx of [-1, 1]) {
    addBox(group, 7.6, 12.5, 7.6, sx * 12.2, 6.25, gateZ, sandLight);
    addBox(group, 8.5, 0.9, 8.5, sx * 12.2, 12.7, gateZ, sandDark);
    addBandedShikhara(group, sx * 12.2, 13.1, gateZ, 3.8, 13.5, 9, sandLight, sandDark, goldMat, saffronMat, sx === 1);
  }
  // Overhead Torana bridge beam spanning gateway opening
  addBox(group, 19.6, 4.4, 5.2, 0, 11.4, gateZ, sandLight);
  addBox(group, 21.0, 0.85, 6.0, 0, 13.8, gateZ, sandDark);
  // Marigold garland spheres under arch
  for (let gx = -7.5; gx <= 7.5; gx += 1.5) {
    const gBall = new THREE.Mesh(sphereGeo, marigoldMat);
    gBall.scale.setScalar(0.45);
    gBall.position.set(gx, 9.15, gateZ + 2.4);
    group.add(gBall);
  }
  // Front crisp CanvasTexture sign banner ("श्री राम मंदिर")
  const mainBanner = makeBannerMesh('श्री राम मंदिर', '#e04f1e', '#ffd147', 16.2, 3.5);
  mainBanner.position.set(0, 11.4, gateZ + 2.75);
  const mainBannerBack = mainBanner.clone();
  mainBannerBack.position.z = gateZ - 2.75;
  mainBannerBack.rotation.y = Math.PI;
  group.add(mainBanner, mainBannerBack);

  // --- Elevated Jagati Podium & Wide Central Marble Staircase ---
  const podiumY = 4.6;
  const podW = 84;
  const podD = 54;
  const podZ = -6;
  addBox(group, podW, podiumY, podD, 0, podiumY / 2, podZ, sandMid, true, true);
  addBox(group, podW + 1.4, 0.55, podD + 1.4, 0, podiumY + 0.1, podZ, sandLight, false, true);
  // Marble podium floor surface
  addBox(group, podW - 2.4, 0.25, podD - 2.4, 0, podiumY + 0.35, podZ, marbleCream, false, true);

  // Carved stone balustrades bordering upper Jagati platform (leaving front staircase open!)
  for (const sx of [-1, 1]) {
    addBox(group, (podW - 14) / 2, 1.8, 0.9, sx * (7 + (podW - 14) / 4), podiumY + 1.2, podZ + podD / 2 - 0.6, sandLight);
    addBox(group, 0.9, 1.8, podD, sx * (podW / 2 - 0.6), podiumY + 1.2, podZ, sandLight);
  }

  // Broad central staircase (10 crisp steps ascending from y=0.2 -> y=4.6!)
  const stairSteps = 10;
  const stairStartZ = podZ + podD / 2 + 9.2;
  const stairEndZ = podZ + podD / 2;
  for (let i = 0; i < stairSteps; i++) {
    const h = ((i + 1) / stairSteps) * podiumY;
    const z = stairStartZ - (i / stairSteps) * (stairStartZ - stairEndZ) - 0.45;
    addBox(group, 13.6, h, 1.25, 0, h / 2, z, marbleCream, false, true);
  }
  for (const sx of [-1, 1]) {
    addBox(group, 1.2, 3.2, 10.2, sx * 7.2, 2.2, (stairStartZ + stairEndZ) / 2, sandMid);
  }

  // --- Walkable Pillared Mandapa Halls (inspired by Image 4!) ---
  const floorTopY = podiumY + 0.48;
  const pillarH = 12.2;
  const mandapaRoofY = floorTopY + pillarH;

  // 36 Carved Sandstone Pillars lining wide walkable aisles straight to Garbhagriha
  const pillarXs = [-26, -15, -6.5, 6.5, 15, 26];
  const pillarZs = [16, 8, 0, -8, -16, -24];
  for (const px of pillarXs) {
    for (const pz of pillarZs) {
      // Leave clear central hall sightline straight down the aisle
      if (Math.abs(px) < 4) continue;
      addBox(group, 2.2, 1.2, 2.2, px, floorTopY + 0.6, pz, sandDark);
      addBox(group, 1.5, pillarH - 2.4, 1.5, px, floorTopY + pillarH / 2, pz, sandLight);
      addBox(group, 2.0, 0.5, 2.0, px, floorTopY + pillarH * 0.52, pz, sandDark, false, false);
      addBox(group, 2.35, 1.2, 2.35, px, floorTopY + pillarH - 0.6, pz, sandDark);
    }
  }

  // Flat Mandapa ceiling slab + ornate stepped exterior cornice bands
  addBox(group, 60, 1.6, 46, 0, mandapaRoofY + 0.8, -4, sandMid);
  addBox(group, 62.6, 0.9, 48.6, 0, mandapaRoofY + 2.0, -4, sandLight);
  addBox(group, 54, 1.3, 40, 0, mandapaRoofY + 3.0, -4, sandDark);

  // "|| जय श्री राम ||" golden lintel banner above front Mandapa colonnade!
  const jaiBanner = makeBannerMesh('|| जय श्री राम ||', '#d9480f', '#ffe066', 12.2, 2.6);
  jaiBanner.position.set(0, mandapaRoofY - 1.2, 19.2);
  group.add(jaiBanner);

  // 5 Hanging Golden Temple Bells down the walkable central aisle!
  const bells = [];
  for (let bi = 0; bi < 4; bi++) {
    const bz = 12 - bi * 8.5;
    const bellG = new THREE.Group();
    bellG.position.set(0, mandapaRoofY - 0.2, bz);
    bellG.userData.noBatch = true;
    const chain = new THREE.Mesh(cylGeo, goldMat);
    chain.scale.set(0.08, 3.0, 0.08);
    chain.position.y = -1.5;
    chain.userData.noBatch = true;
    bellG.add(chain);
    const bell = new THREE.Mesh(coneGeo, goldMat);
    bell.scale.set(0.88, 1.35, 0.88);
    bell.position.y = -3.3;
    bell.userData.noBatch = true;
    bellG.add(bell);
    bells.push(bellG);
  }

  // Stepped pyramidal Samvarana domes above the front & side Mandapas
  addBandedShikhara(group, 0, mandapaRoofY + 3.6, 9, 9.2, 14.5, 9, sandLight, sandDark, goldMat, saffronMat, true);
  addBandedShikhara(group, -19, mandapaRoofY + 3.6, 2, 6.8, 11.2, 7, sandLight, sandDark, goldMat, saffronMat, false);
  addBandedShikhara(group, 19, mandapaRoofY + 3.6, 2, 6.8, 11.2, 7, sandLight, sandDark, goldMat, saffronMat, false);

  // --- Soaring MAIN NAGARA SHIKHARA above Garbhagriha (56+ units tall!) ---
  const shikharaZ = -19;
  addBandedShikhara(group, 0, mandapaRoofY + 3.6, shikharaZ, 12.6, 36.5, 14, sandLight, sandDark, goldMat, saffronMat, true);
  // Urushringa miniature subsidiary spires hugging the main tower
  for (const [ux, uz, ur, uh] of [
    [-11.5, shikharaZ + 2, 5.2, 18],
    [11.5, shikharaZ + 2, 5.2, 18],
    [0, shikharaZ + 11.5, 5.6, 19],
    [-8.5, shikharaZ - 8.5, 4.4, 15],
    [8.5, shikharaZ - 8.5, 4.4, 15],
  ]) {
    addBandedShikhara(group, ux, mandapaRoofY + 3.6, uz, ur, uh, 8, sandLight, sandDark, goldMat, saffronMat, false);
  }

  // --- Glowing Inner Garbhagriha Sanctum Shrine at the back of the aisle ---
  addBox(group, 14, 11.2, 3.2, 0, floorTopY + 5.6, -24.5, sandMid);
  addBox(group, 9.6, 8.6, 0.8, 0, floorTopY + 4.3, -22.7, sanctumRed, false, false);
  addBox(group, 7.6, 7.0, 0.6, 0, floorTopY + 3.8, -22.4, sanctumGlow, false, false);
  // Ornate golden inner frame & shrine silhouette
  addBox(group, 10.6, 0.7, 1.3, 0, floorTopY + 8.8, -22.5, goldMat, false, false);
  addBox(group, 0.7, 8.8, 1.3, -5.0, floorTopY + 4.4, -22.5, goldMat, false, false);
  addBox(group, 0.7, 8.8, 1.3, 5.0, floorTopY + 4.4, -22.5, goldMat, false, false);
  // Stylized golden sacred idol silhouette inside lit sanctum
  addBox(group, 1.6, 2.8, 0.9, 0, floorTopY + 2.4, -21.9, goldMat, false, false);
  const halo = new THREE.Mesh(cylGeo, goldMat);
  halo.rotation.x = Math.PI / 2;
  halo.scale.set(1.5, 0.25, 1.5);
  halo.position.set(0, floorTopY + 4.2, -22.0);
  group.add(halo);

  // Batch static architectural geometry (~350 parts -> ~10 draw calls!)
  batchGroupByMaterial(group, true);
  // Attach animated swinging golden bells cleanly after batching
  for (const b of bells) group.add(b);

  // World-space colliders (keeping front gate & wide stairs & interior aisle OPEN & walkable!)
  const colliders = [
    // Parkota outer walls
    { x: cx, z: cz - halfD + 1.3, halfW: halfW, halfD: 1.8 },
    { x: cx - halfW + 1.3, z: cz, halfW: 1.8, halfD: halfD },
    { x: cx + halfW - 1.3, z: cz, halfW: 1.8, halfD: halfD },
    { x: cx - 9 - frontSegW / 2, z: cz + gateZ, halfW: frontSegW / 2, halfD: 1.8 },
    { x: cx + 9 + frontSegW / 2, z: cz + gateZ, halfW: frontSegW / 2, halfD: 1.8 },
    // Sanctum rear wall so you stop respectfully in front of Garbhagriha
    { x: cx, z: cz - 24.5, halfW: 7.5, halfD: 2.2 },
    // Left & right raised podium flanks (prevents walking straight through podium sides; front stairs stay open!)
    { x: cx - (podW + 14) / 4 - 3.5, z: cz + podZ + podD / 2 - 2, halfW: (podW - 14) / 4 + 2, halfD: 1.8 },
    { x: cx + (podW + 14) / 4 + 3.5, z: cz + podZ + podD / 2 - 2, halfW: (podW - 14) / 4 + 2, halfD: 1.8 },
    { x: cx - podW / 2 + 1.2, z: cz + podZ, halfW: 1.8, halfD: podD / 2 },
    { x: cx + podW / 2 - 1.2, z: cz + podZ, halfW: 1.8, halfD: podD / 2 },
  ];

  // Walkable elevation query (smooth ramp on central marble stairs -> raised Jagati hall!)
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
    if (Math.abs(lx) <= halfW && Math.abs(lz) <= halfD) {
      return 0.46;
    }
    return null;
  }

  return {
    id: block.id,
    name: 'Shri Ram Mandir',
    badgeIcon: '🛕',
    badgeColor: '#e8590c',
    group,
    bells,
    colliders,
    sampleGroundY,
    labelPos: { x: cx, y: 66, z: cz + shikharaZ },
    bounds: block,
    walkSpots: [
      // Inside main walkable marble aisle
      { x: cx - 3.2, z: cz + 14, y: floorTopY + 0.18, r: 2.2 },
      { x: cx + 3.2, z: cz + 5, y: floorTopY + 0.18, r: 2.2 },
      { x: cx - 2.6, z: cz - 6, y: floorTopY + 0.18, r: 2.2 },
      { x: cx + 2.6, z: cz - 14, y: floorTopY + 0.18, r: 2.2 },
    ],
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

  const redStone = new THREE.MeshStandardMaterial({ color: 0xb24433, roughness: 0.84, flatShading: true });
  const redDark = new THREE.MeshStandardMaterial({ color: 0x8f3326, roughness: 0.88, flatShading: true });
  const marbleWhite = new THREE.MeshStandardMaterial({ color: 0xf7f4ee, roughness: 0.48, flatShading: true });
  const marbleGrey = new THREE.MeshStandardMaterial({ color: 0xd8d3c9, roughness: 0.58, flatShading: true });
  const domeStripe = new THREE.MeshStandardMaterial({ color: 0x2c3038, roughness: 0.65 });
  const archVoid = new THREE.MeshStandardMaterial({ color: 0x231a18, roughness: 0.9 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc83b, roughness: 0.25, metalness: 0.72 });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x29b6f6, emissive: 0x0f7aa8, emissiveIntensity: 0.14, roughness: 0.18 });

  const cw = block.w - 4; // ~130
  const cd = block.d - 4; // ~82
  const halfW = cw / 2;
  const halfD = cd / 2;

  // High elevated Red Sandstone Mughal Plinth
  const plinthY = 3.2;
  addBox(group, cw - 4, plinthY, cd - 4, 0, plinthY / 2, 0, redDark, true, true);
  // Expansive white/ivory checkered marble courtyard (Sahn)
  addBox(group, cw - 6, 0.35, cd - 6, 0, plinthY + 0.12, 0, marbleWhite, false, true);
  for (let gx = -52; gx <= 52; gx += 16) {
    addBox(group, 4.2, 0.38, cd - 24, gx, plinthY + 0.14, 6, marbleGrey, false, true);
  }

  // Grand ceremonial red-sandstone staircase at front (+Z)
  const stairSteps = 8;
  const stairStartZ = halfD - 0.5;
  const stairEndZ = halfD - 9.0;
  for (let i = 0; i < stairSteps; i++) {
    const h = ((i + 1) / stairSteps) * plinthY;
    const z = stairStartZ - (i / stairSteps) * (stairStartZ - stairEndZ);
    addBox(group, 22, h, 1.35, 0, h / 2, z, redStone, false, true);
  }

  // Central Square Ablution Pool (Hauz) inside the grand marble courtyard
  const hauzZ = 8;
  addBox(group, 18.5, 1.15, 14.5, 0, plinthY + 0.72, hauzZ, marbleWhite);
  addBox(group, 16.0, 0.6, 12.0, 0, plinthY + 0.92, hauzZ, waterMat, false, false);

  // Perimeter Cloister Arcade Walls & Front Grand Gate (leaving wide front stair entry open!)
  const arcH = 7.4;
  addBox(group, 3.2, arcH, cd - 10, -halfW + 4.5, plinthY + arcH / 2, 0, redStone);
  addBox(group, 3.2, arcH, cd - 10, halfW - 4.5, plinthY + arcH / 2, 0, redStone);
  const fSegW = (cw - 32) / 2;
  addBox(group, fSegW, arcH, 3.2, -12 - fSegW / 2, plinthY + arcH / 2, halfD - 5.5, redStone);
  addBox(group, fSegW, arcH, 3.2, 12 + fSegW / 2, plinthY + arcH / 2, halfD - 5.5, redStone);
  // Crisp white marble trim along cloister roofs
  addBox(group, cw - 8, 0.65, 3.6, 0, plinthY + arcH + 0.3, halfD - 5.5, marbleWhite, false, false);

  // 4 Corner White Marble Chhatri Domed Kiosks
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

  // Front grand gateway entrance arch & banner ("Jama Masjid")
  const gateZ = halfD - 5.5;
  for (const sx of [-1, 1]) {
    addBox(group, 5.2, 14.5, 5.2, sx * 12.2, plinthY + 7.25, gateZ, redStone);
    addBox(group, 5.8, 0.7, 5.8, sx * 12.2, plinthY + 14.8, gateZ, marbleWhite);
  }
  addBox(group, 29.6, 4.6, 4.8, 0, plinthY + 12.6, gateZ, redStone);
  addBox(group, 30.8, 0.85, 5.4, 0, plinthY + 15.2, gateZ, marbleWhite);
  const jmBanner = makeBannerMesh('जामा मस्जिद · JAMA MASJID', '#146c43', '#ffe066', 18.5, 3.3);
  jmBanner.position.set(0, plinthY + 12.6, gateZ + 2.55);
  group.add(jmBanner);

  // --- Monumental Red Sandstone Prayer Hall (Liwan) along North (-Z) ---
  const hallZ = -21;
  const hallW = 86;
  const hallD = 24;
  const hallH = 16.5;
  addBox(group, hallW, hallH, hallD, 0, plinthY + hallH / 2, hallZ, redStone);
  // Crisp white marble parapet roof trim
  addBox(group, hallW + 1.4, 1.0, hallD + 1.4, 0, plinthY + hallH + 0.5, hallZ, marbleWhite);

  // Towering iconic CENTRAL PISHTAQ archway framed in white marble!
  addBox(group, 24, 24.5, 25.5, 0, plinthY + 12.25, hallZ + 1.5, redStone);
  addBox(group, 25.6, 1.3, 26.8, 0, plinthY + 24.9, hallZ + 1.5, marbleWhite);
  addBox(group, 20.5, 21.0, 0.9, 0, plinthY + 10.5, hallZ + 14.2, marbleWhite, false, false);
  addBox(group, 15.2, 16.5, 1.2, 0, plinthY + 8.3, hallZ + 14.3, archVoid, false, false);

  // Flanking arched side prayer bays (4 on each side!)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const bx = sx * (17.5 + i * 7.4);
      addBox(group, 5.2, 10.2, 0.7, bx, plinthY + 5.1, hallZ + 12.1, marbleWhite, false, false);
      addBox(group, 4.0, 8.2, 1.0, bx, plinthY + 4.1, hallZ + 12.2, archVoid, false, false);
    }
  }

  // --- 3 Iconic Bulbous Black-and-White Striped Marble Onion Domes ---
  addStripedOnionDome(group, 0, plinthY + 25.4, hallZ - 1.0, 9.6, 18.2, marbleWhite, domeStripe, goldMat);
  addStripedOnionDome(group, -26, plinthY + hallH + 0.9, hallZ - 1.0, 6.8, 13.0, marbleWhite, domeStripe, goldMat);
  addStripedOnionDome(group, 26, plinthY + hallH + 0.9, hallZ - 1.0, 6.8, 13.0, marbleWhite, domeStripe, goldMat);

  // --- Twin Towering Banded Octagonal Minarets (54+ units tall!) ---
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
      // Projecting balcony rings at 1/3, 2/3, top
      if (i === 3 || i === 6 || i === 9) {
        const bal = new THREE.Mesh(cylGeo, marbleWhite);
        bal.scale.set(r + 1.05, 0.75, r + 1.05);
        bal.position.set(mx, plinthY + (i + 1) * bH, mz);
        group.add(bal);
      }
    }
    // Delicate top Chhatri dome pavilion + golden spire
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
    if (Math.abs(lx) <= halfW - 3 && Math.abs(lz) <= halfD - 3) {
      return 0.18 + plinthY + 0.3;
    }
    return null;
  }

  return {
    id: block.id,
    name: 'Jama Masjid',
    badgeIcon: '🕌',
    badgeColor: '#198754',
    group,
    bells: [],
    colliders,
    sampleGroundY,
    labelPos: { x: cx, y: 58, z: cz + hallZ },
    bounds: block,
  };
}
