// ULTRA-OPTIMIZED 21x21 low-poly city world (3,184 buildable plots!):
// Cuts WebGL draw calls drastically using InstancedMesh batching so even budget phones hit smooth FPS!
// - Articulated walking people -> 5 InstancedMesh draw calls
// - Fluffy cumulus clouds -> 2 InstancedMesh draw calls with lighter spheres
// - Traffic vehicles (sedans, SUVs, vans) -> 5 InstancedMesh draw calls
// - River shimmer ripples -> 1 InstancedMesh draw call
// - Road Boundaries: white shoulder lines, raised block curbs, grand avenue medians & bollards,
//   outer ring-road highway crash guardrails, and riverfront parapet reflectors!
// - Radiant Sky Sun with golden corona & delicate atmospheric lens rays!

import * as THREE from 'three';
import { CITY } from '@/lib/cityLayout';
import { buildCentralPlaza, buildNorthRiverPlaza, buildParkBlock } from './buildings';
import { buildJamaMasjid, buildRamMandir } from './landmarks';
import {
  createAsphaltTexture,
  createGrassTexture,
  createSidewalkTexture,
  createSkyDome,
  createSoftShadowTexture,
  createStoneWallTexture,
  createWaterSheenTexture,
  createWaterShimmerTexture,
} from './textures';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 7);
const tireCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
const sphereSmoothGeo = new THREE.SphereGeometry(1, 10, 8);
const capTorsoGeo = new THREE.CapsuleGeometry(0.32, 0.44, 3, 6);
const shadowPlaneGeo = new THREE.PlaneGeometry(1, 1);
shadowPlaneGeo.rotateX(-Math.PI / 2);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);
const cloudPuffGeo = new THREE.SphereGeometry(1, 8, 6); // Smooth & 70% fewer tris!

function createTrafficBodyGeo() {
  const s = new THREE.Shape();
  // Side silhouette in (z, y): front nose = +2.15, rear = -2.15
  s.moveTo(-2.08, 0.38);
  s.lineTo(-2.15, 0.72);
  s.lineTo(-2.08, 1.06);
  s.lineTo(-1.75, 1.14);
  s.lineTo(1.12, 1.12);
  s.lineTo(1.98, 0.94);
  s.lineTo(2.16, 0.74);
  s.lineTo(2.12, 0.4);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.76,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.88);
  geo.rotateY(-Math.PI / 2); // Maps +X profile front to +Z world nose!
  return geo;
}

function createTrafficCabGeo() {
  const s = new THREE.Shape();
  s.moveTo(-1.32, 1.04);
  s.lineTo(-0.84, 1.62);
  s.lineTo(0.28, 1.66);
  s.lineTo(0.98, 1.04);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.5,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.05,
    bevelSegments: 1,
  });
  geo.translate(0, 0, -0.75);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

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

function makeSunGlowTexture(size = 256, withRays = false) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const mid = size / 2;
  const grad = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
  grad.addColorStop(0, 'rgba(255, 255, 240, 1.0)');
  grad.addColorStop(0.14, 'rgba(255, 240, 175, 0.92)');
  grad.addColorStop(0.34, 'rgba(255, 210, 110, 0.42)');
  grad.addColorStop(0.65, 'rgba(255, 196, 100, 0.12)');
  grad.addColorStop(1, 'rgba(255, 196, 100, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (withRays) {
    ctx.save();
    ctx.translate(mid, mid);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const rg = ctx.createLinearGradient(0, 0, mid, 0);
      rg.addColorStop(0, 'rgba(255, 252, 224, 0.28)');
      rg.addColorStop(0.45, 'rgba(255, 226, 150, 0.12)');
      rg.addColorStop(1, 'rgba(255, 226, 150, 0.0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.018);
      ctx.lineTo(mid, -size * 0.004);
      ctx.lineTo(mid, size * 0.004);
      ctx.lineTo(0, size * 0.018);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCityWorld(scene, layout, mats, quality = {}) {
  const isLowEnd = Boolean(quality.isLowEnd);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const rand = mulberry32(20261224);
  const worldColliders = [];
  const dummy = new THREE.Object3D();
  const qTemp = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const vPos = new THREE.Vector3();
  const vScale = new THREE.Vector3();
  const mTemp = new THREE.Matrix4();
  const mPart = new THREE.Matrix4();

  // Procedural cached textures (1x upload, huge leap in asphalt/grass/sidewalk/water/stone realism!)
  const asphaltTex = createAsphaltTexture();
  const sidewalkTex = createSidewalkTexture();
  const grassTex = createGrassTexture();
  const stoneWallTex = createStoneWallTexture();
  const waterTex = createWaterShimmerTexture();
  const waterSheenTex = createWaterSheenTexture();
  const softShadowTex = createSoftShadowTexture();

  // Shared materials (with polygonOffset where needed so layers are 100% Z-fight-free at any zoom!)
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    color: 0xffffff,
    roughness: 0.96,
    polygonOffset: true,
    polygonOffsetFactor: 4,
    polygonOffsetUnits: 4,
  });
  const grassEdgeMat = new THREE.MeshStandardMaterial({
    color: 0x87d15b,
    roughness: 0.96,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, color: 0xffffff, roughness: 0.9 });
  const asphaltZMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    color: 0xf4f6f8,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, color: 0xffffff, roughness: 0.86 });
  const yellowDashMat = new THREE.MeshStandardMaterial({
    color: 0xf4c430,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const whiteLineMat = new THREE.MeshStandardMaterial({
    color: 0xf5f7f8,
    roughness: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const riverMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0xffffff,
    emissive: 0x09609e,
    emissiveIntensity: 0.24,
    roughness: 0.14,
    metalness: 0.28,
    side: THREE.DoubleSide,
  });
  const riverSheenMat = new THREE.MeshBasicMaterial({
    map: waterSheenTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide,
  });
  const softShadowMat = new THREE.MeshBasicMaterial({
    map: softShadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.82,
  });
  const riverFoamMat = new THREE.MeshStandardMaterial({
    color: 0xe3f6ff,
    transparent: true,
    opacity: 0.65,
    roughness: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const shoreFoamMat = new THREE.MeshBasicMaterial({
    color: 0xeefbff,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const bankMat = new THREE.MeshStandardMaterial({
    color: 0xdfd89e,
    roughness: 0.94,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const quayMat = new THREE.MeshStandardMaterial({ color: 0xedf1f4, roughness: 0.82, flatShading: true });
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xd3d9de, roughness: 0.82, flatShading: true });
  const archMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, flatShading: true });
  const archRedMat = new THREE.MeshStandardMaterial({ color: 0xff4e3a, roughness: 0.38, flatShading: true });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.5 });
  const wallBaseMat = new THREE.MeshStandardMaterial({
    map: stoneWallTex,
    color: 0xffffff,
    roughness: 0.84,
  });
  const wallPlinthMat = new THREE.MeshStandardMaterial({ color: 0x626b75, roughness: 0.88, flatShading: true });
  const wallCapMat = new THREE.MeshStandardMaterial({ color: 0x3c4652, roughness: 0.62, metalness: 0.2 });
  const ironFenceMat = new THREE.MeshStandardMaterial({ color: 0x252c35, roughness: 0.42, metalness: 0.75 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd9d3c9, roughness: 0.78, flatShading: true });
  const globeWarmMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dd,
    emissive: 0xffcf70,
    emissiveIntensity: 0.42,
    roughness: 0.18,
  });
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
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a3139, roughness: 0.68, metalness: 0.4 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffd166,
    emissiveIntensity: 0.14,
    roughness: 0.22,
  });
  const emptyPlotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    flatShading: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // 1. Endless ground plane (18,000 x 18,000), safely dropped to y = -0.60 so zero Z-fighting!
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(CITY.WORLD_SIZE, CITY.WORLD_SIZE), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.6;
  ground.receiveShadow = true;
  ground.updateMatrix();
  ground.matrixAutoUpdate = false;
  worldGroup.add(ground);

  // 1b. Atmospheric Daylight Sky Dome + Radiant Sky Sun (visible gradient + golden solar scattering!)
  const skyDome = createSkyDome(new THREE.Vector3(390, 165, -560));
  scene.add(skyDome.mesh);

  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(85, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfffef0, fog: false, depthWrite: false })
  );
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSunGlowTexture(256, true),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      opacity: 0.92,
    })
  );
  sunHalo.scale.set(980, 980, 1);
  const sunWide = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: makeSunGlowTexture(128, false),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      opacity: 0.5,
    })
  );
  sunWide.scale.set(1850, 1850, 1);
  sunGroup.add(sunWide, sunHalo, sunCore);
  sunGroup.renderOrder = -1;
  scene.add(sunGroup);

  const sunDirScratch = new THREE.Vector3();
  function updateSunVisual(cameraPos, sunOffsetVec) {
    sunDirScratch.copy(sunOffsetVec).normalize();
    sunGroup.position.copy(cameraPos).addScaledVector(sunDirScratch, 2900);
    skyDome.mesh.position.copy(cameraPos);
    skyDome.uniforms.uSunDir.value.copy(sunDirScratch);
  }

  // 2. Elongated curvy middle river extending ±11,000 units till eternity
  // Adaptive sampling: fine velvety curves inside the city, long sweeping meanders outside!
  const rxMin = -11000;
  const rxMax = 11000;
  const riverPts = [];
  const farSteps = isLowEnd ? 40 : 56;
  const citySteps = isLowEnd ? 96 : 152;
  for (let i = 0; i < farSteps; i++) {
    const x = rxMin + (i / farSteps) * (-1200 - rxMin);
    riverPts.push(new THREE.Vector3(x, 0, layout.getRiverCenterZ(x)));
  }
  for (let i = 0; i <= citySteps; i++) {
    const x = -1200 + (i / citySteps) * 2400;
    riverPts.push(new THREE.Vector3(x, 0, layout.getRiverCenterZ(x)));
  }
  for (let i = 1; i <= farSteps; i++) {
    const x = 1200 + (i / farSteps) * (rxMax - 1200);
    riverPts.push(new THREE.Vector3(x, 0, layout.getRiverCenterZ(x)));
  }

  function makeRibbonGeo(pts, halfWidth, yLevel) {
    const positions = [];
    const uvs = [];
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
      // U runs along river length so shimmering caustic texture scrolls cleanly along S-curves!
      uvs.push(p.x * 0.032, 0, p.x * 0.032, 1);
      if (i < pts.length - 1) {
        const a = i * 2;
        // Counter-clockwise winding when viewed from +Y so river & bank normals face straight UP!
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  const bankMesh = new THREE.Mesh(makeRibbonGeo(riverPts, CITY.RIVER_HALF_W + 4.8, -0.18), bankMat);
  bankMesh.receiveShadow = true;
  bankMesh.updateMatrix();
  bankMesh.matrixAutoUpdate = false;
  worldGroup.add(bankMesh);

  const riverMesh = new THREE.Mesh(makeRibbonGeo(riverPts, CITY.RIVER_HALF_W, -0.02), riverMat);
  riverMesh.receiveShadow = true;
  riverMesh.updateMatrix();
  riverMesh.matrixAutoUpdate = false;
  worldGroup.add(riverMesh);

  // Secondary translucent counter-scrolling water specular sheen layer!
  const riverSheenMesh = new THREE.Mesh(makeRibbonGeo(riverPts, CITY.RIVER_HALF_W - 0.15, 0.028), riverSheenMat);
  riverSheenMesh.updateMatrix();
  riverSheenMesh.matrixAutoUpdate = false;
  worldGroup.add(riverSheenMesh);

  // Sunlight diamond water glints twinkling across the river bends (1 draw call!)
  const glintCount = isLowEnd ? 32 : 58;
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xfffff2,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glintInst = new THREE.InstancedMesh(boxGeo, glintMat, glintCount);
  glintInst.frustumCulled = false;
  const glints = [];
  for (let i = 0; i < glintCount; i++) {
    glints.push({
      x: -1700 + rand() * 3400,
      zOff: (rand() - 0.5) * (CITY.RIVER_HALF_W * 1.45),
      phase: rand() * Math.PI * 2,
      speed: 2.8 + rand() * 3.5,
    });
  }
  worldGroup.add(glintInst);

  // Organic river boulders & reed tufts dotting the outer curved sandy banks (outside city walls!)
  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x848b92, roughness: 0.88, flatShading: true });
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4b9442, roughness: 0.85, flatShading: true });
  const boulderMats = [];
  const reedMats = [];
  for (let i = 0; i < (isLowEnd ? 40 : 72); i++) {
    const sideX = i % 2 === 0 ? 1 : -1;
    const bx = sideX * (layout.maxX + 35 + rand() * 1450);
    const sideZ = rand() > 0.5 ? 1 : -1;
    const bz = layout.getRiverCenterZ(bx) + sideZ * (CITY.RIVER_HALF_W + 1.8 + rand() * 3.2);
    dummy.position.set(bx, 0.16, bz);
    dummy.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
    dummy.scale.set(0.9 + rand() * 1.9, 0.45 + rand() * 0.75, 0.8 + rand() * 1.6);
    dummy.updateMatrix();
    boulderMats.push(dummy.matrix.clone());

    dummy.position.set(bx + (rand() - 0.5) * 2.5, 0.75, bz + sideZ * 0.6);
    dummy.rotation.set(0, rand() * Math.PI, (rand() - 0.5) * 0.25);
    dummy.scale.set(0.28, 1.4 + rand() * 1.2, 0.28);
    dummy.updateMatrix();
    reedMats.push(dummy.matrix.clone());
  }
  const boulderInst = new THREE.InstancedMesh(icosaGeo, boulderMat, boulderMats.length);
  boulderMats.forEach((m, i) => boulderInst.setMatrixAt(i, m));
  boulderInst.frustumCulled = false;
  boulderInst.updateMatrix();
  boulderInst.matrixAutoUpdate = false;
  const reedInst = new THREE.InstancedMesh(cylGeo, reedMat, reedMats.length);
  reedMats.forEach((m, i) => reedInst.setMatrixAt(i, m));
  reedInst.frustumCulled = false;
  reedInst.updateMatrix();
  reedInst.matrixAutoUpdate = false;
  worldGroup.add(boulderInst, reedInst);

  // Instanced curved embankment quay walls following S-curves smoothly!
  const quayMats = [];
  const quaySegLen = isLowEnd ? 18 : 13;
  for (let x = layout.minX; x < layout.maxX; x += quaySegLen) {
    const x2 = Math.min(layout.maxX, x + quaySegLen);
    const xm = (x + x2) / 2;
    const z1 = layout.getRiverCenterZ(x);
    const z2 = layout.getRiverCenterZ(x2);
    const zm = (z1 + z2) / 2;
    const dx = x2 - x;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) + 0.9;
    const angle = -Math.atan2(dz, dx);
    for (const side of [-1, 1]) {
      const nx = -dz / Math.hypot(dx, dz);
      const nz = dx / Math.hypot(dx, dz);
      dummy.position.set(xm + nx * side * (CITY.RIVER_HALF_W + 1.0), 0.29, zm + nz * side * (CITY.RIVER_HALF_W + 1.0));
      dummy.rotation.set(0, angle, 0);
      dummy.scale.set(len, 0.58, 1.55);
      dummy.updateMatrix();
      quayMats.push(dummy.matrix.clone());
    }
  }
  const quayInst = new THREE.InstancedMesh(boxGeo, quayMat, quayMats.length);
  quayMats.forEach((m, i) => quayInst.setMatrixAt(i, m));
  quayInst.receiveShadow = true;
  quayInst.frustumCulled = false;
  quayInst.instanceMatrix.needsUpdate = true;
  quayInst.updateMatrix();
  quayInst.matrixAutoUpdate = false;
  worldGroup.add(quayInst);

  // Instanced animated river ripples (1 draw call!)
  const rippleCount = isLowEnd ? 36 : 64;
  const ripples = [];
  const rippleInst = new THREE.InstancedMesh(boxGeo, riverFoamMat, rippleCount);
  rippleInst.frustumCulled = false;
  for (let i = 0; i < rippleCount; i++) {
    ripples.push({
      x: -3600 + rand() * 7200,
      zOff: (rand() - 0.5) * (CITY.RIVER_HALF_W * 1.44),
      speed: 7 + rand() * 6,
      sx: 9 + rand() * 11,
      sz: 0.78 + rand() * 0.55,
    });
  }
  worldGroup.add(rippleInst);

  // Landmark superblock bounds helper (keeps asphalt/lamps/traffic OUT of sacred campuses!)
  const landmarkBlocks = [layout.landmarks.ramMandir, layout.landmarks.jamaMasjid];
  const insideLandmark = (x, z, pad = 1.0) =>
    landmarkBlocks.some(
      (lm) => x > lm.xMin - pad && x < lm.xMax + pad && z > lm.zMin - pad && z < lm.zMax + pad
    );

  // Build both grand walkable landmarks right on their reserved 2x2 superblocks!
  const ramMandir = buildRamMandir(layout.landmarks.ramMandir);
  const jamaMasjid = buildJamaMasjid(layout.landmarks.jamaMasjid);
  const landmarks = [ramMandir, jamaMasjid];
  worldGroup.add(ramMandir.group, jamaMasjid.group);
  worldColliders.push(...ramMandir.colliders, ...jamaMasjid.colliders);

  // 3. Instanced Asphalt Roads (separated vertically X vs Z + thick slabs above y=-0.60 ground!)
  const roadMatsX = [];
  const roadMatsZ = [];
  function pushRoadSegmentX(cx, cz, w, len) {
    if (len < 2) return;
    dummy.position.set(cx, -0.21, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(w, 0.6, len); // top = +0.09 (0.69 above ground!)
    dummy.updateMatrix();
    roadMatsX.push(dummy.matrix.clone());
  }
  function pushRoadSegmentZ(cx, cz, len, w) {
    if (len < 2) return;
    dummy.position.set(cx, -0.19, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(len, 0.6, w); // top = +0.11 (cleanly above roadsX!)
    dummy.updateMatrix();
    roadMatsZ.push(dummy.matrix.clone());
  }
  for (const r of layout.roadsX) {
    const blocked = landmarkBlocks.find((lm) => r.center > lm.xMin && r.center < lm.xMax);
    if (!blocked) {
      pushRoadSegmentX(r.center, 0, r.width, layout.cityDepth);
    } else {
      const topLen = blocked.zMin - layout.minZ;
      const botLen = layout.maxZ - blocked.zMax;
      pushRoadSegmentX(r.center, layout.minZ + topLen / 2, r.width, topLen);
      pushRoadSegmentX(r.center, blocked.zMax + botLen / 2, r.width, botLen);
    }
  }
  for (const r of layout.roadsZ) {
    const blocked = landmarkBlocks.filter((lm) => r.center > lm.zMin && r.center < lm.zMax);
    if (!blocked.length) {
      pushRoadSegmentZ(0, r.center, layout.cityWidth, r.width);
    } else {
      blocked.sort((a, b) => a.xMin - b.xMin);
      let cursor = layout.minX;
      for (const lm of blocked) {
        const seg = lm.xMin - cursor;
        pushRoadSegmentZ(cursor + seg / 2, r.center, seg, r.width);
        cursor = lm.xMax;
      }
      const tail = layout.maxX - cursor;
      pushRoadSegmentZ(cursor + tail / 2, r.center, tail, r.width);
    }
  }
  const roadsInstX = new THREE.InstancedMesh(boxGeo, asphaltMat, roadMatsX.length);
  roadMatsX.forEach((m, i) => roadsInstX.setMatrixAt(i, m));
  roadsInstX.receiveShadow = true;
  roadsInstX.frustumCulled = false;
  roadsInstX.instanceMatrix.needsUpdate = true;
  roadsInstX.updateMatrix();
  roadsInstX.matrixAutoUpdate = false;
  worldGroup.add(roadsInstX);

  const roadsInstZ = new THREE.InstancedMesh(boxGeo, asphaltZMat, roadMatsZ.length);
  roadMatsZ.forEach((m, i) => roadsInstZ.setMatrixAt(i, m));
  roadsInstZ.receiveShadow = true;
  roadsInstZ.frustumCulled = false;
  roadsInstZ.instanceMatrix.needsUpdate = true;
  roadsInstZ.updateMatrix();
  roadsInstZ.matrixAutoUpdate = false;
  worldGroup.add(roadsInstZ);

  // 4. Bridges batched via InstancedMesh (decks, rails, posts, cables, arches!)
  const archR = CITY.RIVER_HALF_W + 2.8;
  const archGeo = new THREE.TorusGeometry(archR, 0.78, isLowEnd ? 5 : 6, isLowEnd ? 16 : 22, Math.PI);
  const deckMats = [];
  const railMats = [];
  const postMats = [];
  const cableMats = [];
  const archWhiteMats = [];
  const archRedMats = [];

  for (const b of layout.bridges) {
    dummy.position.set(b.x, 0.18, b.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.width, 0.24, b.length);
    dummy.updateMatrix();
    deckMats.push(dummy.matrix.clone());

    for (const side of [-1, 1]) {
      const rx = b.x + side * (b.width / 2 + 0.55);
      dummy.position.set(rx, 0.85, b.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1.25, 1.5, b.length + 0.8);
      dummy.updateMatrix();
      railMats.push(dummy.matrix.clone());

      for (const end of [-1, 1]) {
        dummy.position.set(rx, 1.18, b.z + end * (b.length / 2));
        dummy.scale.set(1.65, 2.2, 1.65);
        dummy.updateMatrix();
        postMats.push(dummy.matrix.clone());
      }

      if (b.isAvenue) {
        const isCenterBridge = b.index === 9 || b.index === 12;
        const yScale = isCenterBridge ? 0.74 : 0.54;
        dummy.position.set(rx, 0.95, b.z);
        dummy.rotation.set(0, Math.PI / 2, 0);
        dummy.scale.set(1, yScale, 1);
        dummy.updateMatrix();
        (isCenterBridge ? archRedMats : archWhiteMats).push(dummy.matrix.clone());

        const cables = isLowEnd ? 5 : 7;
        for (let ci = 1; ci <= cables; ci++) {
          const theta = (ci / (cables + 1)) * Math.PI;
          const cz = b.z + Math.cos(theta) * archR;
          const h = Math.sin(theta) * archR * yScale;
          if (h < 1.2) continue;
          dummy.position.set(rx, 0.95 + h / 2, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(0.16, h, 0.16);
          dummy.updateMatrix();
          cableMats.push(dummy.matrix.clone());
        }
      }
    }
  }

  function addInst(geo, mat, matsArr, cast = false, recv = false) {
    if (!matsArr.length) return null;
    const inst = new THREE.InstancedMesh(geo, mat, matsArr.length);
    matsArr.forEach((m, i) => inst.setMatrixAt(i, m));
    inst.castShadow = cast && !isLowEnd;
    inst.receiveShadow = recv;
    inst.frustumCulled = false;
    inst.instanceMatrix.needsUpdate = true;
    inst.updateMatrix();
    inst.matrixAutoUpdate = false;
    worldGroup.add(inst);
    return inst;
  }

  addInst(boxGeo, asphaltMat, deckMats, false, true);
  addInst(boxGeo, bridgeMat, railMats, true, true);
  addInst(boxGeo, mats.trimWhite, postMats, true, false);
  addInst(boxGeo, cableMat, cableMats, false, false);
  addInst(archGeo, archMat, archWhiteMats, true, false);
  addInst(archGeo, archRedMat, archRedMats, true, false);

  // 5. Realistic Architectural Perimeter Boundary Wall:
  // Concrete plinth course + ashlar stone wall panels + wrought-iron upper security fence +
  // slate coping cap + fluted pillars topped with warm lantern globes + 4 grand entry gate portals!
  const boundaryPad = 5.5;
  const bxMin = layout.minX - boundaryPad;
  const bxMax = layout.maxX + boundaryPad;
  const bzMin = layout.minZ - boundaryPad;
  const bzMax = layout.maxZ + boundaryPad;

  const plinthMats = [];
  const wallMats = [];
  const capMats = [];
  const fenceRailMats = [];
  const fencePicketMats = [];
  const pillarMats = [];
  const pillarCapMats = [];
  const globeMats = [];
  const gateBeamMats = [];
  const gateAccentMats = [];

  function addWallSegment(cx, cz, lenX, lenZ) {
    const isX = lenX >= lenZ;
    const len = isX ? lenX : lenZ;
    const wallT = 1.2;

    // Darker stone plinth base course
    dummy.position.set(cx, 0.35, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(isX ? len : wallT + 0.35, 0.72, isX ? wallT + 0.35 : len);
    dummy.updateMatrix();
    plinthMats.push(dummy.matrix.clone());

    // Ashlar stone main wall course
    dummy.position.set(cx, 1.48, cz);
    dummy.scale.set(isX ? len : wallT, 1.65, isX ? wallT : len);
    dummy.updateMatrix();
    wallMats.push(dummy.matrix.clone());

    // Crisp dark slate coping ledge
    dummy.position.set(cx, 2.42, cz);
    dummy.scale.set(isX ? len : wallT + 0.42, 0.28, isX ? wallT + 0.42 : len);
    dummy.updateMatrix();
    capMats.push(dummy.matrix.clone());

    // Upper wrought-iron horizontal rails
    for (const fy of [3.42, 4.08]) {
      dummy.position.set(cx, fy, cz);
      dummy.scale.set(isX ? len : 0.14, 0.14, isX ? 0.14 : len);
      dummy.updateMatrix();
      fenceRailMats.push(dummy.matrix.clone());
    }

    // Fluted/stepped concrete pillars + slate cap + glowing warm lantern globe
    const steps = Math.max(1, Math.round(len / 36));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps - 0.5;
      const px = isX ? cx + t * len : cx;
      const pz = isX ? cz : cz + t * len;
      dummy.position.set(px, 2.15, pz);
      dummy.scale.set(2.25, 4.35, 2.25);
      dummy.updateMatrix();
      pillarMats.push(dummy.matrix.clone());

      dummy.position.set(px, 4.46, pz);
      dummy.scale.set(2.65, 0.3, 2.65);
      dummy.updateMatrix();
      pillarCapMats.push(dummy.matrix.clone());

      dummy.position.set(px, 4.92, pz);
      dummy.scale.setScalar(0.42);
      dummy.updateMatrix();
      globeMats.push(dummy.matrix.clone());
    }

    // Vertical wrought-iron fence pickets (spaced cleanly for ultra-low draw count)
    const picketStep = isLowEnd ? 5.5 : 3.4;
    const pCount = Math.floor(len / picketStep);
    for (let i = 1; i < pCount; i++) {
      const t = i / pCount - 0.5;
      dummy.position.set(isX ? cx + t * len : cx, 3.3, isX ? cz : cz + t * len);
      dummy.scale.set(0.14, 1.55, 0.14);
      dummy.updateMatrix();
      fencePicketMats.push(dummy.matrix.clone());
    }
  }

  function addBoundaryGate(cx, cz, spanX) {
    // Tall stone twin pylons + grand steel/crimson overhead portal lintel!
    for (const s of [-1, 1]) {
      const px = spanX ? cx + s * 22 : cx;
      const pz = spanX ? cz : cz + s * 22;
      dummy.position.set(px, 5.2, pz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(4.4, 10.4, 4.4);
      dummy.updateMatrix();
      pillarMats.push(dummy.matrix.clone());
      dummy.position.set(px, 10.7, pz);
      dummy.scale.set(5.2, 0.7, 5.2);
      dummy.updateMatrix();
      pillarCapMats.push(dummy.matrix.clone());
      dummy.position.set(px, 11.45, pz);
      dummy.scale.setScalar(0.75);
      dummy.updateMatrix();
      globeMats.push(dummy.matrix.clone());
    }
    dummy.position.set(cx, 9.2, cz);
    dummy.scale.set(spanX ? 46 : 3.2, 1.4, spanX ? 3.2 : 46);
    dummy.updateMatrix();
    gateBeamMats.push(dummy.matrix.clone());
    dummy.position.set(cx, 9.95, cz);
    dummy.scale.set(spanX ? 46.8 : 3.6, 0.45, spanX ? 3.6 : 46.8);
    dummy.updateMatrix();
    gateAccentMats.push(dummy.matrix.clone());
  }

  addWallSegment(0, bzMin, bxMax - bxMin, 1.25);
  addWallSegment(0, bzMax, bxMax - bxMin, 1.25);
  const riverGapHalf = CITY.RIVER_HALF_W + 10.5;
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

  // Grand gateway portals at North & South center boundary axes!
  addBoundaryGate(0, bzMin, true);
  addBoundaryGate(0, bzMax, true);

  addInst(boxGeo, wallPlinthMat, plinthMats, false, true);
  addInst(boxGeo, wallBaseMat, wallMats, true, true);
  addInst(boxGeo, wallCapMat, capMats, false, true);
  addInst(boxGeo, ironFenceMat, fenceRailMats, false, false);
  addInst(boxGeo, ironFenceMat, fencePicketMats, false, false);
  addInst(boxGeo, pillarMat, pillarMats, true, true);
  addInst(boxGeo, wallCapMat, pillarCapMats, false, false);
  addInst(sphereSmoothGeo, globeWarmMat, globeMats, false, false);
  addInst(boxGeo, wallCapMat, gateBeamMats, true, true);
  addInst(boxGeo, mats.ytRed, gateAccentMats, false, false);

  // 6. Instanced yellow lane dashes & white crosswalks
  const dashMatrices = [];
  const stripeMatrices = [];
  for (const rz of layout.roadsZ) {
    for (const br of layout.xAxis.blockRanges) {
      for (let x = br.min + 4; x < br.max - 2.5; x += 8.5) {
        if (insideLandmark(x, rz.center, 0.5)) continue;
        dummy.position.set(x, 0.15, rz.center);
        dummy.rotation.set(0, 0, 0);
        if (rz.isAvenue) {
          dummy.scale.set(4.0, 0.03, 0.38);
          dummy.position.z = rz.center - 0.45;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
          dummy.position.z = rz.center + 0.45;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        } else {
          dummy.scale.set(3.6, 0.03, 0.34);
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  for (const rx of layout.roadsX) {
    for (const br of layout.zAxis.blockRanges) {
      for (let z = br.min + 4; z < br.max - 2.5; z += 8.5) {
        if (insideLandmark(rx.center, z, 0.5)) continue;
        const overRiver = Math.abs(z - layout.getRiverCenterZ(rx.center)) < CITY.RIVER_HALF_W + 7;
        dummy.position.set(rx.center, overRiver ? 0.34 : 0.15, z);
        dummy.rotation.set(0, 0, 0);
        if (rx.isAvenue) {
          dummy.scale.set(0.38, 0.03, 4.0);
          dummy.position.x = rx.center - 0.45;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
          dummy.position.x = rx.center + 0.45;
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        } else {
          dummy.scale.set(0.34, 0.03, 3.6);
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  for (const rx of layout.roadsX) {
    for (const rz of layout.roadsZ) {
      if (insideLandmark(rx.center, rz.center, 14)) continue;
      const cwX = rx.isAvenue ? 6 : 4;
      for (const sz of [-1, 1]) {
        const cz = rz.center + sz * (rz.width / 2 + 1.9);
        if (cz < layout.minZ + 1 || cz > layout.maxZ - 1) continue;
        for (let i = 0; i < cwX; i++) {
          const t = (i + 0.5) / cwX - 0.5;
          dummy.position.set(rx.center + t * (rx.width - 2.4), 0.155, cz);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1.15, 0.03, 2.75);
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
          dummy.position.set(cx, 0.155, rz.center + t * (rz.width - 2.4));
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(2.75, 0.03, 1.15);
          dummy.updateMatrix();
          stripeMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  addInst(boxGeo, yellowDashMat, dashMatrices, false, false);
  addInst(boxGeo, whiteLineMat, stripeMatrices, false, false);

  // 6b. ROAD BOUNDARIES: crisp white shoulder edge lines, raised concrete curbs, red/white
  // avenue corner safety curbs, central avenue concrete medians + delineator bollards,
  // and outer ring-road steel W-beam highway guardrails (all InstancedMesh = ~5 draw calls!)
  const shoulderMat = new THREE.MeshStandardMaterial({
    color: 0xf4f7fa,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xe2e7ec, roughness: 0.88, flatShading: true });
  const curbRedMat = new THREE.MeshStandardMaterial({ color: 0xd94336, roughness: 0.76, flatShading: true });
  const medianMat = new THREE.MeshStandardMaterial({ color: 0xadb7c2, roughness: 0.85, flatShading: true });
  const guardrailMat = new THREE.MeshStandardMaterial({ color: 0xcad3dc, roughness: 0.44, metalness: 0.62 });
  const postSteelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.56, metalness: 0.5 });

  const shoulderMats = [];
  const curbMats = [];
  const curbRedMats = [];
  const medianMats = [];
  const bollardMats = [];
  const guardRailMats = [];
  const guardPostMats = [];

  // White shoulder edge lines + raised medians on grand avenues
  for (const rz of layout.roadsZ) {
    const edgeOff = rz.width / 2 - 0.6;
    for (const br of layout.xAxis.blockRanges) {
      if (insideLandmark((br.min + br.max) / 2, rz.center, 0.5)) continue;
      for (const side of [-1, 1]) {
        dummy.position.set(br.center, 0.155, rz.center + side * edgeOff);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(br.size - 0.8, 0.03, 0.44);
        dummy.updateMatrix();
        shoulderMats.push(dummy.matrix.clone());
      }
      if (rz.isAvenue) {
        const medLen = Math.max(4, br.size - 12);
        dummy.position.set(br.center, 0.3, rz.center);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(medLen, 0.38, 1.0);
        dummy.updateMatrix();
        medianMats.push(dummy.matrix.clone());

        for (const end of [-1, 1]) {
          dummy.position.set(br.center + end * (medLen / 2 - 0.45), 0.72, rz.center);
          dummy.scale.set(0.28, 0.62, 0.28);
          dummy.updateMatrix();
          bollardMats.push(dummy.matrix.clone());
        }
        dummy.position.set(br.center, 0.72, rz.center);
        dummy.scale.set(0.24, 0.55, 0.24);
        dummy.updateMatrix();
        bollardMats.push(dummy.matrix.clone());
      }
    }
  }
  for (const rx of layout.roadsX) {
    const edgeOff = rx.width / 2 - 0.6;
    for (const br of layout.zAxis.blockRanges) {
      if (insideLandmark(rx.center, (br.min + br.max) / 2, 0.5)) continue;
      const isRiverSpan = Math.abs(br.center - layout.getRiverCenterZ(rx.center)) < CITY.RIVER_HALF_W + 8;
      if (isRiverSpan) continue;
      for (const side of [-1, 1]) {
        dummy.position.set(rx.center + side * edgeOff, 0.155, br.center);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.44, 0.03, br.size - 0.8);
        dummy.updateMatrix();
        shoulderMats.push(dummy.matrix.clone());
      }
      if (rx.isAvenue) {
        const medLen = Math.max(4, br.size - 12);
        dummy.position.set(rx.center, 0.3, br.center);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1.0, 0.38, medLen);
        dummy.updateMatrix();
        medianMats.push(dummy.matrix.clone());

        for (const end of [-1, 1]) {
          dummy.position.set(rx.center, 0.72, br.center + end * (medLen / 2 - 0.45));
          dummy.scale.set(0.28, 0.62, 0.28);
          dummy.updateMatrix();
          bollardMats.push(dummy.matrix.clone());
        }
      }
    }
  }

  // Raised concrete curbs wrapping every block perimeter facing the road (clean zero-overlap red caps!)
  for (const b of layout.blocks) {
    if (b.type === 'river' || b.type === 'landmark_ram' || b.type === 'landmark_jama') continue;
    const ch = 0.22;
    const cw = 0.72;
    const cy = 0.25;
    for (const [cz, isNorth] of [[b.zMin + cw / 2, true], [b.zMax - cw / 2, false]]) {
      const roadIdx = isNorth ? b.row : b.row + 1;
      const isAve = CITY.AVENUE_INDICES.has(roadIdx);
      dummy.position.set(b.cx, cy, cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(b.w, ch, cw);
      dummy.updateMatrix();
      curbMats.push(dummy.matrix.clone());
      if (isAve) {
        for (const end of [-1, 1]) {
          dummy.position.set(b.cx + end * (b.w / 2 - 3.6), cy + 0.14, cz);
          dummy.scale.set(6.2, 0.08, cw + 0.06);
          dummy.updateMatrix();
          curbRedMats.push(dummy.matrix.clone());
        }
      }
    }
    for (const [cx, isWest] of [[b.xMin + cw / 2, true], [b.xMax - cw / 2, false]]) {
      const roadIdx = isWest ? b.col : b.col + 1;
      const isAve = CITY.AVENUE_INDICES.has(roadIdx);
      dummy.position.set(cx, cy, b.cz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(cw, ch, b.d);
      dummy.updateMatrix();
      curbMats.push(dummy.matrix.clone());
      if (isAve) {
        for (const end of [-1, 1]) {
          dummy.position.set(cx, cy + 0.14, b.cz + end * (b.d / 2 - 3.6));
          dummy.scale.set(cw + 0.06, 0.08, 6.2);
          dummy.updateMatrix();
          curbRedMats.push(dummy.matrix.clone());
        }
      }
    }
  }

  // Outer ring-road highway crash guardrails framing outer city avenues
  function addGuardrailRun(x1, z1, x2, z2) {
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const dx = Math.abs(x2 - x1);
    const dz = Math.abs(z2 - z1);
    const isX = dx >= dz;
    const len = Math.max(dx, dz);
    if (len < 6) return;
    dummy.position.set(cx, 0.88, cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(isX ? len : 0.24, 0.34, isX ? 0.24 : len);
    dummy.updateMatrix();
    guardRailMats.push(dummy.matrix.clone());
    const posts = Math.max(2, Math.floor(len / 14));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts - 0.5;
      dummy.position.set(isX ? cx + t * len : cx, 0.52, isX ? cz : cz + t * len);
      dummy.scale.set(0.2, 0.92, 0.2);
      dummy.updateMatrix();
      guardPostMats.push(dummy.matrix.clone());
    }
  }
  const grOff = 1.65;
  addGuardrailRun(layout.minX - grOff, layout.minZ - grOff, layout.maxX + grOff, layout.minZ - grOff);
  addGuardrailRun(layout.minX - grOff, layout.maxZ + grOff, layout.maxX + grOff, layout.maxZ + grOff);
  const grRiverGap = CITY.RIVER_HALF_W + 10.5;
  addGuardrailRun(layout.minX - grOff, layout.minZ - grOff, layout.minX - grOff, -grRiverGap);
  addGuardrailRun(layout.minX - grOff, grRiverGap, layout.minX - grOff, layout.maxZ + grOff);
  addGuardrailRun(layout.maxX + grOff, layout.minZ - grOff, layout.maxX + grOff, -grRiverGap);
  addGuardrailRun(layout.maxX + grOff, grRiverGap, layout.maxX + grOff, layout.maxZ + grOff);

  // Riverfront bank reflectors curving gracefully along both quay embankments!
  for (let x = layout.minX + 8; x <= layout.maxX - 8; x += 22) {
    const z1 = layout.getRiverCenterZ(x - 2);
    const z2 = layout.getRiverCenterZ(x + 2);
    const zm = layout.getRiverCenterZ(x);
    const len = Math.hypot(4, z2 - z1) || 1;
    const nx = -(z2 - z1) / len;
    const nz = 4 / len;
    for (const side of [-1, 1]) {
      dummy.position.set(x + nx * side * (CITY.RIVER_HALF_W + 1.0), 0.85, zm + nz * side * (CITY.RIVER_HALF_W + 1.0));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.22, 0.62, 0.22);
      dummy.updateMatrix();
      bollardMats.push(dummy.matrix.clone());
    }
  }

  addInst(boxGeo, shoulderMat, shoulderMats, false, false);
  addInst(boxGeo, curbMat, curbMats, false, true);
  addInst(boxGeo, curbRedMat, curbRedMats, false, false);
  addInst(boxGeo, medianMat, medianMats, false, true);
  addInst(boxGeo, yellowDashMat, bollardMats, false, false);
  addInst(boxGeo, guardrailMat, guardRailMats, false, true);
  addInst(boxGeo, postSteelMat, guardPostMats, false, false);

  // 7. Sidewalks, Plazas, Parks, Lamps & Perimeter Trees
  const sidewalkMats = [];
  const resPadMats = [];
  const lampPoleMats = [];
  const lampArmMats = [];
  const lampBulbMats = [];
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
    if (b.type === 'river' || b.type === 'landmark_ram' || b.type === 'landmark_jama') continue;
    dummy.position.set(b.cx, -0.09, b.cz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(b.w, 0.62, b.d); // solid slab from -0.40 up to +0.22 (exact sidewalk top!)
    dummy.updateMatrix();
    sidewalkMats.push(dummy.matrix.clone());

    if (b.type === 'plaza') {
      const built = buildCentralPlaza(b, mats);
      worldGroup.add(built.group);
      plazaMonument = built.monument;
      worldColliders.push(...built.colliders);
    } else if (b.type === 'north_plaza') {
      const built = buildNorthRiverPlaza(b, mats);
      worldGroup.add(built.group);
      worldColliders.push(...built.colliders);
    } else if (b.type === 'park') {
      const built = buildParkBlock(b, mats, parkIdx++);
      worldGroup.add(built.group);
      worldColliders.push(...built.colliders);
    } else {
      dummy.position.set(b.cx, 0.24, b.cz);
      dummy.scale.set(b.w - CITY.SIDEWALK_W * 2, 0.04, b.d - CITY.SIDEWALK_W * 2); // top = +0.26 (0.04 above sidewalk!)
      dummy.updateMatrix();
      resPadMats.push(dummy.matrix.clone());
    }

    for (const [lx, lz, armZ] of [[b.xMin + 1.3, b.zMin + 1.3, -1], [b.xMax - 1.3, b.zMax - 1.3, 1]]) {
      dummy.position.set(lx, 2.85, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.2, 5.4, 0.2);
      dummy.updateMatrix();
      lampPoleMats.push(dummy.matrix.clone());
      dummy.position.set(lx, 5.48, lz + armZ * 0.85);
      dummy.scale.set(0.18, 0.16, 1.85);
      dummy.updateMatrix();
      lampArmMats.push(dummy.matrix.clone());
      dummy.position.set(lx, 5.26, lz + armZ * 1.55);
      dummy.scale.set(0.36, 0.26, 0.36);
      dummy.updateMatrix();
      lampBulbMats.push(dummy.matrix.clone());
      worldColliders.push({ x: lx, z: lz, r: 0.45, isCircle: true });
    }
  }

  for (let x = bxMin - 18; x <= bxMax + 18; x += 52) {
    pushTree(x + (rand() - 0.5) * 10, 0, bzMin - 16 - rand() * 8, 1.1 + rand() * 0.55);
    pushTree(x + (rand() - 0.5) * 10, 0, bzMax + 16 + rand() * 8, 1.1 + rand() * 0.55);
  }
  for (let z = bzMin - 18; z <= bzMax + 18; z += 52) {
    if (Math.abs(z) < CITY.RIVER_HALF_W + 14) continue;
    pushTree(bxMin - 16 - rand() * 8, 0, z + (rand() - 0.5) * 10, 1.1 + rand() * 0.55);
    pushTree(bxMax + 16 + rand() * 8, 0, z + (rand() - 0.5) * 10, 1.1 + rand() * 0.55);
  }

  addInst(boxGeo, sidewalkMat, sidewalkMats, false, true);
  addInst(boxGeo, grassEdgeMat, resPadMats, false, true);
  addInst(boxGeo, lampPoleMat, lampPoleMats, false, false);
  addInst(boxGeo, lampPoleMat, lampArmMats, false, false);
  addInst(icosaGeo, lampBulbMat, lampBulbMats, false, false);

  // 8. Instanced Clickable Empty Plots
  const plotGeo = new THREE.BoxGeometry(CITY.PLOT_W - 1.2, 0.05, CITY.PLOT_D - 1.2);
  const emptyPlotsInst = new THREE.InstancedMesh(plotGeo, emptyPlotMat, layout.plots.length);
  emptyPlotsInst.receiveShadow = true;
  emptyPlotsInst.frustumCulled = false;
  emptyPlotsInst.updateMatrix();
  emptyPlotsInst.matrixAutoUpdate = false;
  const plotIndexToId = [];
  const basePlotMatrices = [];
  const cOdd = new THREE.Color(0x90db65);
  const cEven = new THREE.Color(0x84d159);
  const cRiver = new THREE.Color(0x94e37c);

  layout.plots.forEach((plot, i) => {
    dummy.position.set(plot.x, 0.285, plot.z); // top = +0.31 (0.05 above resPad!)
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    const mat = dummy.matrix.clone();
    emptyPlotsInst.setMatrixAt(i, mat);
    basePlotMatrices.push(mat);
    plotIndexToId.push(plot.id);
    emptyPlotsInst.setColorAt(i, plot.isRiverfront ? cRiver : (plot.px + plot.pz) % 2 === 0 ? cOdd : cEven);
  });
  emptyPlotsInst.instanceMatrix.needsUpdate = true;
  if (emptyPlotsInst.instanceColor) emptyPlotsInst.instanceColor.needsUpdate = true;
  worldGroup.add(emptyPlotsInst);

  // 9. Distant meadow trees & rolling hills (zero shadow casting on far background!)
  const farTrees = isLowEnd ? 180 : 300;
  for (let i = 0; i < farTrees; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 1040 + rand() * 1950;
    const tx = Math.cos(angle) * dist * 1.18;
    const tz = Math.sin(angle) * dist * 0.92;
    if (Math.abs(tz - layout.getRiverCenterZ(tx)) < CITY.RIVER_HALF_W + 24) continue;
    pushTree(tx, 0, tz, 1.35 + rand() * 1.45);
  }
  addInst(cylGeo, mats.trunk, trunkMatrices, false, false);
  addInst(icosaGeo, mats.foliage1, treeMatrices, false, false);

  const hillMats1 = [];
  const hillMats2 = [];
  const hillCount = isLowEnd ? 26 : 42;
  for (let i = 0; i < hillCount; i++) {
    const a = (i / hillCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const dist = 2250 + rand() * 1250;
    const sx = 140 + rand() * 185;
    const sy = 30 + rand() * 64;
    const sz = 125 + rand() * 165;
    dummy.position.set(Math.cos(a) * dist * 1.25, -sy * 0.36, Math.sin(a) * dist * 0.94);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    (i % 2 === 0 ? hillMats1 : hillMats2).push(dummy.matrix.clone());
  }
  addInst(icosaGeo, hillMat1, hillMats1, false, false);
  addInst(icosaGeo, hillMat2, hillMats2, false, false);

  // 10. INSTANCED Fluffy Cumulus Clouds (2 draw calls total instead of 684!)
  const cloudCount = isLowEnd ? 24 : 38;
  const clouds = [];
  const cloudTopOffsets = [];
  const cloudUnderOffsets = [];

  for (let i = 0; i < cloudCount; i++) {
    const cx = (rand() - 0.5) * 4200;
    const cy = 145 + rand() * 105;
    const cz = (rand() - 0.5) * 3200;
    const cScale = 0.9 + rand() * 1.4;
    const cRot = rand() * Math.PI * 2;
    const speed = 2.8 + rand() * 4.2;
    const phase = rand() * Math.PI * 2;
    const baseCount = isLowEnd ? 4 : 6;
    const topCount = isLowEnd ? 5 : 8;
    const spreadX = 24 + rand() * 20;
    const spreadZ = 14 + rand() * 10;

    const cIdx = clouds.length;
    clouds.push({ x: cx, baseY: cy, z: cz, rot: cRot, scale: cScale, speed, phase });

    for (let j = 0; j < baseCount; j++) {
      const t = j / Math.max(1, baseCount - 1) - 0.5;
      dummy.position.set(t * spreadX + (rand() - 0.5) * 8, -1.2 + (rand() - 0.5) * 1.0, (rand() - 0.5) * spreadZ);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(10 + rand() * 8, 3.2 + rand() * 2.0, 9 + rand() * 7);
      dummy.updateMatrix();
      cloudUnderOffsets.push({ cIdx, local: dummy.matrix.clone() });
    }
    for (let j = 0; j < topCount; j++) {
      const distNorm = Math.abs(j / Math.max(1, topCount - 1) - 0.5) * 2;
      const mound = 1 - distNorm * 0.56;
      dummy.position.set(
        (j / Math.max(1, topCount - 1) - 0.5) * spreadX * 0.92 + (rand() - 0.5) * 7,
        1.8 + mound * 4.5 + (rand() - 0.5) * 2.0,
        (rand() - 0.5) * spreadZ * 0.72
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(
        (8 + rand() * 8) * (0.72 + mound * 0.45),
        (5.5 + rand() * 6.0) * (0.55 + mound * 0.65),
        (7.5 + rand() * 7.0) * (0.72 + mound * 0.42)
      );
      dummy.updateMatrix();
      cloudTopOffsets.push({ cIdx, local: dummy.matrix.clone() });
    }
  }

  const cloudTopInst = new THREE.InstancedMesh(cloudPuffGeo, cloudTopMat, cloudTopOffsets.length);
  const cloudUnderInst = new THREE.InstancedMesh(cloudPuffGeo, cloudUnderMat, cloudUnderOffsets.length);
  worldGroup.add(cloudTopInst, cloudUnderInst);

  // 11. REALISTIC INSTANCED Traffic Vehicles (beveled sedan body, tinted greenhouse, alloy rims,
  // glowing headlights + RED taillight bars, contact ground shadows — still just ~8 draw calls!)
  const carCount = isLowEnd ? 40 : 72;
  const traffic = [];
  const trafficColors = [
    0xd92638, 0xe89d0c, 0x1d6fe0, 0x149d68, 0xe05d16, 0x6f42c1, 0xedf2f7, 0x2a313c, 0x0f8a9c, 0xba275c,
  ];
  const carBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.42,
  });
  const carGlassMat = new THREE.MeshStandardMaterial({
    color: 0x1c2e3f,
    roughness: 0.08,
    metalness: 0.78,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181b20, roughness: 0.92 });
  const rimSilverMat = new THREE.MeshStandardMaterial({ color: 0xe6ecf2, roughness: 0.2, metalness: 0.88 });
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff2828 });

  const carBodyGeo = createTrafficBodyGeo();
  const carCabGeo = createTrafficCabGeo();
  const carBodyInst = new THREE.InstancedMesh(carBodyGeo, carBodyMat, carCount);
  carBodyInst.castShadow = !isLowEnd;
  carBodyInst.frustumCulled = false;
  const carCabInst = new THREE.InstancedMesh(carCabGeo, carGlassMat, carCount);
  carCabInst.frustumCulled = false;
  const carBumperInst = new THREE.InstancedMesh(boxGeo, ironFenceMat, carCount);
  carBumperInst.frustumCulled = false;
  const carWheelInst = new THREE.InstancedMesh(tireCylGeo, tireMat, carCount * 4);
  carWheelInst.frustumCulled = false;
  const carRimInst = new THREE.InstancedMesh(tireCylGeo, rimSilverMat, carCount * 4);
  carRimInst.frustumCulled = false;
  const carLightInst = new THREE.InstancedMesh(boxGeo, headLightMat, carCount * 2);
  carLightInst.frustumCulled = false;
  const carTailInst = new THREE.InstancedMesh(boxGeo, tailLightMat, carCount);
  carTailInst.frustumCulled = false;
  const carShadowInst = new THREE.InstancedMesh(shadowPlaneGeo, softShadowMat, carCount);
  carShadowInst.frustumCulled = false;

  // Traffic strictly uses Grand Avenues & non-landmark roads so zero cars clip landmarks!
  const freeRoadsZ = layout.roadsZ.filter((r) => !landmarkBlocks.some((lm) => r.center > lm.zMin && r.center < lm.zMax));
  const freeRoadsX = layout.roadsX.filter((r) => !landmarkBlocks.some((lm) => r.center > lm.xMin && r.center < lm.xMax));
  const tmpColor = new THREE.Color();
  for (let i = 0; i < carCount; i++) {
    const isHoriz = i % 2 === 0;
    const roadList = isHoriz ? freeRoadsZ : freeRoadsX;
    const road = roadList[(i * 3) % roadList.length];
    const dir = rand() > 0.5 ? 1 : -1;
    const laneOffset = (road.isAvenue ? 4.9 : 2.85) * dir;
    const speed = 15 + rand() * 17;
    const isVan = i % 5 === 0;
    const isSuv = i % 3 === 0 && !isVan;

    carBodyInst.setColorAt(i, tmpColor.setHex(trafficColors[i % trafficColors.length]));
    const minBound = isHoriz ? layout.minX : layout.minZ;
    const maxBound = isHoriz ? layout.maxX : layout.maxZ;
    traffic.push({
      radius: isVan ? 2.3 : 2.0,
      lenScale: isVan ? 1.12 : isSuv ? 1.06 : 1.0,
      hScale: isVan ? 1.24 : isSuv ? 1.1 : 1.0,
      wScale: isVan ? 1.08 : isSuv ? 1.04 : 1.0,
      isVan,
      isSuv,
      x: 0,
      z: 0,
      y: 0.1,
      yaw: 0,
      isHoriz,
      roadCenter: road.center,
      laneOffset,
      dir,
      pos: minBound + rand() * (maxBound - minBound),
      speed,
      curSpeed: speed,
      minBound,
      maxBound,
    });
  }
  if (carBodyInst.instanceColor) carBodyInst.instanceColor.needsUpdate = true;
  worldGroup.add(carShadowInst, carBodyInst, carCabInst, carBumperInst, carWheelInst, carRimInst, carLightInst, carTailInst);

  // 11b. Drifting Wooden Riverboats along the curvy elongated river!
  const boatCount = isLowEnd ? 8 : 12;
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0x8b4a26, roughness: 0.78, flatShading: true });
  const boatCanopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const boatHullInst = new THREE.InstancedMesh(boxGeo, boatHullMat, boatCount);
  const boatCanopyInst = new THREE.InstancedMesh(boxGeo, boatCanopyMat, boatCount);
  const boatWakeInst = new THREE.InstancedMesh(boxGeo, shoreFoamMat, boatCount * 2);
  boatHullInst.frustumCulled = false;
  boatCanopyInst.frustumCulled = false;
  boatWakeInst.frustumCulled = false;
  const boats = [];
  const canopyColors = [0xff5a45, 0xfbbf24, 0x0ea5e9, 0x10b981, 0xf8fafc];
  for (let i = 0; i < boatCount; i++) {
    boatCanopyInst.setColorAt(i, tmpColor.setHex(canopyColors[i % canopyColors.length]));
    boats.push({
      x: -1400 + rand() * 2800,
      zOff: (rand() - 0.5) * 8.5,
      dir: i % 2 === 0 ? 1 : -1,
      speed: 4.5 + rand() * 4.5,
      phase: rand() * Math.PI * 2,
    });
  }
  if (boatCanopyInst.instanceColor) boatCanopyInst.instanceColor.needsUpdate = true;
  worldGroup.add(boatWakeInst, boatHullInst, boatCanopyInst);

  // 11c. Soaring white birds circling lazily above the river & sacred landmarks (1 InstancedMesh!)
  const birdCount = isLowEnd ? 14 : 24;
  const birdMat = new THREE.MeshBasicMaterial({ color: 0xfefefe, side: THREE.DoubleSide });
  const birdWingInst = new THREE.InstancedMesh(boxGeo, birdMat, birdCount * 2);
  birdWingInst.frustumCulled = false;
  const birds = [];
  for (let i = 0; i < birdCount; i++) {
    const cx = i % 3 === 0 ? layout.landmarks.ramMandir.cx : i % 3 === 1 ? layout.landmarks.jamaMasjid.cx : (rand() - 0.5) * 900;
    const cz = i % 3 === 0 ? layout.landmarks.ramMandir.cz : i % 3 === 1 ? layout.landmarks.jamaMasjid.cz : (rand() - 0.5) * 160;
    birds.push({
      cx,
      cz,
      r: 35 + rand() * 85,
      y: 48 + rand() * 48,
      angle: rand() * Math.PI * 2,
      speed: 0.25 + rand() * 0.25,
      phase: rand() * Math.PI * 2,
    });
  }
  worldGroup.add(birdWingInst);

  // 12. INSTANCED 220/120 Articulated Walking People (5 draw calls total instead of 1,540!)
  const people = [];
  const shirtHexes = [0xff4e3a, 0x2563eb, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899, 0x06b6d4, 0xf8fafc, 0xf97316, 0x14b8a6];
  const skinHexes = [0xf6d0a5, 0xe8b581, 0xc98c58, 0x9c643b];
  const pantsHexes = [0x1e293b, 0x334155, 0x475569, 0x2b4570];
  const hairHexes = [0x1c1917, 0x442a16, 0x713f12, 0xd97706];

  function addWalker(spec) {
    const idx = people.length;
    people.push({
      ...spec,
      shirt: shirtHexes[idx % shirtHexes.length],
      skin: skinHexes[(idx * 3) % skinHexes.length],
      pants: pantsHexes[(idx * 5) % pantsHexes.length],
      hair: hairHexes[(idx * 7) % hairHexes.length],
      scale: 1.05 + (idx % 4) * 0.1,
      phase: rand() * Math.PI * 2,
    });
  }

  const pPerPlaza = isLowEnd ? 12 : 22;
  for (const pz of [layout.centerPlaza, layout.northPlaza].filter(Boolean)) {
    for (let i = 0; i < pPerPlaza; i++) {
      addWalker({
        kind: 'orbit',
        cx: pz.cx,
        cz: pz.cz,
        rx: 11 + rand() * 13,
        rz: 9 + rand() * 5,
        angle: rand() * Math.PI * 2,
        speed: (0.28 + rand() * 0.26) * (rand() > 0.5 ? 1 : -1),
        yBase: 0.34,
      });
    }
  }
  const pRiver = isLowEnd ? 24 : 44;
  for (let i = 0; i < pRiver; i++) {
    if (i < pRiver * 0.55) {
      addWalker({
        kind: 'riverwalk',
        side: i % 2 === 0 ? -1 : 1,
        x: layout.minX + rand() * layout.cityWidth,
        dir: rand() > 0.5 ? 1 : -1,
        speed: 5.5 + rand() * 4.5,
        yBase: 0.22,
      });
    } else {
      const bridge = layout.bridges[(i * 3) % layout.bridges.length];
      addWalker({
        kind: 'bridgewalk',
        x: bridge.x + (i % 2 === 0 ? -1 : 1) * (bridge.width / 2 - 1.4),
        z: bridge.z + (rand() - 0.5) * bridge.length,
        minZ: bridge.z - bridge.length / 2 - 1.5,
        maxZ: bridge.z + bridge.length / 2 + 1.5,
        dir: rand() > 0.5 ? 1 : -1,
        speed: 4.5 + rand() * 3.5,
        yBase: 0.32,
      });
    }
  }
  const pPerPark = isLowEnd ? 3 : 6;
  for (const pb of layout.blocks.filter((b) => b.type === 'park')) {
    for (let i = 0; i < pPerPark; i++) {
      addWalker({
        kind: 'blockloop',
        block: pb,
        inset: 7 + rand() * 5,
        side: i % 4,
        t: rand(),
        dir: rand() > 0.5 ? 1 : -1,
        speed: 0.05 + rand() * 0.05,
        yBase: 0.28,
      });
    }
  }
  const pSidewalk = isLowEnd ? 56 : 104;
  const resBlocks = layout.blocks.filter((b) => b.type === 'residential');
  for (let i = 0; i < pSidewalk; i++) {
    addWalker({
      kind: 'blockloop',
      block: resBlocks[(i * 5) % resBlocks.length],
      inset: 1.25,
      side: i % 4,
      t: rand(),
      dir: rand() > 0.5 ? 1 : -1,
      speed: 0.055 + rand() * 0.045,
      yBase: 0.22,
    });
  }

  // Devotees strolling inside Shri Ram Mandir courtyard & pillared marble hall (Image 4 vibe!)
  const rmBlock = layout.landmarks.ramMandir;
  const pDevotees = isLowEnd ? 14 : 26;
  for (let i = 0; i < pDevotees; i++) {
    if (i < pDevotees * 0.55) {
      // Inside elevated pillared Mandapa aisle walking gracefully near Garbhagriha
      addWalker({
        kind: 'rectpath',
        x: rmBlock.cx + (rand() - 0.5) * 20,
        z: rmBlock.cz + (rand() - 0.5) * 26 - 4,
        xMin: rmBlock.cx - 12,
        xMax: rmBlock.cx + 12,
        zMin: rmBlock.cz - 18,
        zMax: rmBlock.cz + 14,
        dir: rand() > 0.5 ? 1 : -1,
        speed: 3.4 + rand() * 2.2,
        yBase: 5.28,
      });
    } else {
      // Lower marble courtyard near Singh Dwar front gate
      addWalker({
        kind: 'rectpath',
        x: rmBlock.cx + (rand() - 0.5) * 44,
        z: rmBlock.cz + 26 + (rand() - 0.5) * 10,
        xMin: rmBlock.cx - 26,
        xMax: rmBlock.cx + 26,
        zMin: rmBlock.cz + 22,
        zMax: rmBlock.cz + 36,
        dir: rand() > 0.5 ? 1 : -1,
        speed: 3.6 + rand() * 2.2,
        yBase: 0.5,
      });
    }
  }

  // Visitors strolling around Jama Masjid's marble courtyard & central Hauz pool
  const jmBlock = layout.landmarks.jamaMasjid;
  const pJama = isLowEnd ? 12 : 22;
  for (let i = 0; i < pJama; i++) {
    addWalker({
      kind: 'orbit',
      cx: jmBlock.cx,
      cz: jmBlock.cz + 8,
      rx: 15 + rand() * 18,
      rz: 11 + rand() * 7,
      angle: rand() * Math.PI * 2,
      speed: (0.22 + rand() * 0.2) * (rand() > 0.5 ? 1 : -1),
      yBase: 3.65,
    });
  }

  const pMatBase = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const pTorsoInst = new THREE.InstancedMesh(capTorsoGeo, pMatBase, people.length);
  const pHeadInst = new THREE.InstancedMesh(sphereSmoothGeo, pMatBase, people.length);
  const pCapInst = new THREE.InstancedMesh(sphereSmoothGeo, pMatBase, people.length);
  const pLegInst = new THREE.InstancedMesh(boxGeo, pMatBase, people.length * 2);
  const pArmInst = new THREE.InstancedMesh(boxGeo, pMatBase, people.length * 2);
  const pShadowInst = new THREE.InstancedMesh(shadowPlaneGeo, softShadowMat, people.length);

  people.forEach((p, i) => {
    pTorsoInst.setColorAt(i, tmpColor.setHex(p.shirt));
    pHeadInst.setColorAt(i, tmpColor.setHex(p.skin));
    pCapInst.setColorAt(i, tmpColor.setHex(p.hair));
    pLegInst.setColorAt(i * 2, tmpColor.setHex(p.pants));
    pLegInst.setColorAt(i * 2 + 1, tmpColor.setHex(p.pants));
    pArmInst.setColorAt(i * 2, tmpColor.setHex(p.shirt));
    pArmInst.setColorAt(i * 2 + 1, tmpColor.setHex(p.shirt));
  });
  for (const inst of [pShadowInst, pTorsoInst, pHeadInst, pCapInst, pLegInst, pArmInst]) {
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.frustumCulled = false;
    worldGroup.add(inst);
  }

  const cloudBaseMatrices = clouds.map(() => new THREE.Matrix4());
  const wheelRotQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2));
  const idQ = new THREE.Quaternion();
  const legSwingQ = new THREE.Quaternion();
  const armSwingQ = new THREE.Quaternion();
  const negLegQ = new THREE.Quaternion();
  const negArmQ = new THREE.Quaternion();
  const WHEEL_COORDS = [[-1.06, 1.25], [1.06, 1.25], [-1.06, -1.25], [1.06, -1.25]];
  let lastCloudTick = -1;
  let lastRippleTick = -1;
  let lastFlameTick = -1;
  let lastTrafficTick = -1;
  let lastPeopleTick = -1;

  function updateAmbient(dt, elapsed, playerHazardPos = null, isAerial = false) {
    if (plazaMonument) {
      plazaMonument.rotation.y += dt * 0.75;
      plazaMonument.position.y = 7.6 + Math.sin(elapsed * 2.1) * 0.35;
    }
    // Gently swing golden temple bells, wave saffron flags & flicker sanctum diya flames (20 Hz!)
    for (let bi = 0; bi < ramMandir.bells.length; bi++) {
      ramMandir.bells[bi].rotation.z = Math.sin(elapsed * 2.1 + bi * 1.1) * 0.14;
    }
    if (ramMandir.flags) {
      for (let fi = 0; fi < ramMandir.flags.length; fi++) {
        ramMandir.flags[fi].cloth.rotation.y = Math.sin(elapsed * 3.4 + fi * 0.9) * 0.22;
      }
    }
    if (ramMandir.flamesInst && ramMandir.flames && (lastFlameTick < 0 || elapsed - lastFlameTick >= 0.05)) {
      lastFlameTick = elapsed;
      for (let li = 0; li < ramMandir.flames.length; li++) {
        const fl = ramMandir.flames[li];
        const flicker = 0.88 + Math.sin(elapsed * 12 + fl.phase) * 0.18;
        vPos.set(fl.x, fl.y + (flicker - 1) * 0.08, fl.z);
        vScale.set(fl.sx, fl.sy * flicker, fl.sx);
        mPart.compose(vPos, idQ, vScale);
        ramMandir.flamesInst.setMatrixAt(li, mPart);
      }
      ramMandir.flamesInst.instanceMatrix.needsUpdate = true;
    }

    // Scroll dual-layer flowing river caustic & specular sheen textures seamlessly along S-curves!
    waterTex.offset.x = (elapsed * 0.045) % 1;
    waterSheenTex.offset.x = (elapsed * 0.072) % 1;
    waterSheenTex.offset.y = Math.sin(elapsed * 0.35) * 0.08;
    shoreFoamMat.opacity = 0.44 + Math.sin(elapsed * 2.4) * 0.14;

    // Twinkling sunlight diamond glints dancing across the water surface!
    for (let i = 0; i < glints.length; i++) {
      const g = glints[i];
      const pulse = Math.max(0, Math.sin(elapsed * g.speed + g.phase) - 0.35) * 1.45;
      const rz = layout.getRiverCenterZ(g.x);
      vPos.set(g.x, 0.055, rz + g.zOff);
      vScale.set(pulse * 2.2, 0.04, pulse * 0.85);
      mTemp.compose(vPos, idQ, vScale);
      glintInst.setMatrixAt(i, mTemp);
    }
    glintInst.instanceMatrix.needsUpdate = true;

    // Update drifting wooden riverboats + soft V-shaped foam wakes!
    for (let i = 0; i < boats.length; i++) {
      const b = boats[i];
      b.x += b.dir * b.speed * dt;
      if (b.x > 1650) b.x = -1650;
      if (b.x < -1650) b.x = 1650;
      const rz = layout.getRiverCenterZ(b.x);
      const dz = layout.getRiverCenterZ(b.x + 3) - rz;
      const yaw = -Math.atan2(dz, 3) + (b.dir < 0 ? Math.PI : 0);
      const bob = Math.sin(elapsed * 2.2 + b.phase) * 0.06;
      euler.set(Math.sin(elapsed * 1.8 + b.phase) * 0.03, yaw, 0);
      qTemp.setFromEuler(euler);
      vPos.set(b.x, 0.14 + bob, rz + b.zOff);
      vScale.set(5.4, 0.65, 1.9);
      mTemp.compose(vPos, qTemp, vScale);
      boatHullInst.setMatrixAt(i, mTemp);
      vPos.set(b.x, 0.85 + bob, rz + b.zOff);
      vScale.set(2.4, 0.82, 1.55);
      mTemp.compose(vPos, qTemp, vScale);
      boatCanopyInst.setMatrixAt(i, mTemp);

      // Trailing twin white V-wake foam arms behind each moving boat
      for (let wi = 0; wi < 2; wi++) {
        const s = wi === 0 ? -1 : 1;
        euler.set(0, yaw + s * 0.28, 0);
        qTemp.setFromEuler(euler);
        const tailX = b.x - Math.cos(yaw) * 4.4 - Math.sin(yaw) * s * 0.9;
        const tailZ = rz + b.zOff + Math.sin(yaw) * 4.4 - Math.cos(yaw) * s * 0.9;
        vPos.set(tailX, 0.05, tailZ);
        vScale.set(4.8, 0.03, 0.36);
        mTemp.compose(vPos, qTemp, vScale);
        boatWakeInst.setMatrixAt(i * 2 + wi, mTemp);
      }
    }
    boatWakeInst.instanceMatrix.needsUpdate = true;
    boatHullInst.instanceMatrix.needsUpdate = true;
    boatCanopyInst.instanceMatrix.needsUpdate = true;

    // Update soaring white birds with flapping V-wings!
    for (let i = 0; i < birds.length; i++) {
      const bd = birds[i];
      bd.angle += bd.speed * dt;
      const bx = bd.cx + Math.cos(bd.angle) * bd.r;
      const bz = bd.cz + Math.sin(bd.angle) * bd.r * 0.68;
      const yaw = -bd.angle;
      const flap = Math.sin(elapsed * 6.5 + bd.phase) * 0.48;
      for (const side of [-1, 1]) {
        euler.set(0, yaw, side * (0.18 + flap));
        qTemp.setFromEuler(euler);
        vPos.set(bx + Math.cos(yaw) * side * 0.72, bd.y + Math.sin(flap) * 0.25, bz - Math.sin(yaw) * side * 0.72);
        vScale.set(1.5, 0.08, 0.55);
        mTemp.compose(vPos, qTemp, vScale);
        birdWingInst.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), mTemp);
      }
    }
    birdWingInst.instanceMatrix.needsUpdate = true;

    // Update instanced clouds at ~20 Hz (cuts 67% of cloud GPU uploads with zero visual loss!)
    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.x += c.speed * dt;
      if (c.x > 2150) c.x = -2150;
    }
    if (lastCloudTick < 0 || elapsed - lastCloudTick >= 0.05) {
      lastCloudTick = elapsed;
      for (let i = 0; i < clouds.length; i++) {
        const c = clouds[i];
        euler.set(0, c.rot, 0);
        qTemp.setFromEuler(euler);
        vPos.set(c.x, c.baseY + Math.sin(elapsed * 0.25 + c.phase) * 2.0, c.z);
        vScale.setScalar(c.scale);
        cloudBaseMatrices[i].compose(vPos, qTemp, vScale);
      }
      for (let i = 0; i < cloudTopOffsets.length; i++) {
        const o = cloudTopOffsets[i];
        mTemp.multiplyMatrices(cloudBaseMatrices[o.cIdx], o.local);
        cloudTopInst.setMatrixAt(i, mTemp);
      }
      for (let i = 0; i < cloudUnderOffsets.length; i++) {
        const o = cloudUnderOffsets[i];
        mTemp.multiplyMatrices(cloudBaseMatrices[o.cIdx], o.local);
        cloudUnderInst.setMatrixAt(i, mTemp);
      }
      cloudTopInst.instanceMatrix.needsUpdate = true;
      cloudUnderInst.instanceMatrix.needsUpdate = true;
    }

    // Update instanced river ripples at ~30 Hz (rotated tangent to the curvy river!)
    for (let i = 0; i < ripples.length; i++) {
      const rp = ripples[i];
      rp.x += rp.speed * dt;
      if (rp.x > 3600) rp.x = -3600;
    }
    if (lastRippleTick < 0 || elapsed - lastRippleTick >= 0.033) {
      lastRippleTick = elapsed;
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const rz = layout.getRiverCenterZ(rp.x);
        const dz = layout.getRiverCenterZ(rp.x + 2) - rz;
        euler.set(0, -Math.atan2(dz, 2), 0);
        qTemp.setFromEuler(euler);
        vPos.set(rp.x, 0.06, rz + rp.zOff);
        vScale.set(rp.sx, 0.04, rp.sz);
        mTemp.compose(vPos, qTemp, vScale);
        rippleInst.setMatrixAt(i, mTemp);
      }
      rippleInst.instanceMatrix.needsUpdate = true;
    }

    // Always advance traffic positions for accurate collision, upload GPU buffers at 30 Hz in Aerial!
    const uploadTraffic = lastTrafficTick < 0 || !isAerial || elapsed - lastTrafficTick >= 0.033;
    if (uploadTraffic) lastTrafficTick = elapsed;

    for (let i = 0; i < traffic.length; i++) {
      const t = traffic[i];
      let targetSpeed = t.speed;
      if (playerHazardPos) {
        const dx = playerHazardPos.x - t.x;
        const dz = playerHazardPos.z - t.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 10.5) {
          const ahead = t.isHoriz ? dx * t.dir > 0 && Math.abs(dz) < 3.6 : dz * t.dir > 0 && Math.abs(dx) < 3.6;
          if (ahead) targetSpeed = 0;
        }
      }
      t.curSpeed += (targetSpeed - t.curSpeed) * Math.min(1, dt * 6);
      t.pos += t.dir * t.curSpeed * dt;
      if (t.dir > 0 && t.pos > t.maxBound) t.pos = t.minBound;
      if (t.dir < 0 && t.pos < t.minBound) t.pos = t.maxBound;

      if (t.isHoriz) {
        t.x = t.pos;
        t.z = t.roadCenter + t.laneOffset;
        t.y = 0.1;
        t.yaw = t.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        t.x = t.roadCenter - t.laneOffset;
        t.z = t.pos;
        t.y = Math.abs(t.pos - layout.getRiverCenterZ(t.roadCenter)) < CITY.RIVER_HALF_W + 7 ? 0.31 : 0.1;
        t.yaw = t.dir > 0 ? 0 : Math.PI;
      }

      if (!uploadTraffic) continue;

      euler.set(0, t.yaw, 0);
      qTemp.setFromEuler(euler);
      vPos.set(t.x, t.y, t.z);
      vScale.set(t.wScale, t.hScale, t.lenScale);
      mTemp.compose(vPos, qTemp, vScale);

      // Soft contact shadow grounded right under the vehicle!
      mPart.compose(vPos.set(0, 0.04, 0), idQ, vScale.set(2.8, 1, 5.2));
      carShadowInst.setMatrixAt(i, mPart.premultiply(mTemp));

      // Beveled sculpted metallic body
      mPart.compose(vPos.set(0, 0, 0), idQ, vScale.set(1, 1, 1));
      carBodyInst.setMatrixAt(i, mPart.premultiply(mTemp));

      // Dark lower aero splitter/skirts/bumper
      mPart.compose(vPos.set(0, 0.42, 0), idQ, vScale.set(1.94, 0.14, 4.35));
      carBumperInst.setMatrixAt(i, mPart.premultiply(mTemp));

      // Beveled tinted glass greenhouse cabin
      if (t.isVan) {
        mPart.compose(vPos.set(0, -0.02, 0.06), idQ, vScale.set(1.04, 1.08, 1.48));
      } else {
        mPart.compose(
          vPos.set(0, 0, t.isSuv ? -0.14 : 0),
          idQ,
          vScale.set(1, t.isSuv ? 1.05 : 1, t.isSuv ? 1.24 : 1)
        );
      }
      carCabInst.setMatrixAt(i, mPart.premultiply(mTemp));

      // 4 tires + bright brushed silver alloy rims!
      for (let w = 0; w < 4; w++) {
        mPart.compose(vPos.set(WHEEL_COORDS[w][0] * 0.94, 0.42, WHEEL_COORDS[w][1] * 1.06), wheelRotQ, vScale.set(0.42, 0.34, 0.42));
        carWheelInst.setMatrixAt(i * 4 + w, mPart.premultiply(mTemp));
        mPart.compose(vPos.set(WHEEL_COORDS[w][0] * 0.96, 0.42, WHEEL_COORDS[w][1] * 1.06), wheelRotQ, vScale.set(0.24, 0.37, 0.24));
        carRimInst.setMatrixAt(i * 4 + w, mPart.premultiply(mTemp));
      }

      // 2 crisp LED headlights + full-width glowing RED rear taillight bar!
      for (let h = 0; h < 2; h++) {
        mPart.compose(vPos.set(h === 0 ? -0.62 : 0.62, 0.78, 2.16), idQ, vScale.set(0.46, 0.14, 0.14));
        carLightInst.setMatrixAt(i * 2 + h, mPart.premultiply(mTemp));
      }
      mPart.compose(vPos.set(0, 0.88, -2.14), idQ, vScale.set(1.78, 0.14, 0.14));
      carTailInst.setMatrixAt(i, mPart.premultiply(mTemp));
    }
    if (uploadTraffic) {
      carShadowInst.instanceMatrix.needsUpdate = true;
      carBodyInst.instanceMatrix.needsUpdate = true;
      carBumperInst.instanceMatrix.needsUpdate = true;
      carCabInst.instanceMatrix.needsUpdate = true;
      carWheelInst.instanceMatrix.needsUpdate = true;
      carRimInst.instanceMatrix.needsUpdate = true;
      carLightInst.instanceMatrix.needsUpdate = true;
      carTailInst.instanceMatrix.needsUpdate = true;
    }

    // Update instanced articulated people (20 Hz in Aerial, 30 Hz in Explore — cuts GPU uploads by 50–67%!)
    const peopleInterval = isAerial ? 0.05 : 0.033;
    const uploadPeople = lastPeopleTick < 0 || elapsed - lastPeopleTick >= peopleInterval;
    if (uploadPeople) lastPeopleTick = elapsed;

    for (let i = 0; i < people.length; i++) {
      const p = people[i];
      let x = 0;
      let z = 0;
      let vx = 0;
      let vz = 0;

      if (p.kind === 'orbit') {
        const px = p.cx + Math.cos(p.angle) * p.rx;
        const pz = p.cz + Math.sin(p.angle) * p.rz;
        p.angle += p.speed * dt;
        x = p.cx + Math.cos(p.angle) * p.rx;
        z = p.cz + Math.sin(p.angle) * p.rz;
        vx = x - px;
        vz = z - pz;
      } else if (p.kind === 'riverwalk') {
        p.x += p.dir * p.speed * dt;
        if (p.x > layout.maxX - 8) { p.x = layout.maxX - 8; p.dir = -1; }
        if (p.x < layout.minX + 8) { p.x = layout.minX + 8; p.dir = 1; }
        x = p.x;
        z = layout.getRiverCenterZ(x) + p.side * (CITY.RIVER_HALF_W + 2.3);
        vx = p.dir;
      } else if (p.kind === 'bridgewalk') {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.maxZ) { p.z = p.maxZ; p.dir = -1; }
        if (p.z < p.minZ) { p.z = p.minZ; p.dir = 1; }
        x = p.x;
        z = p.z;
        vz = p.dir;
      } else if (p.kind === 'rectpath') {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.zMax) { p.z = p.zMax; p.dir = -1; }
        if (p.z < p.zMin) { p.z = p.zMin; p.dir = 1; }
        x = p.x;
        z = p.z;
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

      if (!uploadPeople) continue;

      const swing = Math.sin(elapsed * 8.2 + p.phase) * 0.56;
      const bob = Math.abs(Math.sin(elapsed * 8.2 + p.phase)) * 0.08;
      const yaw = Math.abs(vx) > 0.0001 || Math.abs(vz) > 0.0001 ? Math.atan2(vx, vz) : 0;

      // Grounded soft contact shadow under each walking person
      mPart.compose(vPos.set(x, p.yBase + 0.03, z), idQ, vScale.set(1.15 * p.scale, 1, 1.15 * p.scale));
      pShadowInst.setMatrixAt(i, mPart);

      euler.set(0, yaw, 0);
      qTemp.setFromEuler(euler);
      vPos.set(x, p.yBase + bob, z);
      vScale.setScalar(p.scale);
      mTemp.compose(vPos, qTemp, vScale);

      mPart.compose(vPos.set(0, 1.32, 0), idQ, vScale.set(1.02, 1.0, 0.72));
      pTorsoInst.setMatrixAt(i, mPart.premultiply(mTemp));

      mPart.compose(vPos.set(0, 2.08, 0), idQ, vScale.set(0.28, 0.31, 0.28));
      pHeadInst.setMatrixAt(i, mPart.premultiply(mTemp));

      mPart.compose(vPos.set(0, 2.24, -0.03), idQ, vScale.set(0.3, 0.2, 0.3));
      pCapInst.setMatrixAt(i, mPart.premultiply(mTemp));

      euler.set(swing, 0, 0);
      legSwingQ.setFromEuler(euler);
      euler.set(-swing, 0, 0);
      negLegQ.setFromEuler(euler);

      mPart.compose(vPos.set(-0.18, 0.46, Math.sin(swing) * 0.22), legSwingQ, vScale.set(0.22, 0.8, 0.22));
      pLegInst.setMatrixAt(i * 2, mPart.premultiply(mTemp));
      mPart.compose(vPos.set(0.18, 0.46, -Math.sin(swing) * 0.22), negLegQ, vScale.set(0.22, 0.8, 0.22));
      pLegInst.setMatrixAt(i * 2 + 1, mPart.premultiply(mTemp));

      euler.set(-swing * 0.72, 0, 0);
      armSwingQ.setFromEuler(euler);
      euler.set(swing * 0.72, 0, 0);
      negArmQ.setFromEuler(euler);

      mPart.compose(vPos.set(-0.44, 1.34, -Math.sin(swing * 0.72) * 0.18), armSwingQ, vScale.set(0.18, 0.72, 0.2));
      pArmInst.setMatrixAt(i * 2, mPart.premultiply(mTemp));
      mPart.compose(vPos.set(0.44, 1.34, Math.sin(swing * 0.72) * 0.18), negArmQ, vScale.set(0.18, 0.72, 0.2));
      pArmInst.setMatrixAt(i * 2 + 1, mPart.premultiply(mTemp));
    }
    if (uploadPeople) {
      pShadowInst.instanceMatrix.needsUpdate = true;
      pTorsoInst.instanceMatrix.needsUpdate = true;
      pHeadInst.instanceMatrix.needsUpdate = true;
      pCapInst.instanceMatrix.needsUpdate = true;
      pLegInst.instanceMatrix.needsUpdate = true;
      pArmInst.instanceMatrix.needsUpdate = true;
    }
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
    worldColliders,
    traffic,
    landmarks,
    resolveEmptyPlotHit,
    updateAmbient,
    updateSunVisual,
    syncEmptyPlots,
  };
}
