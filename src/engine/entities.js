// Sculpted realistic low-poly hero player avatar (anatomical proportions, layered face,
// swept hair, hoodie/jacket with collar & backpack, tapered jeans, sculpted sneakers,
// properly pivoted hips/shoulders/knees-silhouette & soft ground contact shadow),
// aerodynamic sports sedan/coupe (beveled ExtrudeGeometry body, tinted greenhouse,
// LED headlights/taillights, grille, diffuser, twin exhausts, YT-HOUSE plate, 5-spoke
// alloy wheels with steering front pivots & red brake calipers, contact shadow),
// sleek helicopter, and pooled 3D confetti / spark FX.

import * as THREE from 'three';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);
const sphereGeo = new THREE.SphereGeometry(1, 14, 12);
const capsuleLimbGeo = new THREE.CapsuleGeometry(0.145, 0.48, 5, 10);
const capsuleArmGeo = new THREE.CapsuleGeometry(0.115, 0.38, 5, 10);
const capsuleTorsoGeo = new THREE.CapsuleGeometry(0.32, 0.44, 6, 12);

function makeContactShadowMat() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
}

function makePlateTexture(text = 'YT-HOUSE') {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 26, 64);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 5;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 140, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// SCULPTED REALISTIC HUMAN AVATAR (faces +Z, soles sit cleanly at y = 0)
// ============================================================================
export function createPlayerAvatar() {
  const group = new THREE.Group();
  const bodyRoot = new THREE.Group(); // Allows breathing bob + forward sprint lean!
  group.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xebb991, roughness: 0.66, metalness: 0.02 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.58, metalness: 0.05 });
  const jacketDarkMat = new THREE.MeshStandardMaterial({ color: 0xb52431, roughness: 0.64 });
  const innerShirtMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
  const jeansMat = new THREE.MeshStandardMaterial({ color: 0x284366, roughness: 0.84 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x211812, roughness: 0.78 });
  const shoeUpperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const shoeAccentMat = new THREE.MeshStandardMaterial({ color: 0xff4e3a, roughness: 0.48 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x252d3a, roughness: 0.72 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ color: 0x2c1b12 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xd8e0e8, roughness: 0.25, metalness: 0.8 });

  // Ground contact shadow (keeps character grounded even when low-end disables shadow maps!)
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), makeContactShadowMat());
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // --- Sculpted Legs with articulated hips + sneakers ---
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.2, 1.02, 0);

    // Upper thigh & lower calf (tapered denim joggers)
    const thigh = new THREE.Mesh(capsuleLimbGeo, jeansMat);
    thigh.scale.set(1.04, 1.08, 1.04);
    thigh.position.y = -0.32;
    thigh.castShadow = true;
    hip.add(thigh);

    const shin = new THREE.Mesh(capsuleLimbGeo, jeansMat);
    shin.scale.set(0.86, 0.94, 0.88);
    shin.position.y = -0.66;
    shin.castShadow = true;
    hip.add(shin);

    // Cuff band
    const cuff = new THREE.Mesh(cylGeo, jeansMat);
    cuff.scale.set(0.125, 0.1, 0.125);
    cuff.position.y = -0.84;
    hip.add(cuff);

    // Multi-part sculpted sneaker (bottom touches y = 0!)
    const sole = new THREE.Mesh(boxGeo, soleMat);
    sole.scale.set(0.28, 0.08, 0.5);
    sole.position.set(0, -0.98, 0.09);
    hip.add(sole);

    const midsole = new THREE.Mesh(boxGeo, shoeUpperMat);
    midsole.scale.set(0.27, 0.08, 0.48);
    midsole.position.set(0, -0.91, 0.08);
    hip.add(midsole);

    const upper = new THREE.Mesh(sphereGeo, shoeUpperMat);
    upper.scale.set(0.14, 0.11, 0.24);
    upper.position.set(0, -0.84, 0.09);
    hip.add(upper);

    const stripe = new THREE.Mesh(boxGeo, shoeAccentMat);
    stripe.scale.set(0.28, 0.06, 0.16);
    stripe.position.set(0, -0.85, 0.04);
    hip.add(stripe);

    return hip;
  }

  const legL = buildLeg(-1);
  const legR = buildLeg(1);
  bodyRoot.add(legL, legR);

  // --- Pelvis & Sculpted Athletic Torso (Hoodie/Jacket + inner tee + backpack) ---
  const pelvis = new THREE.Mesh(sphereGeo, jeansMat);
  pelvis.scale.set(0.35, 0.22, 0.24);
  pelvis.position.set(0, 1.04, 0);
  bodyRoot.add(pelvis);

  const belt = new THREE.Mesh(cylGeo, soleMat);
  belt.scale.set(0.34, 0.08, 0.23);
  belt.position.set(0, 1.13, 0);
  bodyRoot.add(belt);
  const buckle = new THREE.Mesh(boxGeo, metalMat);
  buckle.scale.set(0.12, 0.09, 0.05);
  buckle.position.set(0, 1.13, 0.22);
  bodyRoot.add(buckle);

  // Main jacket torso
  const torso = new THREE.Mesh(capsuleTorsoGeo, jacketMat);
  torso.scale.set(1.18, 1.08, 0.8);
  torso.position.set(0, 1.54, 0);
  torso.castShadow = true;
  bodyRoot.add(torso);

  // Crisp inner white tee strip + collar + zipper line
  const innerTee = new THREE.Mesh(boxGeo, innerShirtMat);
  innerTee.scale.set(0.24, 0.66, 0.08);
  innerTee.position.set(0, 1.58, 0.24);
  bodyRoot.add(innerTee);

  const zipL = new THREE.Mesh(boxGeo, jacketDarkMat);
  zipL.scale.set(0.05, 0.68, 0.06);
  zipL.position.set(-0.14, 1.58, 0.25);
  const zipR = zipL.clone();
  zipR.position.x = 0.14;
  bodyRoot.add(zipL, zipR);

  const collar = new THREE.Mesh(cylGeo, jacketDarkMat);
  collar.scale.set(0.26, 0.14, 0.24);
  collar.position.set(0, 1.98, -0.02);
  bodyRoot.add(collar);

  // Broad rounded shoulders
  for (const sx of [-0.42, 0.42]) {
    const sh = new THREE.Mesh(sphereGeo, jacketMat);
    sh.scale.set(0.17, 0.16, 0.16);
    sh.position.set(sx, 1.88, 0);
    bodyRoot.add(sh);
  }

  // Sleek contoured backpack + shoulder straps
  const pack = new THREE.Mesh(sphereGeo, packMat);
  pack.scale.set(0.28, 0.36, 0.16);
  pack.position.set(0, 1.58, -0.28);
  pack.castShadow = true;
  bodyRoot.add(pack);
  const packPocket = new THREE.Mesh(boxGeo, jacketDarkMat);
  packPocket.scale.set(0.32, 0.18, 0.08);
  packPocket.position.set(0, 1.44, -0.42);
  bodyRoot.add(packPocket);
  for (const sx of [-0.2, 0.2]) {
    const strap = new THREE.Mesh(boxGeo, packMat);
    strap.scale.set(0.07, 0.64, 0.05);
    strap.position.set(sx, 1.62, 0.24);
    bodyRoot.add(strap);
  }

  // --- Articulated Arms with jacket sleeves, forearms, watch & sculpted hands ---
  function buildArm(side) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.46, 1.86, 0);

    const upperArm = new THREE.Mesh(capsuleArmGeo, jacketMat);
    upperArm.scale.set(1.06, 0.9, 1.06);
    upperArm.position.y = -0.2;
    upperArm.castShadow = true;
    sh.add(upperArm);

    const cuff = new THREE.Mesh(cylGeo, jacketDarkMat);
    cuff.scale.set(0.115, 0.08, 0.115);
    cuff.position.y = -0.42;
    sh.add(cuff);

    const forearm = new THREE.Mesh(capsuleArmGeo, skinMat);
    forearm.scale.set(0.84, 0.72, 0.84);
    forearm.position.y = -0.58;
    sh.add(forearm);

    if (side === -1) {
      // Wristwatch detail
      const watch = new THREE.Mesh(cylGeo, soleMat);
      watch.scale.set(0.105, 0.06, 0.105);
      watch.position.y = -0.7;
      sh.add(watch);
    }

    const hand = new THREE.Mesh(sphereGeo, skinMat);
    hand.scale.set(0.1, 0.12, 0.08);
    hand.position.set(0, -0.82, 0.02);
    sh.add(hand);

    return sh;
  }

  const armL = buildArm(-1);
  const armR = buildArm(1);
  bodyRoot.add(armL, armR);

  // --- Sculpted Neck, Ovoid Head, Layered Hair & Expressive Face ---
  const neck = new THREE.Mesh(cylGeo, skinMat);
  neck.scale.set(0.13, 0.24, 0.13);
  neck.position.set(0, 2.08, 0);
  bodyRoot.add(neck);

  const head = new THREE.Mesh(sphereGeo, skinMat);
  head.scale.set(0.32, 0.36, 0.33);
  head.position.set(0, 2.42, 0.02);
  head.castShadow = true;
  bodyRoot.add(head);

  // Subtle nose & ears
  const nose = new THREE.Mesh(sphereGeo, skinMat);
  nose.scale.set(0.055, 0.07, 0.07);
  nose.position.set(0, 2.38, 0.35);
  bodyRoot.add(nose);
  for (const sx of [-0.31, 0.31]) {
    const ear = new THREE.Mesh(sphereGeo, skinMat);
    ear.scale.set(0.06, 0.09, 0.07);
    ear.position.set(sx, 2.41, 0.0);
    bodyRoot.add(ear);
  }

  // Expressive eyes with iris & bright catchlight dot + brows + subtle smile
  for (const sx of [-0.11, 0.11]) {
    const ew = new THREE.Mesh(sphereGeo, eyeWhiteMat);
    ew.scale.set(0.062, 0.048, 0.025);
    ew.position.set(sx, 2.45, 0.32);
    const ir = new THREE.Mesh(sphereGeo, irisMat);
    ir.scale.set(0.036, 0.038, 0.028);
    ir.position.set(sx, 2.45, 0.338);
    const glint = new THREE.Mesh(sphereGeo, eyeWhiteMat);
    glint.scale.setScalar(0.013);
    glint.position.set(sx + 0.015, 2.465, 0.356);
    const brow = new THREE.Mesh(boxGeo, hairMat);
    brow.scale.set(0.11, 0.026, 0.03);
    brow.position.set(sx, 2.53, 0.31);
    brow.rotation.z = sx < 0 ? 0.06 : -0.06;
    bodyRoot.add(ew, ir, glint, brow);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 4, 12, Math.PI), jacketDarkMat);
  smile.position.set(0, 2.3, 0.31);
  smile.rotation.z = Math.PI;
  bodyRoot.add(smile);

  // Layered modern swept hairstyle
  const hairCrown = new THREE.Mesh(sphereGeo, hairMat);
  hairCrown.scale.set(0.34, 0.25, 0.35);
  hairCrown.position.set(0, 2.6, -0.02);
  bodyRoot.add(hairCrown);
  const hairBack = new THREE.Mesh(sphereGeo, hairMat);
  hairBack.scale.set(0.31, 0.24, 0.22);
  hairBack.position.set(0, 2.44, -0.18);
  bodyRoot.add(hairBack);
  const hairFront = new THREE.Mesh(sphereGeo, hairMat);
  hairFront.scale.set(0.28, 0.13, 0.18);
  hairFront.position.set(0.04, 2.71, 0.17);
  hairFront.rotation.z = -0.18;
  bodyRoot.add(hairFront);

  return { group, bodyRoot, legL, legR, armL, armR };
}

// ============================================================================
// SCULPTED OPEN-CABIN SPORTS COUPE (true hollow interior, clear glass, driver!)
// Faces +Z, Left-Hand Drive driver at +X = +0.55, tires touch y = 0 cleanly.
// ============================================================================
function makeDashboardClusterTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090e1a';
  ctx.fillRect(0, 0, 256, 96);
  // Left RPM & Right Speedometer rings
  for (const [cx, label, val, col] of [[68, 'RPM', '4.2', '#f59e0b'], [188, 'KM/H', '0', '#38bdf8']]) {
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(cx, 54, 34, Math.PI * 0.78, Math.PI * 2.22);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, 54, 34, Math.PI * 0.78, Math.PI * 1.55);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 20px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(val, cx, 57);
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 10px Arial';
    ctx.fillText(label, cx, 72);
  }
  // Center gear badge
  ctx.fillStyle = '#ef4444';
  ctx.font = 'bold 16px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('D', 128, 48);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '10px Arial';
  ctx.fillText('SPORT', 128, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeInfotainmentTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  // Stylized city map panel
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(10, 12, 150, 104);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(10, 66);
  ctx.lineTo(160, 66);
  ctx.stroke();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 12);
  ctx.lineTo(64, 116);
  ctx.moveTo(118, 12);
  ctx.lineTo(118, 116);
  ctx.stroke();
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(85, 66, 7, 0, Math.PI * 2);
  ctx.fill();
  // Right media card
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(172, 18, 72, 42);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(202, 28);
  ctx.lineTo(222, 39);
  ctx.lineTo(202, 50);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 12px Arial';
  ctx.fillText('YT HOUSE', 174, 82);
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Arial';
  ctx.fillText('NAV · LIVE', 174, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addPillarSegment(parent, a, b, thickness, mat) {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const mesh = new THREE.Mesh(boxGeo, mat);
  mesh.scale.set(thickness, len, thickness * 1.15);
  mesh.position.copy(mid);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  parent.add(mesh);
  return mesh;
}

function createFrontHoodShape() {
  const s = new THREE.Shape();
  // Drawn in (z, y) side silhouette: front nose +2.92, cowl +1.05
  s.moveTo(0.95, 0.56);
  s.lineTo(2.74, 0.48);
  s.lineTo(2.96, 0.64);
  s.lineTo(2.92, 1.06);
  s.lineTo(2.44, 1.32);
  s.lineTo(1.12, 1.44);
  s.lineTo(0.95, 1.36);
  s.closePath();
  return s;
}

function createRearDeckShape() {
  const s = new THREE.Shape();
  // Rear bumper -2.95 up to parcel shelf -1.36
  s.moveTo(-2.72, 0.48);
  s.lineTo(-1.32, 0.54);
  s.lineTo(-1.32, 1.42);
  s.lineTo(-1.68, 1.52);
  s.lineTo(-2.54, 1.48);
  s.lineTo(-2.88, 1.36);
  s.lineTo(-2.96, 0.86);
  s.lineTo(-2.86, 0.56);
  s.closePath();
  return s;
}

export function createDrivableCar(options = {}) {
  const isLowEnd = Boolean(options.isLowEnd);
  const group = new THREE.Group();
  const chassisRoll = new THREE.Group(); // Pitches/rolls on suspension while tires stay flat!
  chassisRoll.position.y = 0.56;
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = -0.56; // Local coordinates stay in world Y-from-ground space!
  chassisRoll.add(bodyRoot);
  group.add(chassisRoll);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xff2842,
    roughness: 0.22,
    metalness: 0.5,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x191f26, roughness: 0.58, metalness: 0.32 });
  const carpetMat = new THREE.MeshStandardMaterial({ color: 0x1d2129, roughness: 0.96 });
  const dashMat = new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.72, metalness: 0.08 });
  // High-contrast Saddle Tan / Cognac leather so seats pop unmistakably through clear glass!
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0xc98a4b, roughness: 0.56, metalness: 0.04 });
  const leatherDarkMat = new THREE.MeshStandardMaterial({ color: 0x8f5b28, roughness: 0.62 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeaf1f8, roughness: 0.16, metalness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.92 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35, metalness: 0.3 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.38 });
  const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  // Genuinely crystal-clear automotive glass — lightweight shader on low-end GPUs!
  const glassMat = isLowEnd
    ? new THREE.MeshStandardMaterial({
        color: 0xc9e8ff,
        roughness: 0.08,
        metalness: 0.16,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0xc9e8ff,
        roughness: 0.05,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
  const roofGlassMat = isLowEnd
    ? new THREE.MeshStandardMaterial({
        color: 0x99cff5,
        roughness: 0.08,
        metalness: 0.18,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshPhysicalMaterial({
        color: 0x99cff5,
        roughness: 0.06,
        metalness: 0.12,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfff3c4,
    emissiveIntensity: 0.55,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff2e2e,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.65,
  });

  // Soft planted contact shadow under chassis
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 6.8), makeContactShadowMat());
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  // --- LOWER HOLLOW CHASSIS (separate hood + rear deck + floorpan + side doors!) ---
  const hoodGeo = new THREE.ExtrudeGeometry(createFrontHoodShape(), {
    depth: 2.52,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  hoodGeo.translate(0, 0, -1.26);
  hoodGeo.rotateY(-Math.PI / 2);
  const hoodMesh = new THREE.Mesh(hoodGeo, bodyMat);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  bodyRoot.add(hoodMesh);

  const rearGeo = new THREE.ExtrudeGeometry(createRearDeckShape(), {
    depth: 2.52,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  rearGeo.translate(0, 0, -1.26);
  rearGeo.rotateY(-Math.PI / 2);
  const rearMesh = new THREE.Mesh(rearGeo, bodyMat);
  rearMesh.castShadow = true;
  rearMesh.receiveShadow = true;
  bodyRoot.add(rearMesh);

  // Flat cabin floorpan with carpet + floor mats
  const floor = new THREE.Mesh(boxGeo, carpetMat);
  floor.scale.set(2.52, 0.14, 2.5);
  floor.position.set(0, 0.56, -0.18);
  floor.receiveShadow = true;
  bodyRoot.add(floor);

  for (const sx of [-0.55, 0.55]) {
    const mat = new THREE.Mesh(boxGeo, carbonMat);
    mat.scale.set(0.68, 0.025, 0.78);
    mat.position.set(sx, 0.64, 0.44);
    bodyRoot.add(mat);
  }

  // Hollow left & right lower doors + inner door trim cards!
  for (const sx of [-1, 1]) {
    const doorOuter = new THREE.Mesh(boxGeo, bodyMat);
    doorOuter.scale.set(0.18, 0.86, 2.62);
    doorOuter.position.set(sx * 1.29, 0.98, -0.18);
    doorOuter.castShadow = true;
    doorOuter.receiveShadow = true;
    bodyRoot.add(doorOuter);

    // Sculpted door sill/rocker & upper chrome beltline strip
    const doorBelt = new THREE.Mesh(boxGeo, chromeMat);
    doorBelt.scale.set(0.06, 0.045, 2.48);
    doorBelt.position.set(sx * 1.38, 1.4, -0.18);
    bodyRoot.add(doorBelt);

    // Inner leather door card + padded armrest + silver speaker ring + handle
    const card = new THREE.Mesh(boxGeo, dashMat);
    card.scale.set(0.08, 0.72, 2.34);
    card.position.set(sx * 1.18, 0.98, -0.18);
    bodyRoot.add(card);

    const armRest = new THREE.Mesh(boxGeo, leatherMat);
    armRest.scale.set(0.16, 0.09, 0.95);
    armRest.position.set(sx * 1.1, 1.06, -0.05);
    bodyRoot.add(armRest);

    const speaker = new THREE.Mesh(cylGeo, chromeMat);
    speaker.rotation.z = Math.PI / 2;
    speaker.scale.set(0.12, 0.04, 0.12);
    speaker.position.set(sx * 1.12, 0.84, 0.56);
    bodyRoot.add(speaker);

    const inHandle = new THREE.Mesh(boxGeo, chromeMat);
    inHandle.scale.set(0.04, 0.05, 0.22);
    inHandle.position.set(sx * 1.12, 1.22, 0.22);
    bodyRoot.add(inHandle);

    // Exterior door handle + aerodynamic wing mirror
    const handle = new THREE.Mesh(boxGeo, chromeMat);
    handle.scale.set(0.08, 0.07, 0.34);
    handle.position.set(sx * 1.41, 1.26, -0.22);
    bodyRoot.add(handle);

    const stalk = new THREE.Mesh(boxGeo, carbonMat);
    stalk.scale.set(0.18, 0.07, 0.1);
    stalk.position.set(sx * 1.38, 1.46, 0.78);
    bodyRoot.add(stalk);
    const mir = new THREE.Mesh(sphereGeo, bodyMat);
    mir.scale.set(0.24, 0.11, 0.15);
    mir.position.set(sx * 1.54, 1.52, 0.76);
    bodyRoot.add(mir);
  }

  // --- REAL DETAILED INTERIOR (visible from behind, sides, top & cockpit view!) ---
  // 1. Sculpted dashboard + upper cowl + silver trim band
  const dash = new THREE.Mesh(boxGeo, dashMat);
  dash.scale.set(2.36, 0.44, 0.58);
  dash.position.set(0, 1.18, 0.78);
  bodyRoot.add(dash);

  const dashTrim = new THREE.Mesh(boxGeo, leatherMat);
  dashTrim.scale.set(2.26, 0.08, 0.08);
  dashTrim.position.set(0, 1.14, 0.48);
  bodyRoot.add(dashTrim);

  // Hooded instrument cluster (+X = LEFT-hand driver side!) with glowing dials!
  const binnacle = new THREE.Mesh(boxGeo, dashMat);
  binnacle.scale.set(0.76, 0.2, 0.32);
  binnacle.position.set(0.55, 1.42, 0.66);
  bodyRoot.add(binnacle);

  const clusterScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.64, 0.22),
    new THREE.MeshBasicMaterial({ map: makeDashboardClusterTexture() })
  );
  clusterScreen.position.set(0.55, 1.31, 0.485);
  clusterScreen.rotation.y = Math.PI; // Faces rear toward driver!
  bodyRoot.add(clusterScreen);

  // Floating central infotainment touchscreen (YouTube House live nav!)
  const screenBezel = new THREE.Mesh(boxGeo, carbonMat);
  screenBezel.scale.set(0.6, 0.31, 0.04);
  screenBezel.position.set(0, 1.35, 0.48);
  bodyRoot.add(screenBezel);

  const infoScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.27),
    new THREE.MeshBasicMaterial({ map: makeInfotainmentTexture() })
  );
  infoScreen.position.set(0, 1.35, 0.456);
  infoScreen.rotation.y = Math.PI;
  bodyRoot.add(infoScreen);

  // Aluminum foot pedals in driver's footwell (x = +0.55)
  for (const px of [0.36, 0.54, 0.72]) {
    const ped = new THREE.Mesh(boxGeo, chromeMat);
    ped.scale.set(0.09, 0.18, 0.03);
    ped.position.set(px, 0.76, 0.94);
    ped.rotation.x = 0.42;
    bodyRoot.add(ped);
  }

  // 2. Center console tunnel, shifter, cupholders + coffee cup & cognac armrest
  const consoleBase = new THREE.Mesh(boxGeo, dashMat);
  consoleBase.scale.set(0.42, 0.36, 1.72);
  consoleBase.position.set(0, 0.8, -0.06);
  bodyRoot.add(consoleBase);

  const consoleSlope = new THREE.Mesh(boxGeo, carbonMat);
  consoleSlope.scale.set(0.38, 0.1, 0.58);
  consoleSlope.position.set(0, 1.02, 0.42);
  consoleSlope.rotation.x = -0.32;
  bodyRoot.add(consoleSlope);

  // Red Start/Stop engine button + sculpted gear shifter
  const startBtn = new THREE.Mesh(cylGeo, redTrimMat);
  startBtn.scale.set(0.036, 0.025, 0.036);
  startBtn.position.set(0.11, 1.02, 0.28);
  bodyRoot.add(startBtn);

  const shiftStem = new THREE.Mesh(cylGeo, chromeMat);
  shiftStem.scale.set(0.022, 0.22, 0.022);
  shiftStem.position.set(-0.02, 1.09, 0.08);
  const shiftKnob = new THREE.Mesh(sphereGeo, leatherDarkMat);
  shiftKnob.scale.set(0.055, 0.065, 0.055);
  shiftKnob.position.set(-0.02, 1.21, 0.08);
  bodyRoot.add(shiftStem, shiftKnob);

  // Coffee cup sitting in cupholder!
  const cup = new THREE.Mesh(cylGeo, cupMat);
  cup.scale.set(0.055, 0.16, 0.055);
  cup.position.set(-0.08, 1.06, -0.2);
  const cupLid = new THREE.Mesh(cylGeo, redTrimMat);
  cupLid.scale.set(0.062, 0.03, 0.062);
  cupLid.position.set(-0.08, 1.15, -0.2);
  bodyRoot.add(cup, cupLid);

  const armrest = new THREE.Mesh(boxGeo, leatherMat);
  armrest.scale.set(0.38, 0.12, 0.68);
  armrest.position.set(0, 1.04, -0.62);
  bodyRoot.add(armrest);

  // 3. Real Rotatable 3-Spoke Flat-Bottom Sport Steering Wheel!
  const steerCol = new THREE.Mesh(cylGeo, carbonMat);
  steerCol.rotation.x = Math.PI / 2 - 0.36;
  steerCol.scale.set(0.05, 0.34, 0.05);
  steerCol.position.set(0.55, 1.25, 0.48);
  bodyRoot.add(steerCol);

  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.position.set(0.55, 1.32, 0.33);
  steeringWheelPivot.rotation.x = -0.36;

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 24), dashMat);
  steeringWheelPivot.add(rim);
  // Red motorsport 12-o'clock centering stripe!
  const topStripe = new THREE.Mesh(boxGeo, redTrimMat);
  topStripe.scale.set(0.05, 0.072, 0.068);
  topStripe.position.set(0, 0.24, 0);
  steeringWheelPivot.add(topStripe);

  const wHub = new THREE.Mesh(cylGeo, carbonMat);
  wHub.rotation.x = Math.PI / 2;
  wHub.scale.set(0.095, 0.06, 0.095);
  steeringWheelPivot.add(wHub);
  const wBadge = new THREE.Mesh(cylGeo, chromeMat);
  wBadge.rotation.x = Math.PI / 2;
  wBadge.scale.set(0.035, 0.075, 0.035);
  steeringWheelPivot.add(wBadge);

  for (const ang of [Math.PI, -0.45, 0.45]) {
    const spoke = new THREE.Mesh(boxGeo, chromeMat);
    spoke.scale.set(0.036, 0.18, 0.032);
    const sx = ang === Math.PI ? 0 : ang < 0 ? -0.11 : 0.11;
    const sy = ang === Math.PI ? -0.11 : 0.01;
    spoke.position.set(sx, sy, 0);
    spoke.rotation.z = ang === Math.PI ? 0 : ang < 0 ? Math.PI / 2.2 : -Math.PI / 2.2;
    steeringWheelPivot.add(spoke);
  }
  bodyRoot.add(steeringWheelPivot);

  // 4. Sculpted Cognac-Leather Sports Bucket Seats (2 front + 2 rear!)
  function addSeat(x, z, scale = 1.0) {
    const sGroup = new THREE.Group();
    sGroup.position.set(x, 0.64, z);
    sGroup.scale.setScalar(scale);

    // Base cushion + side thigh bolsters
    const cushion = new THREE.Mesh(boxGeo, leatherMat);
    cushion.scale.set(0.56, 0.16, 0.56);
    cushion.position.set(0, 0.14, 0.14);
    sGroup.add(cushion);
    for (const bx of [-0.27, 0.27]) {
      const b = new THREE.Mesh(boxGeo, leatherDarkMat);
      b.scale.set(0.11, 0.22, 0.54);
      b.position.set(bx, 0.19, 0.14);
      sGroup.add(b);
    }

    // Reclined contoured backrest + torso bolsters + headrest
    const back = new THREE.Group();
    back.position.set(0, 0.18, -0.12);
    back.rotation.x = -0.22;
    const spine = new THREE.Mesh(boxGeo, leatherMat);
    spine.scale.set(0.52, 0.78, 0.14);
    spine.position.set(0, 0.39, 0);
    back.add(spine);
    const stripe = new THREE.Mesh(boxGeo, redTrimMat);
    stripe.scale.set(0.08, 0.72, 0.155);
    stripe.position.set(0, 0.39, 0.005);
    back.add(stripe);
    for (const bx of [-0.25, 0.25]) {
      const tb = new THREE.Mesh(boxGeo, leatherDarkMat);
      tb.scale.set(0.12, 0.64, 0.18);
      tb.position.set(bx, 0.34, 0.04);
      back.add(tb);
    }
    for (const px of [-0.1, 0.1]) {
      const post = new THREE.Mesh(cylGeo, chromeMat);
      post.scale.set(0.02, 0.14, 0.02);
      post.position.set(px, 0.84, 0);
      back.add(post);
    }
    const headrest = new THREE.Mesh(boxGeo, leatherMat);
    headrest.scale.set(0.32, 0.22, 0.14);
    headrest.position.set(0, 0.96, 0.01);
    back.add(headrest);

    sGroup.add(back);
    bodyRoot.add(sGroup);
  }
  addSeat(0.55, -0.22, 1.0);   // Driver (left side)
  addSeat(-0.55, -0.22, 1.0);  // Passenger (right side)
  addSeat(0.5, -1.04, 0.86);   // Rear left
  addSeat(-0.5, -1.04, 0.86);  // Rear right

  // Rear parcel shelf behind seats
  const parcel = new THREE.Mesh(boxGeo, carpetMat);
  parcel.scale.set(2.26, 0.08, 0.42);
  parcel.position.set(0, 1.38, -1.32);
  bodyRoot.add(parcel);

  // 5. Visible Seated Driver Avatar inside the driver's seat (+X = 0.55)!
  const driverGroup = new THREE.Group();
  driverGroup.position.set(0.55, 0.82, -0.2);
  const dSkin = new THREE.MeshStandardMaterial({ color: 0xebb991, roughness: 0.66 });
  const dJacket = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.58 });
  const dHair = new THREE.MeshStandardMaterial({ color: 0x211812, roughness: 0.78 });
  const dEye = new THREE.MeshBasicMaterial({ color: 0x1c1917 });
  const dJeans = new THREE.MeshStandardMaterial({ color: 0x284366, roughness: 0.85 });

  // Seated legs reaching forward toward pedals
  for (const lx of [-0.12, 0.12]) {
    const thigh = new THREE.Mesh(capsuleLimbGeo, dJeans);
    thigh.scale.set(0.76, 0.72, 0.76);
    thigh.rotation.x = Math.PI / 2 - 0.15;
    thigh.position.set(lx, 0.1, 0.28);
    driverGroup.add(thigh);
  }
  const dTorso = new THREE.Mesh(capsuleTorsoGeo, dJacket);
  dTorso.scale.set(0.82, 0.72, 0.62);
  dTorso.position.set(0, 0.44, -0.02);
  dTorso.rotation.x = -0.14;
  driverGroup.add(dTorso);
  const dNeck = new THREE.Mesh(cylGeo, dSkin);
  dNeck.scale.set(0.09, 0.14, 0.09);
  dNeck.position.set(0, 0.8, -0.06);
  driverGroup.add(dNeck);
  const dHead = new THREE.Mesh(sphereGeo, dSkin);
  dHead.scale.set(0.22, 0.25, 0.23);
  dHead.position.set(0, 1.02, -0.04);
  driverGroup.add(dHead);
  const dHairCrown = new THREE.Mesh(sphereGeo, dHair);
  dHairCrown.scale.set(0.24, 0.17, 0.24);
  dHairCrown.position.set(0, 1.14, -0.07);
  driverGroup.add(dHairCrown);
  for (const ex of [-0.07, 0.07]) {
    const eye = new THREE.Mesh(sphereGeo, dEye);
    eye.scale.setScalar(0.026);
    eye.position.set(ex, 1.04, 0.175);
    driverGroup.add(eye);
  }
  // Arms reaching right onto the steering wheel rim!
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(capsuleArmGeo, dJacket);
    arm.scale.set(0.7, 0.78, 0.7);
    arm.position.set(side * 0.24, 0.54, 0.22);
    arm.rotation.x = Math.PI / 2 - 0.18;
    arm.rotation.z = side * 0.22;
    driverGroup.add(arm);
    const hand = new THREE.Mesh(sphereGeo, dSkin);
    hand.scale.set(0.065, 0.065, 0.065);
    hand.position.set(side * 0.2, 0.52, 0.48);
    driverGroup.add(hand);
  }
  bodyRoot.add(driverGroup);

  // --- STRUCTURAL GREENHOUSE PILLARS, ROOF FRAME & CRYSTAL-CLEAR GLASS ---
  const roofY = 2.28;
  // Thin sculpted A/B/C pillars
  for (const sx of [-1, 1]) {
    addPillarSegment(bodyRoot, [sx * 1.24, 1.4, 1.12], [sx * 1.06, roofY, 0.34], 0.1, bodyMat);
    addPillarSegment(bodyRoot, [sx * 1.23, 1.38, -0.44], [sx * 1.06, roofY, -0.44], 0.095, carbonMat);
    addPillarSegment(bodyRoot, [sx * 1.21, 1.46, -1.68], [sx * 1.06, roofY - 0.03, -0.96], 0.16, bodyMat);
    // Longitudinal curved roof side rail
    addPillarSegment(bodyRoot, [sx * 1.06, roofY, 0.34], [sx * 1.06, roofY - 0.03, -0.96], 0.11, bodyMat);
  }
  // Front & rear roof header crossbars
  const frontHeader = new THREE.Mesh(boxGeo, bodyMat);
  frontHeader.scale.set(2.22, 0.1, 0.18);
  frontHeader.position.set(0, roofY, 0.34);
  frontHeader.castShadow = true;
  bodyRoot.add(frontHeader);

  const rearHeader = new THREE.Mesh(boxGeo, bodyMat);
  rearHeader.scale.set(2.22, 0.1, 0.24);
  rearHeader.position.set(0, roofY - 0.03, -0.96);
  rearHeader.castShadow = true;
  bodyRoot.add(rearHeader);

  // Interior hanging rearview mirror + sun visors
  const rvStem = new THREE.Mesh(boxGeo, carbonMat);
  rvStem.scale.set(0.035, 0.12, 0.035);
  rvStem.position.set(0, roofY - 0.1, 0.38);
  const rvMirror = new THREE.Mesh(boxGeo, dashMat);
  rvMirror.scale.set(0.36, 0.09, 0.04);
  rvMirror.position.set(0, roofY - 0.17, 0.37);
  bodyRoot.add(rvStem, rvMirror);

  // Shark-fin roof antenna mounted cleanly on rear header
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 4), carbonMat);
  fin.scale.set(0.5, 1, 1.4);
  fin.position.set(0, roofY + 0.13, -0.98);
  bodyRoot.add(fin);

  // Panoramic crystal-clear glass sunroof (daylight floods straight into cabin!)
  const sunRoof = new THREE.Mesh(new THREE.PlaneGeometry(2.02, 1.24), roofGlassMat);
  sunRoof.rotation.x = -Math.PI / 2;
  sunRoof.position.set(0, roofY + 0.02, -0.31);
  sunRoof.renderOrder = 5;
  bodyRoot.add(sunRoof);

  // Clear raked front windshield
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.2), glassMat);
  windshield.position.set(0, 1.84, 0.74);
  windshield.rotation.x = -0.82;
  windshield.renderOrder = 5;
  bodyRoot.add(windshield);

  // Clear raked rear fastback glass
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.08), glassMat);
  rearGlass.position.set(0, 1.86, -1.32);
  rearGlass.rotation.x = 0.72;
  rearGlass.renderOrder = 5;
  bodyRoot.add(rearGlass);

  // Slightly lowered crystal-clear side windows (see right inside from either side!)
  for (const sx of [-1.22, 1.22]) {
    const sw = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 0.42), glassMat);
    sw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    sw.position.set(sx, 1.62, 0.14);
    sw.renderOrder = 5;
    bodyRoot.add(sw);
    const rsw = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.62), glassMat);
    rsw.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    rsw.position.set(sx - Math.sign(sx) * 0.05, 1.76, -0.96);
    rsw.renderOrder = 5;
    bodyRoot.add(rsw);
  }

  // --- AERO BODY KIT, LIGHTS, EXHAUSTS, LICENSE PLATES ---
  const skirt = new THREE.Mesh(boxGeo, carbonMat);
  skirt.scale.set(2.82, 0.16, 4.1);
  skirt.position.set(0, 0.48, 0);
  bodyRoot.add(skirt);

  const splitter = new THREE.Mesh(boxGeo, carbonMat);
  splitter.scale.set(2.68, 0.12, 0.52);
  splitter.position.set(0, 0.46, 2.86);
  bodyRoot.add(splitter);

  const diffuser = new THREE.Mesh(boxGeo, carbonMat);
  diffuser.scale.set(2.62, 0.3, 0.38);
  diffuser.position.set(0, 0.6, -2.84);
  bodyRoot.add(diffuser);

  const nitroFlames = [];
  const nitroOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff7b1a,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const nitroCoreMat = new THREE.MeshBasicMaterial({
    color: 0x38e4ff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (const sx of [-0.72, 0.72]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx, 0.58, -3.02);
    bodyRoot.add(pipe);

    // Twin glowing afterburner flame cones (hidden until Shift/Boost active!)
    const fGroup = new THREE.Group();
    fGroup.position.set(sx, 0.58, -3.2);
    fGroup.visible = false;
    const outerCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.95, 10), nitroOuterMat);
    outerCone.rotation.x = -Math.PI / 2;
    outerCone.position.z = -0.45;
    const innerCone = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.58, 8), nitroCoreMat);
    innerCone.rotation.x = -Math.PI / 2;
    innerCone.position.z = -0.28;
    fGroup.add(outerCone, innerCone);
    bodyRoot.add(fGroup);
    nitroFlames.push(fGroup);
  }

  for (const [wx, wz] of [[-1.32, 1.8], [1.32, 1.8], [-1.32, -1.8], [1.32, -1.8]]) {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.42, 14), carbonMat);
    arch.rotation.z = Math.PI / 2;
    arch.position.set(wx, 0.58, wz);
    bodyRoot.add(arch);
  }

  const wing = new THREE.Mesh(boxGeo, carbonMat);
  wing.scale.set(2.48, 0.1, 0.44);
  wing.position.set(0, 1.82, -2.56);
  wing.rotation.x = -0.1;
  wing.castShadow = true;
  bodyRoot.add(wing);
  for (const sx of [-0.88, 0.88]) {
    const strut = new THREE.Mesh(boxGeo, carbonMat);
    strut.scale.set(0.1, 0.28, 0.22);
    strut.position.set(sx, 1.66, -2.52);
    bodyRoot.add(strut);
  }

  const grille = new THREE.Mesh(boxGeo, carbonMat);
  grille.scale.set(1.38, 0.42, 0.16);
  grille.position.set(0, 0.86, 2.94);
  bodyRoot.add(grille);
  const badge = new THREE.Mesh(cylGeo, chromeMat);
  badge.rotation.x = Math.PI / 2;
  badge.scale.set(0.12, 0.08, 0.12);
  badge.position.set(0, 0.9, 3.01);
  bodyRoot.add(badge);

  // Headlight volumetric beam gradient (ultra-fast AdditiveBlending sprite/plane — zero SpotLight cost!)
  const beamTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0.0, 'rgba(255, 248, 210, 0.58)');
    g.addColorStop(0.35, 'rgba(255, 244, 195, 0.28)');
    g.addColorStop(0.75, 'rgba(255, 240, 180, 0.08)');
    g.addColorStop(1.0, 'rgba(255, 240, 180, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(46, 256);
    ctx.lineTo(82, 256);
    ctx.lineTo(126, 0);
    ctx.lineTo(2, 0);
    ctx.closePath();
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  })();
  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const hlCovers = [];
  const hlBeams = [];

  for (const sx of [-1, 1]) {
    const intake = new THREE.Mesh(boxGeo, carbonMat);
    intake.scale.set(0.52, 0.26, 0.16);
    intake.position.set(sx * 0.98, 0.72, 2.9);
    bodyRoot.add(intake);

    // Sculpted recessed LED projector housing + lens
    const hl = new THREE.Mesh(boxGeo, headMat);
    hl.scale.set(0.62, 0.16, 0.18);
    hl.position.set(sx * 0.96, 1.15, 2.86);
    hl.rotation.z = sx * -0.12;
    bodyRoot.add(hl);

    // Hinged retractable body-color headlight cover that draws smoothly DOWN over the lens!
    const coverPivot = new THREE.Group();
    coverPivot.position.set(sx * 0.96, 1.24, 2.86);
    coverPivot.rotation.z = sx * -0.12;
    const cover = new THREE.Mesh(boxGeo, bodyMat);
    cover.scale.set(0.66, 0.19, 0.22);
    cover.position.set(0, -0.09, 0.02);
    coverPivot.add(cover);
    bodyRoot.add(coverPivot);
    hlCovers.push(coverPivot);

    // Soft additive road light beam plane fanning ahead (+Z) from lens onto asphalt
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 10.5), beamMat);
    beam.rotation.x = Math.PI / 2 + 0.025;
    beam.position.set(sx * 0.96, 0.44, 7.4);
    bodyRoot.add(beam);
    hlBeams.push(beam);
  }

  let headlightMode = 'low'; // 'low' | 'off' | 'high'
  let coverAnim = 1.0; // 1 = open, 0 = drawn down closed
  function applyHeadlightVisuals(dt = 0) {
    const targetOpen = headlightMode === 'off' ? 0 : 1;
    if (dt > 0) {
      coverAnim += (targetOpen - coverAnim) * Math.min(1, dt * 8.5);
    } else {
      coverAnim = targetOpen;
    }
    // Pivot smoothly up (-1.35 rad) when open, down flush (0 rad) when closed!
    for (const pv of hlCovers) {
      pv.rotation.x = -coverAnim * 1.35;
    }
    const isHigh = headlightMode === 'high';
    const isLit = coverAnim > 0.05;
    headMat.emissiveIntensity = isLit ? coverAnim * (isHigh ? 1.15 : 0.65) : 0.02;
    headMat.color.setHex(headlightMode === 'off' && coverAnim < 0.2 ? 0x64748b : 0xfefce8);
    beamMat.opacity = coverAnim * (isHigh ? 0.72 : 0.36);
    for (const bm of hlBeams) {
      bm.visible = isLit;
      bm.scale.set(isHigh ? 1.28 : 0.92, isHigh ? 1.55 : 0.88, 1);
      bm.position.z = isHigh ? 11.0 : 7.4;
      bm.position.y = isHigh ? 0.56 : 0.44;
    }
  }
  applyHeadlightVisuals(0);

  const tailBar = new THREE.Mesh(boxGeo, tailMat);
  tailBar.scale.set(2.42, 0.14, 0.14);
  tailBar.position.set(0, 1.24, -2.96);
  bodyRoot.add(tailBar);

  const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTexture('YT-HOUSE') });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), plateMat);
  rearPlate.position.set(0, 0.96, -3.0);
  rearPlate.rotation.y = Math.PI;
  const frontPlate = rearPlate.clone();
  frontPlate.position.set(0, 0.64, 3.03);
  frontPlate.rotation.y = 0;
  bodyRoot.add(rearPlate, frontPlate);

  // --- Detailed 5-Spoke Alloy Wheels + Red Brake Calipers + Steering Pivots ---
  const wheelCoords = [
    { x: -1.44, y: 0.56, z: 1.8, front: true },
    { x: 1.44, y: 0.56, z: 1.8, front: true },
    { x: -1.44, y: 0.56, z: -1.8, front: false },
    { x: 1.44, y: 0.56, z: -1.8, front: false },
  ];
  const wheels = [];
  const frontPivots = [];
  const tireGeo = new THREE.CylinderGeometry(0.56, 0.56, 0.44, 18);
  const rimGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.46, 16);

  for (const wc of wheelCoords) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wc.x, wc.y, wc.z);

    const cal = new THREE.Mesh(boxGeo, caliperMat);
    cal.scale.set(0.28, 0.24, 0.16);
    cal.position.set(Math.sign(wc.x) * -0.04, 0.1, -0.22);
    steerPivot.add(cal);

    const wheelSpin = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, carbonMat);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wheelSpin.add(tire, rim, hub);

    const faceX = Math.sign(wc.x) * 0.22;
    for (let s = 0; s < 5; s++) {
      const a = (s / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(boxGeo, chromeMat);
      spoke.scale.set(0.05, 0.34, 0.08);
      spoke.position.set(faceX, Math.cos(a) * 0.16, Math.sin(a) * 0.16);
      spoke.rotation.x = a;
      wheelSpin.add(spoke);
    }
    const outerLip = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 6, 18), chromeMat);
    outerLip.rotation.y = Math.PI / 2;
    outerLip.position.x = faceX;
    wheelSpin.add(outerLip);

    steerPivot.add(wheelSpin);
    group.add(steerPivot);
    wheels.push(wheelSpin);
    if (wc.front) frontPivots.push(steerPivot);
  }

  return {
    group,
    chassisRoll,
    bodyMat,
    headMat,
    wheels,
    frontPivots,
    driverGroup,
    steeringWheelPivot,
    setColor(hex) {
      bodyMat.color.setHex(hex);
    },
    setDriverVisible(vis) {
      driverGroup.visible = Boolean(vis);
    },
    setSteerAngle(rad) {
      for (const p of frontPivots) p.rotation.y = rad;
      steeringWheelPivot.rotation.z = -rad * 2.8;
    },
    setSuspension(rollRad = 0, pitchRad = 0) {
      chassisRoll.rotation.z = rollRad;
      chassisRoll.rotation.x = pitchRad;
    },
    setNitro(active, elapsed = 0) {
      for (let i = 0; i < nitroFlames.length; i++) {
        const fg = nitroFlames[i];
        fg.visible = Boolean(active);
        if (active) {
          const flick = 0.78 + Math.sin(elapsed * 42 + i * 2.1) * 0.34;
          fg.scale.set(0.9 + flick * 0.18, 0.9 + flick * 0.18, flick * 1.25);
        }
      }
    },
    setHeadlightMode(nextMode) {
      headlightMode = nextMode === 'off' || nextMode === 'high' ? nextMode : 'low';
    },
    getHeadlightMode() {
      return headlightMode;
    },
    updateLights(dt) {
      applyHeadlightVisuals(dt);
    },
  };
}

// ============================================================================
// SLEEK HELICOPTER
// ============================================================================
export function createHelicopter() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.32, metalness: 0.2, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, flatShading: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7fd4f0, roughness: 0.12, metalness: 0.45, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x22272f, roughness: 0.72 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe48f, emissiveIntensity: 0.4 });

  const cabin = new THREE.Mesh(boxGeo, bodyMat);
  cabin.scale.set(3.2, 2.4, 5.2);
  cabin.castShadow = true;
  group.add(cabin);

  const nose = new THREE.Mesh(boxGeo, glassMat);
  nose.scale.set(2.75, 1.65, 2.1);
  nose.position.set(0, 0.08, 2.35);
  group.add(nose);

  const searchLight = new THREE.Mesh(icosaGeo, lightMat);
  searchLight.scale.setScalar(0.36);
  searchLight.position.set(0, -1.05, 3.05);
  group.add(searchLight);

  const stripe = new THREE.Mesh(boxGeo, whiteMat);
  stripe.scale.set(3.32, 0.44, 5.0);
  stripe.position.set(0, -0.32, -0.1);
  group.add(stripe);

  const tail = new THREE.Mesh(boxGeo, bodyMat);
  tail.scale.set(0.85, 0.9, 5.6);
  tail.position.set(0, 0.42, -5.0);
  tail.castShadow = true;
  group.add(tail);

  const stab = new THREE.Mesh(boxGeo, whiteMat);
  stab.scale.set(3.2, 0.18, 0.9);
  stab.position.set(0, 0.48, -6.2);
  group.add(stab);

  const fin = new THREE.Mesh(boxGeo, whiteMat);
  fin.scale.set(0.34, 2.3, 1.35);
  fin.position.set(0, 1.2, -7.5);
  group.add(fin);

  for (const sx of [-1.5, 1.5]) {
    const skid = new THREE.Mesh(boxGeo, darkMat);
    skid.scale.set(0.28, 0.24, 5.8);
    skid.position.set(sx, -1.85, 0.2);
    group.add(skid);
    for (const sz of [-1.25, 1.25]) {
      const leg = new THREE.Mesh(boxGeo, darkMat);
      leg.scale.set(0.18, 0.85, 0.22);
      leg.position.set(sx, -1.4, sz);
      group.add(leg);
    }
  }

  const rotorMast = new THREE.Mesh(cylGeo, darkMat);
  rotorMast.scale.set(0.22, 0.95, 0.22);
  rotorMast.position.y = 1.55;
  group.add(rotorMast);

  const mainRotor = new THREE.Group();
  mainRotor.position.y = 2.05;
  const hub = new THREE.Mesh(cylGeo, whiteMat);
  hub.scale.set(0.6, 0.26, 0.6);
  mainRotor.add(hub);
  const b1 = new THREE.Mesh(boxGeo, darkMat);
  b1.scale.set(12.6, 0.12, 0.62);
  const b2 = new THREE.Mesh(boxGeo, darkMat);
  b2.scale.set(0.62, 0.12, 12.6);
  mainRotor.add(b1, b2);
  group.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.4, 1.45, -7.55);
  const tb = new THREE.Mesh(boxGeo, darkMat);
  tb.scale.set(0.12, 2.35, 0.28);
  tailRotor.add(tb);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}

// ============================================================================
// POOLED 3D CONFETTI & COLLISION SPARKS
// ============================================================================
export class ConfettiSystem {
  constructor(scene, maxParticles = 140) {
    this.scene = scene;
    this.maxParticles = maxParticles;
    this.particles = [];
    this.colors = [0xff4e3a, 0xffd147, 0x22c55e, 0x0ea5e9, 0x8b5cf6, 0xff6b9d, 0xffffff];
    this.matCache = this.colors.map((c) => new THREE.MeshBasicMaterial({ color: c }));
    this.sparkMatCache = new Map();
  }

  getSparkMat(color) {
    if (!this.sparkMatCache.has(color)) {
      this.sparkMatCache.set(color, new THREE.MeshBasicMaterial({ color }));
    }
    return this.sparkMatCache.get(color);
  }

  burst(x, y, z, count = 36, spread = 16) {
    const budget = Math.min(count, Math.max(0, this.maxParticles - this.particles.length));
    for (let i = 0; i < budget; i++) {
      const mat = this.matCache[i % this.matCache.length];
      const mesh = new THREE.Mesh(icosaGeo, mat);
      const s = 0.28 + Math.random() * 0.36;
      mesh.scale.set(s, s, s);
      mesh.position.set(x + (Math.random() - 0.5) * 3, y, z + (Math.random() - 0.5) * 3);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * spread;
      this.particles.push({
        mesh,
        vx: Math.cos(angle) * spd,
        vy: 8 + Math.random() * 14,
        vz: Math.sin(angle) * spd,
        life: 1.4 + Math.random() * 1.0,
        age: 0,
      });
    }
  }

  sparks(x, y, z, color = 0xffe066, count = 8) {
    const budget = Math.min(count, Math.max(0, this.maxParticles - this.particles.length));
    const mat = this.getSparkMat(color);
    for (let i = 0; i < budget; i++) {
      const mesh = new THREE.Mesh(boxGeo, mat);
      mesh.scale.setScalar(0.28 + Math.random() * 0.22);
      mesh.position.set(x, y, z);
      this.scene.add(mesh);
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 8;
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 3 + Math.random() * 6,
        vz: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.25,
        age: 0,
      });
    }
  }

  exhaust(x, y, z, color = 0xe8eef4) {
    if (this.particles.length >= this.maxParticles) return;
    if (!this.exhaustMatCache) this.exhaustMatCache = new Map();
    if (!this.exhaustMatCache.has(color)) {
      this.exhaustMatCache.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.48 }));
    }
    const mesh = new THREE.Mesh(icosaGeo, this.exhaustMatCache.get(color));
    mesh.scale.setScalar(0.32 + Math.random() * 0.16);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vx: (Math.random() - 0.5) * 1.4,
      vy: 1.8 + Math.random() * 1.2,
      vz: (Math.random() - 0.5) * 1.4,
      life: 0.55 + Math.random() * 0.25,
      age: 0,
      isSmoke: true,
    });
  }

  driftSmoke(x, y, z, vx = 0, vz = 0) {
    if (this.particles.length >= this.maxParticles) return;
    if (!this.exhaustMatCache) this.exhaustMatCache = new Map();
    const color = 0xf1f5f9;
    if (!this.exhaustMatCache.has(color)) {
      this.exhaustMatCache.set(color, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.44 }));
    }
    const mesh = new THREE.Mesh(icosaGeo, this.exhaustMatCache.get(color));
    mesh.scale.setScalar(0.46 + Math.random() * 0.24);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this.particles.push({
      mesh,
      vx: vx * 0.18 + (Math.random() - 0.5) * 2.2,
      vy: 1.6 + Math.random() * 1.5,
      vz: vz * 0.18 + (Math.random() - 0.5) * 2.2,
      life: 0.72 + Math.random() * 0.34,
      age: 0,
      isSmoke: true,
    });
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      if (p.isSmoke) {
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        const t = p.age / p.life;
        p.mesh.scale.setScalar(0.34 + t * 0.65);
        if (t > 0.72) p.mesh.scale.multiplyScalar(Math.max(0.01, (1 - t) / 0.28));
      } else {
        p.vy -= 22 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.mesh.rotation.x += 5 * dt;
        p.mesh.rotation.y += 4 * dt;
        const fade = Math.max(0.01, 1 - p.age / p.life);
        p.mesh.scale.setScalar(fade * 0.55);
      }
    }
  }

  dispose() {
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles = [];
    for (const m of this.matCache) m.dispose();
    for (const m of this.sparkMatCache.values()) m.dispose();
    if (this.exhaustMatCache) {
      for (const m of this.exhaustMatCache.values()) m.dispose();
    }
  }
}

// ============================================================================
// RING-BUFFERED TIRE SKIDMARK SYSTEM (1 InstancedMesh draw call, zero GC!)
// ============================================================================
export class SkidmarkSystem {
  constructor(scene, maxMarks = 180) {
    this.scene = scene;
    this.maxMarks = maxMarks;
    this.cursor = 0;
    const geo = new THREE.PlaneGeometry(0.46, 1.35);
    geo.rotateX(-Math.PI / 2);
    this.mat = new THREE.MeshBasicMaterial({
      color: 0x11151a,
      transparent: true,
      opacity: 0.54,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    this.inst = new THREE.InstancedMesh(geo, this.mat, maxMarks);
    this.inst.frustumCulled = false;
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < maxMarks; i++) this.inst.setMatrixAt(i, this.zero);
    this.inst.instanceMatrix.needsUpdate = true;
    this.dummy = new THREE.Object3D();
    this.scene.add(this.inst);
  }

  addMark(x, y, z, yaw, len = 1.35) {
    this.dummy.position.set(x, y + 0.035, z);
    this.dummy.rotation.set(0, yaw, 0);
    this.dummy.scale.set(1, 1, Math.max(0.6, len / 1.35));
    this.dummy.updateMatrix();
    this.inst.setMatrixAt(this.cursor, this.dummy.matrix);
    this.cursor = (this.cursor + 1) % this.maxMarks;
    this.inst.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.scene.remove(this.inst);
    this.inst.geometry.dispose();
    this.mat.dispose();
  }
}
