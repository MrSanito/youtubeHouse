// Lightweight cached procedural CanvasTextures (1x upload, huge realism jump, zero extra draw calls!).
import * as THREE from 'three';

function makeCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { c, ctx: c.getContext('2d') };
}

function finalizeTex(c, repeatX = 1, repeatY = 1, isColor = true) {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

// Seeded tiny PRNG so textures look crisp & deterministic every load
function prng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function createAsphaltTexture() {
  const { c, ctx } = makeCanvas(256);
  const rand = prng(42);
  ctx.fillStyle = '#3b424b';
  ctx.fillRect(0, 0, 256, 256);
  // Subtle micro-aggregate asphalt grain
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const v = 42 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    ctx.fillRect(x, y, rand() > 0.7 ? 2 : 1, 1);
  }
  // Subtle tire wear sheen bands
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.08)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.04)');
  g.addColorStop(0.5, 'rgba(0,0,0,0.05)');
  g.addColorStop(0.72, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTex(c, 1, 8, true);
}

export function createSidewalkTexture() {
  const { c, ctx } = makeCanvas(128);
  const rand = prng(101);
  ctx.fillStyle = '#dfe4e8';
  ctx.fillRect(0, 0, 128, 128);
  // Subtle stone speckle
  for (let i = 0; i < 900; i++) {
    const v = 200 + Math.floor(rand() * 42);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }
  // Clean concrete paver expansion joints
  ctx.strokeStyle = 'rgba(130, 144, 158, 0.36)';
  ctx.lineWidth = 2;
  for (let p = 0; p <= 128; p += 32) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(128, p);
    ctx.stroke();
  }
  return finalizeTex(c, 8, 5, true);
}

export function createGrassTexture() {
  const { c, ctx } = makeCanvas(256);
  const rand = prng(777);
  ctx.fillStyle = '#89d45d';
  ctx.fillRect(0, 0, 256, 256);
  // Organic dappled meadow variation
  for (let i = 0; i < 420; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 6 + rand() * 18;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(116, 196, 74, 0.22)' : 'rgba(160, 226, 110, 0.2)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine grass blades speckle
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.48 ? 'rgba(92, 165, 58, 0.25)' : 'rgba(182, 236, 130, 0.24)';
    ctx.fillRect(rand() * 256, rand() * 256, 1.5, 3);
  }
  return finalizeTex(c, 160, 160, true);
}

export function createStoneWallTexture() {
  const { c, ctx } = makeCanvas(256);
  const rand = prng(2026);
  ctx.fillStyle = '#e7e2d9';
  ctx.fillRect(0, 0, 256, 256);
  // Ashlar architectural precast stone courses
  const rows = 8;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 === 0 ? 0 : 32;
    for (let x = -32; x < 288; x += 64) {
      const shade = 212 + Math.floor(rand() * 28);
      ctx.fillStyle = `rgb(${shade},${shade - 5},${shade - 12})`;
      ctx.fillRect(x + offset + 2, r * rh + 2, 60, rh - 4);
    }
    ctx.strokeStyle = 'rgba(120, 115, 106, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, r * rh);
    ctx.lineTo(256, r * rh);
    ctx.stroke();
  }
  return finalizeTex(c, 4, 1, true);
}

export function createWaterShimmerTexture() {
  const { c, ctx } = makeCanvas(256);
  const rand = prng(909);
  // Natural depth gradient across river width (V axis): shallow turquoise edges -> deep sapphire-teal center!
  const depthGrad = ctx.createLinearGradient(0, 0, 0, 256);
  depthGrad.addColorStop(0.0, '#5fd6ee');
  depthGrad.addColorStop(0.14, '#24afe8');
  depthGrad.addColorStop(0.5, '#0c78be');
  depthGrad.addColorStop(0.86, '#24afe8');
  depthGrad.addColorStop(1.0, '#5fd6ee');
  ctx.fillStyle = depthGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Rich layered flowing caustic cells & current ribbons along X
  for (let i = 0; i < 95; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 18 + rand() * 54;
    const h = 3 + rand() * 9;
    const grad = ctx.createRadialGradient(x, y, 0, x, y, w * 0.58);
    grad.addColorStop(0, rand() > 0.36 ? 'rgba(205, 246, 255, 0.36)' : 'rgba(6, 74, 138, 0.28)');
    grad.addColorStop(1, 'rgba(24, 148, 224, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.58, h, (rand() - 0.5) * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  // Soft frothy whitewater edge foam right along both banks
  for (const edge of [0, 256]) {
    const bg = ctx.createLinearGradient(0, edge, 0, edge === 0 ? 18 : 238);
    bg.addColorStop(0, 'rgba(235, 251, 255, 0.72)');
    bg.addColorStop(0.5, 'rgba(155, 232, 252, 0.28)');
    bg.addColorStop(1, 'rgba(95, 214, 238, 0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, edge === 0 ? 0 : 238, 256, 18);
  }
  return finalizeTex(c, 1, 1, true);
}

export function createWaterSheenTexture() {
  const { c, ctx } = makeCanvas(256);
  const rand = prng(404);
  ctx.clearRect(0, 0, 256, 256);
  // Crisp sunlit specular wave crests & rippling diamond streaks
  for (let i = 0; i < 110; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const w = 14 + rand() * 38;
    ctx.fillStyle = rand() > 0.4 ? 'rgba(255, 255, 255, 0.28)' : 'rgba(176, 240, 255, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 1.4 + rand() * 2.2, (rand() - 0.5) * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTex(c, 1, 1, true);
}

export function createSoftShadowTexture() {
  const { c, ctx } = makeCanvas(64);
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0, 'rgba(0,0,0,0.42)');
  g.addColorStop(0.65, 'rgba(0,0,0,0.18)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

export function createSkyDome(sunDir) {
  const geo = new THREE.SphereGeometry(4100, 24, 16);
  const uniforms = {
    uTopColor: { value: new THREE.Color(0x3a8ce8) },
    uMidColor: { value: new THREE.Color(0x88c7f7) },
    uHorizonColor: { value: new THREE.Color(0xe6f2ff) },
    uSunColor: { value: new THREE.Color(0xfff0c2) },
    uSunDir: { value: sunDir.clone().normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.3, h));
        col = mix(col, uTopColor, smoothstep(0.28, 0.92, h));
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * (pow(sunAmt, 12.0) * 0.28 + pow(sunAmt, 96.0) * 0.55);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -2;
  mesh.frustumCulled = false;
  return { mesh, uniforms };
}
