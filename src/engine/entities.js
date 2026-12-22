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
// SCULPTED AERODYNAMIC SPORTS SEDAN / COUPE (faces +Z, tires touch y = 0)
// ============================================================================
function createCarBodyShape() {
  const s = new THREE.Shape();
  // Drawn in (z, y) side silhouette plane: front = +2.9, rear = -2.9
  s.moveTo(-2.85, 0.56);
  s.lineTo(-2.95, 0.85);   // rear diffuser lip
  s.lineTo(-2.88, 1.38);   // rear bumper curve
  s.lineTo(-2.55, 1.48);   // rear deck / trunk
  s.lineTo(-1.72, 1.54);
  s.lineTo(-1.12, 2.24);   // fastback rear window slope
  s.lineTo(0.22, 2.34);    // curved sleek roof crown
  s.lineTo(1.22, 1.58);    // raked windshield angle
  s.lineTo(2.45, 1.34);    // sporty sloped hood
  s.lineTo(2.92, 1.05);    // aerodynamic front nose
  s.lineTo(2.95, 0.62);    // front splitter
  s.lineTo(2.72, 0.48);
  s.lineTo(-2.72, 0.48);
  s.closePath();
  return s;
}

export function createDrivableCar() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xff2842,
    roughness: 0.24,
    metalness: 0.48,
  });
  const carbonMat = new THREE.MeshStandardMaterial({ color: 0x191f26, roughness: 0.6, metalness: 0.3 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1b3042,
    roughness: 0.08,
    metalness: 0.78,
    transparent: true,
    opacity: 0.84,
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xeaf1f8, roughness: 0.16, metalness: 0.9 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171a1f, roughness: 0.92 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35, metalness: 0.3 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.88 });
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

  // Beveled ExtrudeGeometry aerodynamic chassis shell
  const bodyShape = createCarBodyShape();
  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 2.52,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  // Rotate profile from XY (shape X = Z, shape Y = Y) so nose faces +Z cleanly!
  bodyGeo.translate(0, 0, -1.26);
  bodyGeo.rotateY(-Math.PI / 2);
  const chassis = new THREE.Mesh(bodyGeo, bodyMat);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Lower dark carbon aero side skirts & front splitter & rear diffuser
  const skirt = new THREE.Mesh(boxGeo, carbonMat);
  skirt.scale.set(2.82, 0.16, 4.1);
  skirt.position.set(0, 0.48, 0);
  group.add(skirt);

  const splitter = new THREE.Mesh(boxGeo, carbonMat);
  splitter.scale.set(2.68, 0.12, 0.52);
  splitter.position.set(0, 0.46, 2.86);
  group.add(splitter);

  const diffuser = new THREE.Mesh(boxGeo, carbonMat);
  diffuser.scale.set(2.62, 0.3, 0.38);
  diffuser.position.set(0, 0.6, -2.84);
  group.add(diffuser);

  // Twin gleaming chrome exhaust tips!
  for (const sx of [-0.72, 0.72]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 12), chromeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(sx, 0.58, -3.02);
    group.add(pipe);
  }

  // Dark recessed wheel-well arches so tires look inset & authentic
  for (const [wx, wz] of [[-1.32, 1.8], [1.32, 1.8], [-1.32, -1.8], [1.32, -1.8]]) {
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.42, 14), carbonMat);
    arch.rotation.z = Math.PI / 2;
    arch.position.set(wx, 0.58, wz);
    group.add(arch);
  }

  // Subtle tinted greenhouse glass panels (windshield, rear glass, side windows)
  const windshield = new THREE.Mesh(boxGeo, glassMat);
  windshield.scale.set(2.26, 0.08, 1.24);
  windshield.position.set(0, 1.98, 0.72);
  windshield.rotation.x = 0.68;
  group.add(windshield);

  const rearGlass = new THREE.Mesh(boxGeo, glassMat);
  rearGlass.scale.set(2.18, 0.08, 1.05);
  rearGlass.position.set(0, 1.92, -1.42);
  rearGlass.rotation.x = -0.82;
  group.add(rearGlass);

  for (const sx of [-1.29, 1.29]) {
    const sideGlass = new THREE.Mesh(boxGeo, glassMat);
    sideGlass.scale.set(0.08, 0.54, 1.82);
    sideGlass.position.set(sx, 1.92, -0.34);
    group.add(sideGlass);
    // B-pillar divider + door handle
    const bp = new THREE.Mesh(boxGeo, carbonMat);
    bp.scale.set(0.1, 0.58, 0.14);
    bp.position.set(sx, 1.92, -0.45);
    group.add(bp);
    const handle = new THREE.Mesh(boxGeo, chromeMat);
    handle.scale.set(0.08, 0.07, 0.34);
    handle.position.set(sx + Math.sign(sx) * 0.1, 1.28, -0.2);
    group.add(handle);
    // Aerodynamic wing mirror on stalk
    const mir = new THREE.Mesh(sphereGeo, bodyMat);
    mir.scale.set(0.24, 0.12, 0.15);
    mir.position.set(sx + Math.sign(sx) * 0.25, 1.56, 0.76);
    group.add(mir);
  }

  // Cabin interior headrests faintly visible through windshield
  for (const sx of [-0.52, 0.52]) {
    const seat = new THREE.Mesh(boxGeo, interiorMat);
    seat.scale.set(0.45, 0.34, 0.18);
    seat.position.set(sx, 1.85, -0.5);
    group.add(seat);
  }

  // Shark-fin roof antenna
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), carbonMat);
  fin.scale.set(0.5, 1, 1.4);
  fin.position.set(0, 2.52, -0.82);
  group.add(fin);

  // Sporty rear wing spoiler on twin struts
  const wing = new THREE.Mesh(boxGeo, carbonMat);
  wing.scale.set(2.48, 0.1, 0.44);
  wing.position.set(0, 1.82, -2.56);
  wing.rotation.x = -0.1;
  wing.castShadow = true;
  group.add(wing);
  for (const sx of [-0.88, 0.88]) {
    const strut = new THREE.Mesh(boxGeo, carbonMat);
    strut.scale.set(0.1, 0.28, 0.22);
    strut.position.set(sx, 1.66, -2.52);
    group.add(strut);
  }

  // Front fascia: sculpted grille, emblem, intakes & sleek LED headlights
  const grille = new THREE.Mesh(boxGeo, carbonMat);
  grille.scale.set(1.38, 0.42, 0.16);
  grille.position.set(0, 0.86, 2.94);
  group.add(grille);
  const badge = new THREE.Mesh(cylGeo, chromeMat);
  badge.rotation.x = Math.PI / 2;
  badge.scale.set(0.12, 0.08, 0.12);
  badge.position.set(0, 0.9, 3.01);
  group.add(badge);

  for (const sx of [-1, 1]) {
    const intake = new THREE.Mesh(boxGeo, carbonMat);
    intake.scale.set(0.52, 0.26, 0.16);
    intake.position.set(sx * 0.98, 0.72, 2.9);
    group.add(intake);

    const hl = new THREE.Mesh(boxGeo, headMat);
    hl.scale.set(0.62, 0.16, 0.18);
    hl.position.set(sx * 0.96, 1.15, 2.86);
    hl.rotation.z = sx * -0.12;
    group.add(hl);
  }

  // Full-width glowing LED rear taillight bar + crisp "YT-HOUSE" license plate!
  const tailBar = new THREE.Mesh(boxGeo, tailMat);
  tailBar.scale.set(2.42, 0.14, 0.14);
  tailBar.position.set(0, 1.24, -2.96);
  group.add(tailBar);

  const plateMat = new THREE.MeshBasicMaterial({ map: makePlateTexture('YT-HOUSE') });
  const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.24), plateMat);
  rearPlate.position.set(0, 0.96, -3.0);
  rearPlate.rotation.y = Math.PI;
  const frontPlate = rearPlate.clone();
  frontPlate.position.set(0, 0.64, 3.03);
  frontPlate.rotation.y = 0;
  group.add(rearPlate, frontPlate);

  // --- Detailed 5-Spoke Alloy Wheels + Red Brake Calipers + Front Steering Pivots! ---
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

    // Fixed red brake caliper inside the wheel arch (doesn't spin!)
    const cal = new THREE.Mesh(boxGeo, caliperMat);
    cal.scale.set(0.28, 0.24, 0.16);
    cal.position.set(Math.sign(wc.x) * -0.04, 0.1, -0.22);
    steerPivot.add(cal);

    // Spinning wheel group
    const wheelSpin = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, carbonMat);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5, 10), chromeMat);
    hub.rotation.z = Math.PI / 2;
    wheelSpin.add(tire, rim, hub);

    // 5 crisp brushed silver alloy spokes on outer face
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
    bodyMat,
    headMat,
    wheels,
    frontPivots,
    setColor(hex) {
      bodyMat.color.setHex(hex);
    },
    setSteerAngle(rad) {
      for (const p of frontPivots) p.rotation.y = rad;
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

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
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

  dispose() {
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.particles = [];
    for (const m of this.matCache) m.dispose();
    for (const m of this.sparkMatCache.values()) m.dispose();
  }
}
