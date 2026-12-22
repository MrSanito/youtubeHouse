// Upgraded low-poly interactive player avatar (properly pivoted shoulder/hip limbs!),
// sculpted retro-sport city car with bumpers/grille/mirrors/alloy wheels/spoiler,
// sleek helicopter with stabilizers & searchlight, and 3D confetti / dust / spark FX.

import * as THREE from 'three';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);

export function createPlayerAvatar() {
  const group = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0xff4e3a, roughness: 0.6, flatShading: true });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c794, roughness: 0.78, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x243447, roughness: 0.85, flatShading: true });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.65 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.9, flatShading: true });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, flatShading: true });

  // Torso + collar + backpack
  const torso = new THREE.Mesh(boxGeo, jacketMat);
  torso.scale.set(0.88, 1.02, 0.52);
  torso.position.y = 1.48;
  torso.castShadow = true;
  group.add(torso);

  const pack = new THREE.Mesh(boxGeo, packMat);
  pack.scale.set(0.62, 0.74, 0.3);
  pack.position.set(0, 1.5, -0.36);
  group.add(pack);

  // Head + hair + eyes + cap brim facing +Z
  const head = new THREE.Mesh(boxGeo, skinMat);
  head.scale.set(0.68, 0.68, 0.68);
  head.position.y = 2.38;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(boxGeo, hairMat);
  hair.scale.set(0.74, 0.26, 0.72);
  hair.position.set(0, 2.72, -0.03);
  group.add(hair);

  const capBrim = new THREE.Mesh(boxGeo, jacketMat);
  capBrim.scale.set(0.72, 0.08, 0.36);
  capBrim.position.set(0, 2.66, 0.38);
  group.add(capBrim);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const sx of [-0.15, 0.15]) {
    const eye = new THREE.Mesh(boxGeo, eyeMat);
    eye.scale.set(0.11, 0.12, 0.08);
    eye.position.set(sx, 2.4, 0.34);
    group.add(eye);
  }

  // Properly pivoted legs from hip joints!
  const legL = new THREE.Group();
  legL.position.set(-0.22, 0.96, 0);
  const legMeshL = new THREE.Mesh(boxGeo, pantsMat);
  legMeshL.scale.set(0.32, 0.78, 0.34);
  legMeshL.position.y = -0.39;
  legMeshL.castShadow = true;
  const shoeL = new THREE.Mesh(boxGeo, shoeMat);
  shoeL.scale.set(0.34, 0.2, 0.48);
  shoeL.position.set(0, -0.84, 0.07);
  legL.add(legMeshL, shoeL);

  const legR = legL.clone();
  legR.position.x = 0.22;
  group.add(legL, legR);

  // Properly pivoted arms from shoulder joints!
  const armL = new THREE.Group();
  armL.position.set(-0.6, 1.9, 0);
  const armMeshL = new THREE.Mesh(boxGeo, jacketMat);
  armMeshL.scale.set(0.28, 0.72, 0.3);
  armMeshL.position.y = -0.36;
  const handL = new THREE.Mesh(boxGeo, skinMat);
  handL.scale.set(0.22, 0.2, 0.22);
  handL.position.y = -0.78;
  armL.add(armMeshL, handL);

  const armR = armL.clone();
  armR.position.x = 0.6;
  group.add(armL, armR);

  return { group, legL, legR, armL, armR };
}

export function createDrivableCar() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff2d46, roughness: 0.32, metalness: 0.22, flatShading: true });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.7, flatShading: true });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6edf5, roughness: 0.2, metalness: 0.85 });
  const cabinGlassMat = new THREE.MeshStandardMaterial({ color: 0x8cd0e3, roughness: 0.12, metalness: 0.45, flatShading: true });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x191d22, roughness: 0.9, flatShading: true });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfff8d6, emissive: 0xffe48f, emissiveIntensity: 0.3 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff1e1e, emissiveIntensity: 0.4 });

  // Sculpted lower body + sloped hood & rear deck
  const mainBody = new THREE.Mesh(boxGeo, bodyMat);
  mainBody.scale.set(2.96, 1.02, 5.8);
  mainBody.position.y = 0.98;
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  const hood = new THREE.Mesh(boxGeo, bodyMat);
  hood.scale.set(2.7, 0.28, 1.8);
  hood.position.set(0, 1.54, 1.85);
  hood.rotation.x = 0.08;
  group.add(hood);

  // Dark underside rocker skirt & front/rear chrome bumpers
  const bumperF = new THREE.Mesh(boxGeo, chromeMat);
  bumperF.scale.set(3.08, 0.28, 0.35);
  bumperF.position.set(0, 0.62, 2.95);
  const bumperR = bumperF.clone();
  bumperR.position.z = -2.95;
  group.add(bumperF, bumperR);

  // Front grille
  const grille = new THREE.Mesh(boxGeo, trimMat);
  grille.scale.set(1.25, 0.42, 0.16);
  grille.position.set(0, 1.02, 2.92);
  group.add(grille);

  // Glass greenhouse cabin + A/C pillars + sleek roof
  const glass = new THREE.Mesh(boxGeo, cabinGlassMat);
  glass.scale.set(2.5, 0.92, 2.95);
  glass.position.set(0, 1.92, -0.25);
  group.add(glass);

  const roof = new THREE.Mesh(boxGeo, bodyMat);
  roof.scale.set(2.54, 0.2, 2.65);
  roof.position.set(0, 2.44, -0.32);
  roof.castShadow = true;
  group.add(roof);

  // Sporty rear spoiler
  const spoiler = new THREE.Mesh(boxGeo, trimMat);
  spoiler.scale.set(2.6, 0.14, 0.48);
  spoiler.position.set(0, 1.72, -2.62);
  group.add(spoiler);
  for (const sx of [-0.95, 0.95]) {
    const leg = new THREE.Mesh(boxGeo, trimMat);
    leg.scale.set(0.14, 0.3, 0.18);
    leg.position.set(sx, 1.56, -2.6);
    group.add(leg);
  }

  // Side mirrors
  for (const sx of [-1.52, 1.52]) {
    const mir = new THREE.Mesh(boxGeo, bodyMat);
    mir.scale.set(0.32, 0.22, 0.26);
    mir.position.set(sx, 1.58, 0.72);
    group.add(mir);
  }

  // 4 chunky wheels with bright alloy rims!
  const wheelCoords = [
    [-1.48, 0.56, 1.78],
    [1.48, 0.56, 1.78],
    [-1.48, 0.56, -1.78],
    [1.48, 0.56, -1.78],
  ];
  const wheels = [];
  for (const [x, y, z] of wheelCoords) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    const tire = new THREE.Mesh(cylGeo, wheelMat);
    tire.scale.set(0.58, 0.48, 0.58);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    const rim = new THREE.Mesh(cylGeo, chromeMat);
    rim.scale.set(0.34, 0.51, 0.34);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    group.add(wg);
    wheels.push(wg);
  }

  // Headlights & full-width taillight accent
  for (const sx of [-1.02, 1.02]) {
    const hl = new THREE.Mesh(boxGeo, headMat);
    hl.scale.set(0.56, 0.3, 0.16);
    hl.position.set(sx, 1.1, 2.94);
    group.add(hl);
  }
  const tailBar = new THREE.Mesh(boxGeo, tailMat);
  tailBar.scale.set(2.55, 0.22, 0.14);
  tailBar.position.set(0, 1.16, -2.93);
  group.add(tailBar);

  return {
    group,
    bodyMat,
    headMat,
    wheels,
    setColor(hex) {
      bodyMat.color.setHex(hex);
    },
    setNight(factor) {
      headMat.emissiveIntensity = 0.3 + factor * 2.5;
      tailMat.emissiveIntensity = 0.4 + factor * 1.5;
    },
  };
}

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

  // Sleek tapered nose canopy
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

  // Tail boom + horizontal stabilizer + vertical fin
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

  // Landing skids with crossbars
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

  // Spinning 4-blade main rotor + hub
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

  // Impact spark / dust puff on collisions (reuses cached materials!)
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
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
    }
    this.particles = [];
    for (const m of this.matCache) m.dispose();
    for (const m of this.sparkMatCache.values()) m.dispose();
  }
}
