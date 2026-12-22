// Circular live minimap renderer for Explore & Helicopter modes (inspired by Image 4).

const LEVEL_DOT_COLORS = {
  1: '#22c55e',
  2: '#0ea5e9',
  3: '#f59e0b',
  4: '#8b5cf6',
  5: '#ff4e3a',
};

export function drawMinimap(ctx, size, layout, residents, playerPos, playerYaw, carPos, mode) {
  if (!ctx) return;
  const r = size / 2;
  const scale = mode === 'heli' ? 0.28 : 0.62; // px per world unit

  ctx.clearRect(0, 0, size, size);
  ctx.save();

  // Circular clip
  ctx.beginPath();
  ctx.arc(r, r, r - 2, 0, Math.PI * 2);
  ctx.clip();

  // Ground background
  ctx.fillStyle = '#d7ecc7';
  ctx.fillRect(0, 0, size, size);

  const toLocal = (wx, wz) => [
    r + (wx - playerPos.x) * scale,
    r + (wz - playerPos.z) * scale,
  ];

  // River strip
  ctx.strokeStyle = '#5ab8ef';
  ctx.lineWidth = Math.max(8, 21 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let wx = layout.minX - 180; wx <= layout.maxX + 180; wx += 28) {
    const [mx, my] = toLocal(wx, layout.getRiverCenterZ(wx));
    if (wx === layout.minX - 180) ctx.moveTo(mx, my);
    else ctx.lineTo(mx, my);
  }
  ctx.stroke();

  // Blocks (plaza, parks, residential footprints)
  for (const b of layout.blocks) {
    if (b.type === 'river') continue;
    const [x1, y1] = toLocal(b.xMin, b.zMin);
    const w = b.w * scale;
    const h = b.d * scale;
    if (x1 > size || y1 > size || x1 + w < 0 || y1 + h < 0) continue;

    ctx.fillStyle =
      b.type === 'landmark_ram'
        ? '#f59f00'
        : b.type === 'landmark_jama'
        ? '#198754'
        : b.type === 'plaza' || b.type === 'north_plaza'
        ? '#f3efe6'
        : b.type === 'park'
        ? '#6bc858'
        : '#e6e8df';
    ctx.fillRect(x1, y1, w, h);
  }

  // Roads
  ctx.fillStyle = '#7e868f';
  for (const road of layout.roadsX) {
    const [mx] = toLocal(road.min, 0);
    const rw = Math.max(2, road.width * scale);
    ctx.fillRect(mx, 0, rw, size);
  }
  for (const road of layout.roadsZ) {
    const [, my] = toLocal(0, road.min);
    const rh = Math.max(2, road.width * scale);
    ctx.fillRect(0, my, size, rh);
  }

  // Houses colored by level
  for (const res of residents) {
    const plot = layout.plotMap.get(res.plotId);
    if (!plot) continue;
    const [mx, my] = toLocal(plot.x, plot.z);
    if (mx < -10 || my < -10 || mx > size + 10 || my > size + 10) continue;
    const lvl = Math.min(5, Math.max(1, res.level || res.comments || 1));
    ctx.fillStyle = LEVEL_DOT_COLORS[lvl] || '#ff4e3a';
    const d = Math.max(2.6, (2.2 + lvl * 0.7) * Math.max(0.7, scale));
    ctx.fillRect(mx - d / 2, my - d / 2, d, d);
  }

  // Parked car dot
  if (carPos) {
    const [cx, cy] = toLocal(carPos.x, carPos.z);
    ctx.fillStyle = '#ff2d46';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Player directional arrow at center
  ctx.save();
  ctx.translate(r, r);
  ctx.rotate(playerYaw);
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 3.5);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();

  ctx.restore();

  // Outer crisp white ring
  ctx.beginPath();
  ctx.arc(r, r, r - 2.5, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  ctx.stroke();
}
