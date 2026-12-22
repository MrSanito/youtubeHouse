// Massive 15x15 low-poly empty city world:
// - Endless 14,000 x 14,000 green plains stretching seamlessly till eternity into misty horizon fog
// - Crisp walled/hedged city perimeter boundary around all house blocks (with grand avenue openings)
// - Wide bold turquoise river cutting right through the middle row (z = 0) with stone embankments
//   & 16 bridges (twin red arch bridges framing the central waterfront plazas)
// - Instanced sidewalks & 1,600 clickable empty plots (ultra-fast single draw calls)
// - 34 multi-layered billowy fluffy cumulus clouds
// - 54 ambient moving cars + 220 articulated walking people roaming plazas, riverfront, parks & streets!

import * as THREE from 'three';
import { CITY } from '@/lib/cityLayout';
import { buildCentralPlaza, buildNorthRiverPlaza, buildParkBlock } from './buildings';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 7);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);
const cloudPuffGeo = new THREE.SphereGeometry(1, 14, 10);

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createFluffyCloud(rand, topMat, underMat) {
  const g = new THREE.Group();
  const baseCount = 5 + Math.floor(rand() * 4);
  const spreadX = 24 + rand() * 22;
  const spreadZ = 14 + rand() * 12;

  for (let i = 0; i < baseCount; i++) {
    const t = i / (baseCount - 1) - 0.5;
    const m = new THREE.Mesh(cloudPuffGeo, underMat);
    m.scale.set(10 + rand() * 9, 3.2 + rand() * 2.2, 9 + rand() * 7);
    m.position.set(t * spreadX + (rand() - 0.5) * 8, -1.2 + (rand() - 0.5) * 1.1, (rand() - 0.5) * spreadZ);
    g.add(m);
  }

  const topCount = 6 + Math.floor(rand() * 5);
  for (let i = 0; i < topCount; i++) {
    const distNorm = Math.abs(i / (topCount - 1) - 0.5) * 2;
    const mound = 1 - distNorm * 0.58;
    const m = new THREE.Mesh(cloudPuffGeo, topMat);
    m.scale.set(
      (8 + rand() * 9) * (0.72 + mound * 0.45),
      (5.5 + rand() * 6.5) * (0.55 + mound * 0.65),
      (7.5 + rand() * 7.5) * (0.72 + mound * 0.42)
    );
    m.position.set(
      (i / (topCount - 1) - 0.5) * spreadX * 0.92 + (rand() - 0.5) * 7,
      1.8 + mound * 4.5 + (rand() - 0.5) * 2.2,
      (rand() - 0.5) * spreadZ * 0.72
    );
    g.add(m);
  }

  for (let i = 0; i < 3; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const m = new THREE.Mesh(cloudPuffGeo, topMat);
    const s = 5 + rand() * 5;
    m.scale.set(s * 1.35, s * 0.58, s);
    m.position.set(side * (spreadX * 0.58 + rand() * 8), 0.5 + rand() * 2, (rand() - 0.5) * spreadZ * 0.8);
    g.add(m);
  }
  return g;
}

export function buildCityWorld(scene, layout, mats) {
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const rand = mulberry32(20261224);

  const groundMat = new THREE.MeshStandardMaterial({ color: 0x95de68, roughness: 0.96, flatShading: true });
  const grassEdgeMat = new THREE.MeshStandardMaterial({ color: 0x87d15b, roughness: 0.96, flatShading: true });
  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x3e454d, roughness: 0.92, flatShading: true });
  const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.88, flatShading: true });
  const yellowDashMat = new THREE.MeshStandardMaterial({ color: 0xf4c430, roughness: 0.72 });
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xf5f7f8, roughness: 0.75 });

  // Vivid bold middle river materials
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x26a6f5,
    emissive: 0x0e67b8,
    emissiveIntensity: 0.14,
    roughness: 0.16,
    metalness: 0.18,
    flatShading: true,
  });
  const riverFoamMat = new THREE.MeshStandardMaterial({
    color: 0xe3f6ff,
    transparent: true,
    opacity: 0.58,
    roughness: 0.35,
  });
  const bankMat = new THREE.MeshStandardMaterial({ color: 0xdfd89e, roughness: 0.94, flatShading: true });
  const quayMat = new THREE.MeshStandardMaterial({ color: 0xedf1f4, roughness: 0.82, flatShading: true });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xd3d9de, roughness: 0.82, flatShading: true });
  const archMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45, flatShading: true });
  const archRedMat = new THREE.MeshStandardMaterial({ color: 0xff4e3a, roughness: 0.4, flatShading: true });

  // Perimeter city boundary wall materials
  const wallBaseMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.84, flatShading: true });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: 0xff5a45, roughness: 0.62, flatShading: true });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd8dee4, roughness: 0.8, flatShading: true });

  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x7cc859, roughness: 0.96, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x6cb84b, roughness: 0.96, flatShading: true });

  const cloudTopMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfffdf6,
    emissiveIntensity: 0.24,
    roughness: 0.92,
    metalness: 0,
    transparent: true,
    opacity: 0.96,
  });
  const cloudUnderMat = new THREE.MeshStandardMaterial({
    color: 0xdbeaf8,
    emissive: 0x99b9d8,
    emissiveIntensity: 0.1,
    roughness: 0.96,
    metalness: 0,
    transparent: true,
    opacity: 0.92,
  });

  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.7, metalness: 0.35 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd166,
    emissiveIntensity: 0.12,
    roughness: 0.25,
  });
  const emptyPlotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    flatShading: true,
  });

  // 1. ENDLESS GREEN GROUND TILL ETERNITY (14,000 x 14,000 blending smoothly into horizon fog!)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(CITY.WORLD_SIZE, CITY.WORLD_SIZE), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. WIDE BOLD RIVER RIGHT IN THE MIDDLE (extends ±6,500 units seamlessly till eternity!)
  const riverSegments = 140;
  const rxMin = -6500;
  const rxMax = 6500;
  const riverPts = [];
  for (let i = 0; i <= riverSegments; i++) {
    const x = rxMin + (i / riverSegments) * (rxMax - rxMin);
    riverPts.push(new THREE.Vector3(x, 0, layout.getRiverCenterZ(x)));
  }

  function makeRibbonGeo(pts, halfWidth, yLevel) {
    const positions = [];
    const indices = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const next = pts[Math.min(pts.length - 1, i + 1)];
      const prev = pts[Math.max(0, i - 1)];
      const tx = next.x - prev.x;
      const tz = next.z - prev.z;
      const len = Math.hypot(tx, tz) || 1;
      const nx = -tz / len;
      const nz = tx / len;

      positions.push(p.x + nx * halfWidth, yLevel, p.z + nz * halfWidth);
      positions.push(p.x - nx * halfWidth, yLevel, p.z - nz * halfWidth);

      if (i < pts.length - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const bankMesh = new THREE.Mesh(makeRibbonGeo(riverPts, CITY.RIVER_HALF_W + 4.2, 0.03), bankMat);
  bankMesh.receiveShadow = true;
  worldGroup.add(bankMesh);

  const riverMesh = new THREE.Mesh(makeRibbonGeo(riverPts, CITY.RIVER_HALF_W, 0.075), riverMat);
  riverMesh.receiveShadow = true;
  worldGroup.add(riverMesh);

  // Crisp stone embankment quay walls flanking both sides of the river inside city blocks
  const quayGroup = new THREE.Group();
  for (const b of layout.blocks) {
    if (b.type !== 'river') continue;
    const rcz = layout.getRiverCenterZ(b.cx);
    for (const side of [-1, 1]) {
      const qz = rcz + side * (CITY.RIVER_HALF_W + 1.0);
      const curb = new THREE.Mesh(boxGeo, quayMat);
      curb.scale.set(b.w + 0.4, 0.55, 1.5);
      curb.position.set(b.cx, 0.28, qz);
      curb.receiveShadow = true;
      quayGroup.add(curb);
    }
  }
  worldGroup.add(quayGroup);

  // Animated shimmering foam streaks drifting along the middle river
  const ripples = [];
  for (let i = 0; i < 64; i++) {
    const m = new THREE.Mesh(boxGeo, riverFoamMat);
    m.scale.set(12 + rand() * 18, 0.035, 0.9 + rand() * 0.65);
    const x = -1800 + rand() * 3600;
    const zOff = (rand() - 0.5) * (CITY.RIVER_HALF_W * 1.48);
    m.position.set(x, 0.11, layout.getRiverCenterZ(x) + zOff);
    worldGroup.add(m);
    ripples.push({ mesh: m, x, zOff, speed: 7 + rand() * 6 });
  }

  // 3. Main City Asphalt Roads
  for (const r of layout.roadsX) {
    const m = new THREE.Mesh(boxGeo, asphaltMat);
    m.scale.set(r.width, 0.08, layout.cityDepth);
    m.position.set(r.center, 0.06, 0);
    m.receiveShadow = true;
    worldGroup.add(m);
  }
  for (const r of layout.roadsZ) {
    const m = new THREE.Mesh(boxGeo, asphaltMat);
    m.scale.set(layout.cityWidth, 0.08, r.width);
    m.position.set(0, 0.062, r.center);
    m.receiveShadow = true;
    worldGroup.add(m);
  }

  // 4. Bridges across the middle river on all 16 N-S roads
  const archGeo = new THREE.TorusGeometry(CITY.RIVER_HALF_W + 2.8, 0.78, 6, 20, Math.PI);
  for (const b of layout.bridges) {
    const deck = new THREE.Mesh(boxGeo, asphaltMat);
    deck.scale.set(b.width, 0.24, b.length);
    deck.position.set(b.x, 0.18, b.z);
    deck.receiveShadow = true;
    worldGroup.add(deck);

    for (const side of [-1, 1]) {
      const rx = b.x + side * (b.width / 2 + 0.55);
      const rail = new THREE.Mesh(boxGeo, bridgeMat);
      rail.scale.set(1.2, 1.5, b.length + 0.8);
      rail.position.set(rx, 0.85, b.z);
      rail.castShadow = true;
      rail.receiveShadow = true;
      worldGroup.add(rail);

      for (const end of [-1, 1]) {
        const post = new THREE.Mesh(boxGeo, mats.trimWhite);
        post.scale.set(1.6, 2.1, 1.6);
        post.position.set(rx, 1.15, b.z + end * (b.length / 2));
        post.castShadow = true;
        worldGroup.add(post);
      }

      if (b.isAvenue) {
        const isCenterBridge = b.index === 6 || b.index === 9;
        const arch = new THREE.Mesh(archGeo, isCenterBridge ? archRedMat : archMat);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(rx, 0.95, b.z);
        arch.scale.set(1, isCenterBridge ? 0.72 : 0.54, 1);
        arch.castShadow = true;
        worldGroup.add(arch);
      }
    }
  }

  // 5. Crisp CITY PERIMETER BOUNDARY WALL around outside of the houses (endless plains beyond!)
  const boundaryPad = 5.5;
  const bxMin = layout.minX - boundaryPad;
  const bxMax = layout.maxX + boundaryPad;
  const bzMin = layout.minZ - boundaryPad;
  const bzMax = layout.maxZ + boundaryPad;

  const wallMats = [];
  const capMats = [];
  const pillarMats = [];
  const dummy = new THREE.Object3D();

  function addWallSegment(cx, cz, lenX, lenZ) {
    dummy.position.set(cx, 1.35, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(lenX, 2.7, lenZ);
    dummy.updateMatrix();
    wallMats.push(dummy.matrix.clone());

    dummy.position.set(cx, 2.85, cz);
    dummy.scale.set(lenX + 0.35, 0.38, lenZ + 0.35);
    dummy.updateMatrix();
    capMats.push(dummy.matrix.clone());

    // Pillars spaced nicely along the segment
    const isX = lenX >= lenZ;
    const len = isX ? lenX : lenZ;
    const steps = Math.max(1, Math.round(len / 32));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps - 0.5;
      dummy.position.set(isX ? cx + t * len : cx, 1.9, isX ? cz : cz + t * len);
      dummy.scale.set(2.0, 3.8, 2.0);
      dummy.updateMatrix();
      pillarMats.push(dummy.matrix.clone());
    }
  }

  // North & South city boundary walls (clean uninterrupted frame along outer boulevard!)
  addWallSegment(0, bzMin, bxMax - bxMin, 1.25);
  addWallSegment(0, bzMax, bxMax - bxMin, 1.25);

  // West & East city boundary walls (open cleanly where the central river flows out to eternity!)
  const riverGapHalf = CITY.RIVER_HALF_W + 4.8;
  const northEdgeLen = -riverGapHalf - bzMin;
  const southEdgeLen = bzMax - riverGapHalf;
  if (northEdgeLen > 2) {
    addWallSegment(bxMin, bzMin + northEdgeLen / 2, 1.25, northEdgeLen);
    addWallSegment(bxMax, bzMin + northEdgeLen / 2, 1.25, northEdgeLen);
  }
  if (southEdgeLen > 2) {
    addWallSegment(bxMin, riverGapHalf + southEdgeLen / 2, 1.25, southEdgeLen);
    addWallSegment(bxMax, riverGapHalf + southEdgeLen / 2, 1.25, southEdgeLen);
  }

  const wallInst = new THREE.InstancedMesh(boxGeo, wallBaseMat, wallMats.length);
  wallMats.forEach((m, i) => wallInst.setMatrixAt(i, m));
  wallInst.castShadow = true;
  wallInst.receiveShadow = true;
  wallInst.instanceMatrix.needsUpdate = true;

  const capInst = new THREE.InstancedMesh(boxGeo, wallCapMat, capMats.length);
  capMats.forEach((m, i) => capInst.setMatrixAt(i, m));
  capInst.instanceMatrix.needsUpdate = true;

  const pillarInst = new THREE.InstancedMesh(boxGeo, pillarMat, pillarMats.length);
  pillarMats.forEach((m, i) => pillarInst.setMatrixAt(i, m));
  pillarInst.castShadow = true;
  pillarInst.instanceMatrix.needsUpdate = true;

  worldGroup.add(wallInst, capInst, pillarInst);

  // 6. Instanced Yellow Lane Dashes & White Crosswalks
  const dashMatrices = [];
  const stripeMatrices = [];

  for (const rz of layout.roadsZ) {
    for (const br of layout.xAxis.blockRanges) {
      for (let x = br.min + 4; x < br.max - 2.5; x += 8.5) {
        dummy.position.set(x, 0.112, rz.center);
        dummy.rotation.set(0, 0, 0);
        if (rz.isAvenue) {
          dummy.scale.set(4.0, 0.02, 0.34);
          dummy.position.z = rz.center - 0.4;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
          dummy.position.z = rz.center + 0.4;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        } else {
          dummy.scale.set(3.5, 0.02, 0.3);
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }

  for (const rx of layout.roadsX) {
    for (const br of layout.zAxis.blockRanges) {
      for (let z = br.min + 4; z < br.max - 2.5; z += 8.5) {
        const overRiver = Math.abs(z - layout.getRiverCenterZ(rx.center)) < CITY.RIVER_HALF_W + 7;
        dummy.position.set(rx.center, overRiver ? 0.31 : 0.112, z);
        dummy.rotation.set(0, 0, 0);
        if (rx.isAvenue) {
          dummy.scale.set(0.34, 0.02, 4.0);
          dummy.position.x = rx.center - 0.4;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
          dummy.position.x = rx.center + 0.4;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        } else {
          dummy.scale.set(0.3, 0.02, 3.5);
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }

  for (const rx of layout.roadsX) {
    for (const rz of layout.roadsZ) {
      const cwX = rx.isAvenue ? 6 : 4;
      for (const sz of [-1, 1]) {
        const cz = rz.center + sz * (rz.width / 2 + 1.9);
        if (cz < layout.minZ + 1 || cz > layout.maxZ - 1) continue;
        for (let i = 0; i < cwX; i++) {
          const t = (i + 0.5) / cwX - 0.5;
          dummy.position.set(rx.center + t * (rx.width - 2.4), 0.115, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.1, 0.02, 2.7);
          dummy.updateMatrix();
          stripeMatrices.push(dummy.matrix.clone());
        }
      }
      const cwZ = rz.isAvenue ? 6 : 4;
      for (const sx of [-1, 1]) {
        const cx = rx.center + sx * (rx.width / 2 + 1.9);
        if (cx < layout.minX + 1 || cx > layout.maxX - 1) continue;
        for (let i = 0; i < cwZ; i++) {
          const t = (i + 0.5) / cwZ - 0.5;
          dummy.position.set(cx, 0.115, rz.center + t * (rz.width - 2.4));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(2.7, 0.02, 1.1);
          dummy.updateMatrix();
          stripeMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }

  const dashInst = new THREE.InstancedMesh(boxGeo, yellowDashMat, dashMatrices.length);
  dashMatrices.forEach((m, i) => dashInst.setMatrixAt(i, m));
  dashInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(dashInst);

  const stripeInst = new THREE.InstancedMesh(boxGeo, whiteLineMat, stripeMatrices.length);
  stripeMatrices.forEach((m, i) => stripeInst.setMatrixAt(i, m));
  stripeInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(stripeInst);

  // 7. Instanced Sidewalks, Grass Pads, Twin Plazas, Parks, Lamps & Perimeter Trees
  const sidewalkMats = [];
  const resPadMats = [];
  const lampPositions = [];
  const trunkMatrices = [];
  const treeMatrices = [];
  let plazaMonument = null;
  let parkIdx = 0;

  function pushTree(x, y, z, s) {
    dummy.position.set(x, y + 0.9 * s, z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(0.24 * s, 1.8 * s, 0.24 * s);
    dummy.updateMatrix();
    trunkMatrices.push(dummy.matrix.clone());

    dummy.position.set(x, y + 2.55 * s, z);
    dummy.scale.set(1.25 * s, 1.35 * s, 1.25 * s);
    dummy.updateMatrix();
    treeMatrices.push(dummy.matrix.clone());
  }

  for (const b of layout.blocks) {
    if (b.type === 'river') {
      continue;
    }

    dummy.position.set(b.cx, 0.11, b.cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.w, 0.22, b.d);
    dummy.updateMatrix();
    sidewalkMats.push(dummy.matrix.clone());

    if (b.type === 'plaza') {
      const built = buildCentralPlaza(b, mats);
      worldGroup.add(built.group);
      plazaMonument = built.monument;
    } else if (b.type === 'north_plaza') {
      worldGroup.add(buildNorthRiverPlaza(b, mats));
    } else if (b.type === 'park') {
      worldGroup.add(buildParkBlock(b, mats, parkIdx++));
    } else {
      dummy.position.set(b.cx, 0.2, b.cz);
      dummy.scale.set(b.w - CITY.SIDEWALK_W * 2, 0.04, b.d - CITY.SIDEWALK_W * 2);
      dummy.updateMatrix();
      resPadMats.push(dummy.matrix.clone());
    }

    lampPositions.push([b.xMin + 1.3, b.zMin + 1.3], [b.xMax - 1.3, b.zMax - 1.3]);
  }

  // Lush tree line right outside the city boundary wall fading into endless green meadow!
  for (let x = bxMin - 18; x <= bxMax + 18; x += 48) {
    pushTree(x + (rand() - 0.5) * 10, 0, bzMin - 16 - rand() * 8, 1.1 + rand() * 0.55);
    pushTree(x + (rand() - 0.5) * 10, 0, bzMax + 16 + rand() * 8, 1.1 + rand() * 0.55);
  }
  for (let z = bzMin - 18; z <= bzMax + 18; z += 48) {
    if (Math.abs(z) < CITY.RIVER_HALF_W + 14) continue;
    pushTree(bxMin - 16 - rand() * 8, 0, z + (rand() - 0.5) * 10, 1.1 + rand() * 0.55);
    pushTree(bxMax + 16 + rand() * 8, 0, z + (rand() - 0.5) * 10, 1.1 + rand() * 0.55);
  }

  const swInst = new THREE.InstancedMesh(boxGeo, sidewalkMat, sidewalkMats.length);
  sidewalkMats.forEach((m, i) => swInst.setMatrixAt(i, m));
  swInst.receiveShadow = true;
  swInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(swInst);

  const padInst = new THREE.InstancedMesh(boxGeo, grassEdgeMat, resPadMats.length);
  resPadMats.forEach((m, i) => padInst.setMatrixAt(i, m));
  padInst.receiveShadow = true;
  padInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(padInst);

  const poleInst = new THREE.InstancedMesh(boxGeo, lampPoleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(icosaGeo, lampBulbMat, lampPositions.length);
  lampPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 2.7, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(0.18, 5.2, 0.18);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix.clone());

    dummy.position.set(x, 5.35, z);
    dummy.scale.set(0.4, 0.32, 0.4);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix.clone());
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  worldGroup.add(poleInst, bulbInst);

  // 8. Instanced Clickable Empty Plots (1,600 plots in ONE draw call)
  const plotGeo = new THREE.BoxGeometry(CITY.PLOT_W - 1.2, 0.05, CITY.PLOT_D - 1.2);
  const emptyPlotsInst = new THREE.InstancedMesh(plotGeo, emptyPlotMat, layout.plots.length);
  emptyPlotsInst.receiveShadow = true;
  const plotIndexToId = [];
  const basePlotMatrices = [];
  const cOdd = new THREE.Color(0x90db65);
  const cEven = new THREE.Color(0x84d159);
  const cRiver = new THREE.Color(0x94e37c);

  layout.plots.forEach((plot, i) => {
    dummy.position.set(plot.x, 0.215, plot.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    const mat = dummy.matrix.clone();
    emptyPlotsInst.setMatrixAt(i, mat);
    basePlotMatrices.push(mat);
    plotIndexToId.push(plot.id);

    const tint = plot.isRiverfront ? cRiver : (plot.px + plot.pz) % 2 === 0 ? cOdd : cEven;
    emptyPlotsInst.setColorAt(i, tint);
  });
  emptyPlotsInst.instanceMatrix.needsUpdate = true;
  if (emptyPlotsInst.instanceColor) emptyPlotsInst.instanceColor.needsUpdate = true;
  worldGroup.add(emptyPlotsInst);

  // 9. Distant scattered meadow trees & soft rolling hills across the endless plain
  for (let i = 0; i < 300; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 760 + rand() * 1450;
    const tx = Math.cos(angle) * dist * 1.18;
    const tz = Math.sin(angle) * dist * 0.92;
    if (Math.abs(tz - layout.getRiverCenterZ(tx)) < CITY.RIVER_HALF_W + 24) continue;
    pushTree(tx, 0, tz, 1.3 + rand() * 1.35);
  }

  const trunkInst = new THREE.InstancedMesh(cylGeo, mats.trunk, trunkMatrices.length);
  const foliageInst = new THREE.InstancedMesh(icosaGeo, mats.foliage1, treeMatrices.length);
  trunkMatrices.forEach((m, i) => trunkInst.setMatrixAt(i, m));
  treeMatrices.forEach((m, i) => foliageInst.setMatrixAt(i, m));
  trunkInst.instanceMatrix.needsUpdate = true;
  foliageInst.instanceMatrix.needsUpdate = true;
  foliageInst.castShadow = true;
  worldGroup.add(trunkInst, foliageInst);

  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 1650 + rand() * 980;
    const hill = new THREE.Mesh(icosaGeo, i % 2 === 0 ? hillMat1 : hillMat2);
    const sx = 120 + rand() * 165;
    const sy = 26 + rand() * 58;
    const sz = 110 + rand() * 145;
    hill.scale.set(sx, sy, sz);
    hill.position.set(Math.cos(a) * dist * 1.25, -sy * 0.36, Math.sin(a) * dist * 0.94);
    worldGroup.add(hill);
  }

  // 10. Fluffy multi-layered cumulus clouds across the sky
  const clouds = [];
  for (let i = 0; i < 38; i++) {
    const cg = createFluffyCloud(rand, cloudTopMat, cloudUnderMat);
    const scale = 0.9 + rand() * 1.45;
    cg.scale.setScalar(scale);
    cg.rotation.y = rand() * Math.PI * 2;
    const baseY = 135 + rand() * 95;
    cg.position.set((rand() - 0.5) * 3200, baseY, (rand() - 0.5) * 2400);
    worldGroup.add(cg);
    clouds.push({ group: cg, speed: 2.8 + rand() * 4.5, baseY, phase: rand() * Math.PI * 2 });
  }

  // 11. Ambient low-poly cars (54 cars cruising avenues & crossing bridges!)
  const traffic = [];
  const trafficColors = [0xff4040, 0xfbbf24, 0x2a8cff, 0x16b877, 0xf97316, 0x8b5cf6, 0xffffff, 0xec4899];
  const carHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffe599,
    emissiveIntensity: 0.15,
  });

  function makeMiniCar(hex) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45, flatShading: true });
    const body = new THREE.Mesh(boxGeo, bodyMat);
    body.scale.set(2.0, 0.9, 4.0);
    body.position.y = 0.65;
    body.castShadow = true;
    g.add(body);
    const cab = new THREE.Mesh(boxGeo, mats.glassRail);
    cab.scale.set(1.75, 0.72, 2.0);
    cab.position.set(0, 1.38, -0.15);
    g.add(cab);
    const roof = new THREE.Mesh(boxGeo, bodyMat);
    roof.scale.set(1.72, 0.14, 1.9);
    roof.position.set(0, 1.78, -0.15);
    g.add(roof);
    const hl1 = new THREE.Mesh(boxGeo, carHeadlightMat);
    hl1.scale.set(0.36, 0.2, 0.12);
    hl1.position.set(-0.62, 0.68, 2.02);
    const hl2 = hl1.clone();
    hl2.position.x = 0.62;
    g.add(hl1, hl2);
    return g;
  }

  for (let i = 0; i < 54; i++) {
    const isHoriz = i % 2 === 0;
    const roadList = isHoriz ? layout.roadsZ : layout.roadsX;
    const road = roadList[(i * 3) % roadList.length];
    const dir = rand() > 0.5 ? 1 : -1;
    const laneOffset = (road.isAvenue ? 4.8 : 2.8) * dir;
    const speed = 16 + rand() * 17;
    const car = makeMiniCar(trafficColors[i % trafficColors.length]);
    worldGroup.add(car);

    const minBound = isHoriz ? layout.minX : layout.minZ;
    const maxBound = isHoriz ? layout.maxX : layout.maxZ;
    const pos = minBound + rand() * (maxBound - minBound);
    traffic.push({ mesh: car, isHoriz, roadCenter: road.center, laneOffset, dir, pos, speed, minBound, maxBound });
  }

  // 12. 220 ARTICULATED PEOPLE ROAMING EVERYWHERE (Plazas, Riverfront, Bridges, Parks, Sidewalks!)
  const people = [];
  const shirtHexes = [0xff4e3a, 0x2563eb, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xf8fafc, 0xf97316, 0x14b8a6];
  const shirtMats = shirtHexes.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78 }));
  const skinMats = [0xf6d0a5, 0xe8b581, 0xc98c58, 0x9c643b].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }));
  const pantsMats = [0x1e293b, 0x334155, 0x475569, 0x2b4570].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.88 }));
  const hairMats = [0x1c1917, 0x442a16, 0x713f12, 0xd97706].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }));

  function createPersonMesh(seedIdx) {
    const g = new THREE.Group();
    const shirt = shirtMats[seedIdx % shirtMats.length];
    const skin = skinMats[(seedIdx * 3) % skinMats.length];
    const pants = pantsMats[(seedIdx * 5) % pantsMats.length];
    const hair = hairMats[(seedIdx * 7) % hairMats.length];
    const hScale = 1.05 + (seedIdx % 4) * 0.1;

    const torso = new THREE.Mesh(boxGeo, shirt);
    torso.scale.set(0.68, 0.9, 0.38);
    torso.position.y = 1.32;
    g.add(torso);

    const head = new THREE.Mesh(boxGeo, skin);
    head.scale.set(0.54, 0.54, 0.54);
    head.position.y = 2.08;
    g.add(head);

    const cap = new THREE.Mesh(boxGeo, hair);
    cap.scale.set(0.58, 0.2, 0.56);
    cap.position.set(0, 2.38, -0.02);
    g.add(cap);

    const legL = new THREE.Mesh(boxGeo, pants);
    legL.scale.set(0.24, 0.78, 0.24);
    legL.position.set(-0.18, 0.42, 0);
    const legR = new THREE.Mesh(boxGeo, pants);
    legR.scale.set(0.24, 0.78, 0.24);
    legR.position.set(0.18, 0.42, 0);
    g.add(legL, legR);

    const armL = new THREE.Mesh(boxGeo, shirt);
    armL.scale.set(0.2, 0.72, 0.22);
    armL.position.set(-0.46, 1.32, 0);
    const armR = new THREE.Mesh(boxGeo, shirt);
    armR.scale.set(0.2, 0.72, 0.22);
    armR.position.set(0.46, 1.32, 0);
    g.add(armL, armR);

    g.scale.setScalar(hScale);
    return { g, legL, legR, armL, armR };
  }

  function addWalker(spec, idx) {
    const p = createPersonMesh(idx);
    worldGroup.add(p.g);
    people.push({ ...p, ...spec, phase: rand() * Math.PI * 2 });
  }

  let pIdx = 0;

  // A) 44 people strolling around the Twin Waterfront Plazas
  const plazas = [layout.centerPlaza, layout.northPlaza].filter(Boolean);
  for (const pz of plazas) {
    for (let i = 0; i < 22; i++) {
      const rx = 10 + rand() * 14;
      const rz = 8 + rand() * 6;
      addWalker(
        {
          kind: 'orbit',
          cx: pz.cx,
          cz: pz.cz,
          rx,
          rz,
          angle: rand() * Math.PI * 2,
          speed: (0.28 + rand() * 0.26) * (rand() > 0.5 ? 1 : -1),
          yBase: 0.34,
        },
        pIdx++
      );
    }
  }

  // B) 44 people roaming along the middle riverfront promenades & crossing the arched bridges!
  for (let i = 0; i < 44; i++) {
    if (i < 24) {
      const side = i % 2 === 0 ? -1 : 1;
      addWalker(
        {
          kind: 'riverwalk',
          side,
          x: layout.minX + rand() * layout.cityWidth,
          dir: rand() > 0.5 ? 1 : -1,
          speed: 5.5 + rand() * 4.5,
          yBase: 0.22,
        },
        pIdx++
      );
    } else {
      const bridge = layout.bridges[(i * 3) % layout.bridges.length];
      const side = i % 2 === 0 ? -1 : 1;
      addWalker(
        {
          kind: 'bridgewalk',
          x: bridge.x + side * (bridge.width / 2 - 1.2),
          z: bridge.z + (rand() - 0.5) * bridge.length,
          minZ: bridge.z - bridge.length / 2 - 2,
          maxZ: bridge.z + bridge.length / 2 + 2,
          dir: rand() > 0.5 ? 1 : -1,
          speed: 4.5 + rand() * 3.5,
          yBase: 0.32,
        },
        pIdx++
      );
    }
  }

  // C) 48 people roaming the 8 community parks
  const parkBlocks = layout.blocks.filter((b) => b.type === 'park');
  for (const pb of parkBlocks) {
    for (let i = 0; i < 6; i++) {
      addWalker(
        {
          kind: 'blockloop',
          block: pb,
          inset: 6 + rand() * 6,
          side: i % 4,
          t: rand(),
          dir: rand() > 0.5 ? 1 : -1,
          speed: 0.05 + rand() * 0.05,
          yBase: 0.28,
        },
        pIdx++
      );
    }
  }

  // D) 84 people walking briskly along sidewalks all over the 15x15 city
  const walkBlocks = layout.blocks.filter((b) => b.type === 'residential');
  for (let i = 0; i < 84; i++) {
    const block = walkBlocks[(i * 5) % walkBlocks.length];
    addWalker(
      {
        kind: 'blockloop',
        block,
        inset: 1.25,
        side: i % 4,
        t: rand(),
        dir: rand() > 0.5 ? 1 : -1,
        speed: 0.055 + rand() * 0.045,
        yBase: 0.22,
      },
      pIdx++
    );
  }

  function updateAmbient(dt, elapsed) {
    if (plazaMonument) {
      plazaMonument.rotation.y += dt * 0.75;
      plazaMonument.position.y = 6.8 + Math.sin(elapsed * 2.1) * 0.35;
    }

    for (const c of clouds) {
      c.group.position.x += c.speed * dt;
      c.group.position.y = c.baseY + Math.sin(elapsed * 0.25 + c.phase) * 2.2;
      if (c.group.position.x > 1650) c.group.position.x = -1650;
    }

    for (const rp of ripples) {
      rp.x += rp.speed * dt;
      if (rp.x > 1800) rp.x = -1800;
      rp.mesh.position.x = rp.x;
      rp.mesh.position.z = layout.getRiverCenterZ(rp.x) + rp.zOff;
    }

    for (const t of traffic) {
      t.pos += t.dir * t.speed * dt;
      if (t.dir > 0 && t.pos > t.maxBound) t.pos = t.minBound;
      if (t.dir < 0 && t.pos < t.minBound) t.pos = t.maxBound;

      if (t.isHoriz) {
        t.mesh.position.set(t.pos, 0.1, t.roadCenter + t.laneOffset);
        t.mesh.rotation.y = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        const overRiver = Math.abs(t.pos - layout.getRiverCenterZ(t.roadCenter)) < CITY.RIVER_HALF_W + 7;
        t.mesh.position.set(t.roadCenter - t.laneOffset, overRiver ? 0.31 : 0.1, t.pos);
        t.mesh.rotation.y = t.dir > 0 ? 0 : Math.PI;
      }
    }

    // Update all 220 articulated roaming people
    for (const p of people) {
      let x = p.g.position.x;
      let z = p.g.position.z;
      let vx = 0;
      let vz = 0;

      if (p.kind === 'orbit') {
        const prevX = p.cx + Math.cos(p.angle) * p.rx;
        const prevZ = p.cz + Math.sin(p.angle) * p.rz;
        p.angle += p.speed * dt;
        x = p.cx + Math.cos(p.angle) * p.rx;
        z = p.cz + Math.sin(p.angle) * p.rz;
        vx = x - prevX;
        vz = z - prevZ;
      } else if (p.kind === 'riverwalk') {
        p.x += p.dir * p.speed * dt;
        if (p.x > layout.maxX - 8) { p.x = layout.maxX - 8; p.dir = -1; }
        if (p.x < layout.minX + 8) { p.x = layout.minX + 8; p.dir = 1; }
        x = p.x;
        z = layout.getRiverCenterZ(x) + p.side * (CITY.RIVER_HALF_W + 2.3);
        vx = p.dir;
        vz = 0;
      } else if (p.kind === 'bridgewalk') {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.maxZ) { p.z = p.maxZ; p.dir = -1; }
        if (p.z < p.minZ) { p.z = p.minZ; p.dir = 1; }
        x = p.x;
        z = p.z;
        vx = 0;
        vz = p.dir;
      } else {
        p.t += p.dir * p.speed * dt;
        if (p.t >= 1) { p.t = 1; p.side = (p.side + 1) % 4; p.dir = -1; }
        else if (p.t <= 0) { p.t = 0; p.side = (p.side + 3) % 4; p.dir = 1; }
        const b = p.block;
        const pad = p.inset;
        if (p.side === 0) { x = b.xMin + pad + p.t * (b.w - pad * 2); z = b.zMin + pad; vx = p.dir; }
        else if (p.side === 2) { x = b.xMin + pad + p.t * (b.w - pad * 2); z = b.zMax - pad; vx = p.dir; }
        else if (p.side === 1) { x = b.xMax - pad; z = b.zMin + pad + p.t * (b.d - pad * 2); vz = p.dir; }
        else { x = b.xMin + pad; z = b.zMin + pad + p.t * (b.d - pad * 2); vz = p.dir; }
      }

      const swing = Math.sin(elapsed * 8.2 + p.phase) * 0.58;
      const bob = Math.abs(Math.sin(elapsed * 8.2 + p.phase)) * 0.1;
      p.g.position.set(x, p.yBase + bob, z);
      if (Math.abs(vx) > 0.0001 || Math.abs(vz) > 0.0001) {
        p.g.rotation.y = Math.atan2(vx, vz);
      }
      p.legL.rotation.x = swing;
      p.legR.rotation.x = -swing;
      p.armL.rotation.x = -swing * 0.78;
      p.armR.rotation.x = swing * 0.78;
    }
  }

  function setNightIntensity(factor) {
    lampBulbMat.emissiveIntensity = 0.12 + factor * 2.2;
    carHeadlightMat.emissiveIntensity = 0.15 + factor * 2.1;
    riverMat.emissiveIntensity = 0.14 + factor * 0.18;
    cloudTopMat.color.setHex(factor > 0.5 ? 0x62779c : 0xffffff);
    cloudTopMat.emissiveIntensity = 0.24 * (1 - factor * 0.8);
    cloudUnderMat.color.setHex(factor > 0.5 ? 0x3b4d6d : 0xdbeaf8);
    cloudUnderMat.emissiveIntensity = 0.1 * (1 - factor * 0.8);
  }

  const zeroMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  let lastOccupied = new Set();

  function syncEmptyPlots(occupiedPlotIds) {
    lastOccupied = occupiedPlotIds;
    for (let i = 0; i < plotIndexToId.length; i++) {
      const id = plotIndexToId[i];
      emptyPlotsInst.setMatrixAt(i, occupiedPlotIds.has(id) ? zeroMatrix : basePlotMatrices[i]);
    }
    emptyPlotsInst.instanceMatrix.needsUpdate = true;
  }

  function resolveEmptyPlotHit(instanceId) {
    if (typeof instanceId !== 'number') return null;
    const id = plotIndexToId[instanceId];
    if (!id || lastOccupied.has(id)) return null;
    return id;
  }

  return {
    worldGroup,
    emptyPlotsInst,
    resolveEmptyPlotHit,
    updateAmbient,
    setNightIntensity,
    syncEmptyPlots,
  };
}
