// Interactive player avatar, drivable low-poly car (Image 4 vibe), helicopter, and 3D confetti bursts.

import * as THREE from 'three';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 8);
const icosaGeo = new THREE.IcosahedronGeometry(1, 0);

export function createPlayerAvatar() {
  const group = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xff4e3a, roughness: 0.65, flatShading: true });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf2c693, roughness: 0.78, flatShading: true });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x263547, roughness: 0.85, flatShading: true });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x2a1d14, roughness: 0.9, flatShading: true });

  const body = new THREE.Mesh(boxGeo, shirtMat);
  body.scale.set(0.86, 1.05, 0.52);
  body.position.y = 1.48;
  body.castShadow = true;
  group.add(body);

  const head = new THREE.Mesh(boxGeo, skinMat);
  head.scale.set(0.68, 0.68, 0.68);
  head.position.y = 2.38;
  head.castShadow = true;
  group.add(head);

  const hair = new THREE.Mesh(boxGeo, hairMat);
  hair.scale.set(0.74, 0.25, 0.72);
  hair.position.set(0, 2.74, -0.04);
  group.add(hair);

  // Cute eyes facing +Z
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(boxGeo, eyeMat);
  eyeL.scale.set(0.11, 0.11, 0.08);
  eyeL.position.set(-0.15, 2.4, 0.34);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.15;
  group.add(eyeL, eyeR);

  const legL = new THREE.Mesh(boxGeo, pantsMat);
  legL.scale.set(0.32, 0.92, 0.34);
  legL.position.set(-0.22, 0.46, 0);
  legL.castShadow = true;
  const legR = legL.clone();
  legR.position.x = 0.22;
  group.add(legL, legR);

  const armL = new THREE.Mesh(boxGeo, shirtMat);
  armL.scale.set(0.28, 0.88, 0.3);
  armL.position.set(-0.6, 1.5, 0);
  const armR = armL.clone();
  armR.position.x = 0.6;
  group.add(armL, armR);

  return { group, legL, legR, armL, armR };
}

export function createDrivableCar() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff2d46, roughness: 0.38, metalness: 0.15, flatShading: true });
  const cabinGlassMat = new THREE.MeshStandardMaterial({
    color: 0x9cd3df,
    roughness: 0.15,
    metalness: 0.4,
    flatShading: true,
  });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1c1f24, roughness: 0.9, flatShading: true });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8d6,
    emissive: 0xffe48f,
    emissiveIntensity: 0.25,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xff453a,
    emissive: 0xff1e1e,
    emissiveIntensity: 0.35,
  });

  // Lower boxy retro-toy sedan body (matches Image 4 vibe!)
  const chassis = new THREE.Mesh(boxGeo, bodyMat);
  chassis.scale.set(2.9, 1.15, 5.8);
  chassis.position.y = 1.05;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  group.add(chassis);

  // Upper glass cabin + matching roof
  const glass = new THREE.Mesh(boxGeo, cabinGlassMat);
  glass.scale.set(2.45, 0.92, 2.95);
  glass.position.set(0, 2.02, -0.2);
  group.add(glass);

  const roof = new THREE.Mesh(boxGeo, bodyMat);
  roof.scale.set(2.48, 0.18, 2.98);
  roof.position.set(0, 2.54, -0.2);
  roof.castShadow = true;
  group.add(roof);

  // 4 chunky wheels
  const wheelCoords = [
    [-1.45, 0.56, 1.75],
    [1.45, 0.56, 1.75],
    [-1.45, 0.56, -1.75],
    [1.45, 0.56, -1.75],
  ];
  const wheels = [];
  for (const [x, y, z] of wheelCoords) {
    const w = new THREE.Mesh(cylGeo, wheelMat);
    w.scale.set(0.56, 0.45, 0.56);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    w.castShadow = true;
    group.add(w);
    wheels.push(w);
  }

  // Headlights (+Z front) & taillights (-Z rear)
  for (const sx of [-0.95, 0.95]) {
    const hl = new THREE.Mesh(boxGeo, headMat);
    hl.scale.set(0.52, 0.28, 0.14);
    hl.position.set(sx, 1.08, 2.92);
    group.add(hl);

    const tl = new THREE.Mesh(boxGeo, tailMat);
    tl.scale.set(0.58, 0.28, 0.14);
    tl.position.set(sx, 1.08, -2.92);
    group.add(tl);
  }

  return {
    group,
    bodyMat,
    headMat,
    wheels,
    setColor(hex) {
      bodyMat.color.setHex(hex);
    },
    setNight(factor) {
      headMat.emissiveIntensity = 0.25 + factor * 2.4;
      tailMat.emissiveIntensity = 0.35 + factor * 1.4;
    },
  };
}

export function createHelicopter() {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xff3b30, roughness: 0.35, flatShading: true });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, flatShading: true });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x8ad8f0, roughness: 0.15, metalness: 0.4, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.75 });

  // Main fuselage
  const cabin = new THREE.Mesh(boxGeo, bodyMat);
  cabin.scale.set(3.2, 2.4, 5.2);
  cabin.castShadow = true;
  group.add(cabin);

  const windshield = new THREE.Mesh(boxGeo, glassMat);
  windshield.scale.set(2.8, 1.4, 1.9);
  windshield.position.set(0, 0.25, 2.0);
  group.add(windshield);

  const stripe = new THREE.Mesh(boxGeo, whiteMat);
  stripe.scale.set(3.3, 0.42, 4.9);
  stripe.position.set(0, -0.3, -0.1);
  group.add(stripe);

  // Tail boom
  const tail = new THREE.Mesh(boxGeo, bodyMat);
  tail.scale.set(0.85, 0.9, 5.2);
  tail.position.set(0, 0.4, -4.8);
  tail.castShadow = true;
  group.add(tail);

  const fin = new THREE.Mesh(boxGeo, whiteMat);
  fin.scale.set(0.32, 2.1, 1.2);
  fin.position.set(0, 1.1, -7.1);
  group.add(fin);

  // Skids
  for (const sx of [-1.45, 1.45]) {
    const skid = new THREE.Mesh(boxGeo, darkMat);
    skid.scale.set(0.26, 0.24, 5.6);
    skid.position.set(sx, -1.85, 0.2);
    group.add(skid);
    for (const sz of [-1.2, 1.2]) {
      const leg = new THREE.Mesh(boxGeo, darkMat);
      leg.scale.set(0.18, 0.85, 0.22);
      leg.position.set(sx, -1.4, sz);
      group.add(leg);
    }
  }

  // Spinning main rotor
  const rotorMast = new THREE.Mesh(cylGeo, darkMat);
  rotorMast.scale.set(0.2, 0.9, 0.2);
  rotorMast.position.y = 1.55;
  group.add(rotorMast);

  const mainRotor = new THREE.Group();
  mainRotor.position.y = 2.0;
  const blade1 = new THREE.Mesh(boxGeo, darkMat);
  blade1.scale.set(11.6, 0.12, 0.58);
  const blade2 = new THREE.Mesh(boxGeo, darkMat);
  blade2.scale.set(0.58, 0.12, 11.6);
  mainRotor.add(blade1, blade2);
  group.add(mainRotor);

  // Tail rotor
  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.38, 1.35, -7.15);
  const tb = new THREE.Mesh(boxGeo, darkMat);
  tb.scale.set(0.12, 2.2, 0.28);
  tailRotor.add(tb);
  group.add(tailRotor);

  return { group, mainRotor, tailRotor };
}

export class ConfettiSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];
    this.colors = [0xff4e3a, 0xffd147, 0x22c55e, 0x0ea5e9, 0x8b5cf6, 0xff6b9d, 0xffffff];
  }

  burst(x, y, z, count = 42, spread = 16) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: this.colors[i % this.colors.length] });
      const mesh = new THREE.Mesh(icosaGeo, mat);
      const s = 0.28 + Math.random() * 0.36;
      mesh.scale.set(s, s, s);
      mesh.position.set(x + (Math.random() - 0.5) * 3, y, z + (Math.random() - 0.5) * 3);
      this.scene.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * spread;
      this.particles.push({
        mesh,
        mat,
        vx: Math.cos(angle) * spd,
        vy: 8 + Math.random() * 14,
        vz: Math.sin(angle) * spd,
        life: 1.5 + Math.random() * 1.1,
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
        p.mat.dispose();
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
      p.mat.dispose();
    }
    this.particles = [];
  }
}
