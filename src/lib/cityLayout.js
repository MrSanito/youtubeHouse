// Deterministic massive 21x21 city layout (3,184 buildable plots!) with grand avenues,
// neighborhood streets, a wide river cutting straight through the middle (row 10),
// twin waterfront plazas, 12 community parks, and dedicated 2x2 landmark superblocks
// for Shri Ram Mandir (Ayodhya) and Jama Masjid (Delhi).

export const CITY = {
  GRID_COLS: 21,
  GRID_ROWS: 21,
  AVENUE_INDICES: new Set([0, 3, 6, 9, 12, 15, 18, 21]),
  AVENUE_W: 22,
  STREET_W: 12,
  SIDEWALK_W: 2.6,
  PLOT_COLS: 4,
  PLOT_ROWS: 2,
  PLOT_W: 14,
  PLOT_D: 16,
  RIVER_ROW: 10, // Exact middle row -> river divides north & south halves evenly!
  RIVER_HALF_W: 11.8, // Sleek 23.6-unit scenic curvy river right down the middle!
  WORLD_SIZE: 22000, // Vast ground stretching seamlessly till eternity into horizon fog
};

const BLOCK_W = CITY.PLOT_COLS * CITY.PLOT_W + CITY.SIDEWALK_W * 2; // 61.2
const BLOCK_D = CITY.PLOT_ROWS * CITY.PLOT_D + CITY.SIDEWALK_W * 2; // 37.2

function buildAxis(count, avenueSet, blockSize) {
  const roadWidths = [];
  for (let i = 0; i <= count; i++) {
    roadWidths.push(avenueSet.has(i) ? CITY.AVENUE_W : CITY.STREET_W);
  }
  const totalRoad = roadWidths.reduce((s, w) => s + w, 0);
  const total = totalRoad + count * blockSize;
  const start = -total / 2;

  const roads = [];
  const blockRanges = [];
  let cursor = start;
  for (let i = 0; i <= count; i++) {
    const width = roadWidths[i];
    roads.push({
      index: i,
      center: cursor + width / 2,
      min: cursor,
      max: cursor + width,
      width,
      isAvenue: avenueSet.has(i),
    });
    cursor += width;
    if (i < count) {
      blockRanges.push({
        index: i,
        min: cursor,
        max: cursor + blockSize,
        center: cursor + blockSize / 2,
        size: blockSize,
      });
      cursor += blockSize;
    }
  }
  return { total, start, end: start + total, roads, blockRanges };
}

let cachedLayout = null;

export function getCityLayout() {
  if (cachedLayout) return cachedLayout;

  const xAxis = buildAxis(CITY.GRID_COLS, CITY.AVENUE_INDICES, BLOCK_W);
  const zAxis = buildAxis(CITY.GRID_ROWS, CITY.AVENUE_INDICES, BLOCK_D);

  // Exact center (z = 0) because 15x15 and avenues {0,3,6,9,12,15} are symmetric
  const riverCenterBase = zAxis.blockRanges[CITY.RIVER_ROW].center;

  const getRiverCenterZ = (x) => {
    const halfCityX = xAxis.total / 2;
    if (Math.abs(x) <= halfCityX) {
      // ~3 graceful S-curves right through row 10 while staying cleanly inside ±18.6 block margins!
      return riverCenterBase + Math.sin(x * 0.0115) * 5.2 + Math.sin(x * 0.023 + 0.65) * 1.2;
    }
    const edgeSign = x > 0 ? 1 : -1;
    const dist = Math.abs(x) - halfCityX;
    const ex = edgeSign * halfCityX;
    const edgeVal = riverCenterBase + Math.sin(ex * 0.0115) * 5.2 + Math.sin(ex * 0.023 + 0.65) * 1.2;
    const blend = Math.min(1, dist / 240);
    const smooth = blend * blend * (3 - 2 * blend); // Smooth zero-kink transition outside city!
    return edgeVal + smooth * (Math.sin(dist * 0.0042) * 195 + Math.sin(dist * 0.0096) * 56) + edgeSign * dist * 0.04;
  };

  const blocks = [];
  const plots = [];
  const plotMap = new Map();
  const parkSet = new Set([
    '2,4', '18,4', '2,16', '18,16',
    '5,6', '15,6', '5,14', '15,14',
    '7,2', '13,2', '7,18', '13,18',
  ]);
  const ramKeys = new Set(['7,12', '8,12', '7,13', '8,13']);
  const jamaKeys = new Set(['12,12', '13,12', '12,13', '13,13']);
  const colLetters = 'ABCDEFGHIJKLMNOPQRSTU';

  for (let row = 0; row < CITY.GRID_ROWS; row++) {
    for (let col = 0; col < CITY.GRID_COLS; col++) {
      const xr = xAxis.blockRanges[col];
      const zr = zAxis.blockRanges[row];
      const key = `${col},${row}`;
      let type = 'residential';
      if (col === 10 && (row === 9 || row === 11)) {
        // Twin Waterfront Plazas framing the central river!
        type = row === 11 ? 'plaza' : 'north_plaza';
      } else if (row === CITY.RIVER_ROW) {
        type = 'river';
      } else if (ramKeys.has(key)) {
        type = 'landmark_ram';
      } else if (jamaKeys.has(key)) {
        type = 'landmark_jama';
      } else if (parkSet.has(key)) {
        type = 'park';
      }

      const block = {
        key,
        col,
        row,
        label: `${colLetters[col]}${row + 1}`,
        xMin: xr.min,
        xMax: xr.max,
        zMin: zr.min,
        zMax: zr.max,
        cx: xr.center,
        cz: zr.center,
        w: BLOCK_W,
        d: BLOCK_D,
        type,
      };
      blocks.push(block);

      if (type !== 'residential') continue;

      for (let pz = 0; pz < CITY.PLOT_ROWS; pz++) {
        for (let px = 0; px < CITY.PLOT_COLS; px++) {
          const x = block.xMin + CITY.SIDEWALK_W + (px + 0.5) * CITY.PLOT_W;
          const z = block.zMin + CITY.SIDEWALK_W + (pz + 0.5) * CITY.PLOT_D;
          const facingZ = pz === 0 ? -1 : 1;
          const rotY = pz === 0 ? Math.PI : 0;
          const plotNum = pz * CITY.PLOT_COLS + px + 1;
          const id = `${col}_${row}_${px}_${pz}`;
          const riverDist = Math.abs(z - getRiverCenterZ(x));
          const ringDist = Math.hypot(x * 0.88, z * 1.18);

          // Slightly prefer central riverfront skyline blocks
          const centerBonus = Math.abs(col - 10) <= 2 && Math.abs(row - 10) <= 2 ? -22 : 0;
          const isRiverfront = riverDist < 54;
          const riverBonus = isRiverfront ? -10 : 0;

          const plot = {
            id,
            blockKey: key,
            blockLabel: block.label,
            col,
            row,
            px,
            pz,
            plotNum,
            x,
            z,
            w: CITY.PLOT_W,
            d: CITY.PLOT_D,
            facingZ,
            rotY,
            address: `Block ${block.label} · Plot ${plotNum}`,
            ringDist: ringDist + centerBonus + riverBonus,
            isRiverfront,
            isCorner: px === 0 || px === CITY.PLOT_COLS - 1,
          };
          plots.push(plot);
          plotMap.set(id, plot);
        }
      }
    }
  }

  plots.sort((a, b) => {
    const diff = a.ringDist - b.ringDist;
    if (Math.abs(diff) > 1.5) return diff;
    return Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x);
  });

  plots.forEach((p, idx) => {
    p.rank = idx;
  });

  // Bridges on all 16 N-S roads across the middle river
  const bridges = xAxis.roads.map((road) => {
    const rz = getRiverCenterZ(road.center);
    return {
      index: road.index,
      x: road.center,
      z: rz,
      width: road.width,
      length: CITY.RIVER_HALF_W * 2 + 12,
      isAvenue: road.isAvenue,
    };
  });

  function makeSuperblock(id, name, keys) {
    const matched = blocks.filter((b) => keys.has(b.key));
    const xMin = Math.min(...matched.map((b) => b.xMin));
    const xMax = Math.max(...matched.map((b) => b.xMax));
    const zMin = Math.min(...matched.map((b) => b.zMin));
    const zMax = Math.max(...matched.map((b) => b.zMax));
    return {
      id,
      name,
      xMin,
      xMax,
      zMin,
      zMax,
      cx: (xMin + xMax) / 2,
      cz: (zMin + zMax) / 2,
      w: xMax - xMin,
      d: zMax - zMin,
    };
  }

  const landmarks = {
    ramMandir: makeSuperblock('ram_mandir', 'Shri Ram Mandir', ramKeys),
    jamaMasjid: makeSuperblock('jama_masjid', 'Jama Masjid', jamaKeys),
  };

  cachedLayout = {
    xAxis,
    zAxis,
    roadsX: xAxis.roads,
    roadsZ: zAxis.roads,
    blocks,
    plots,
    plotMap,
    bridges,
    landmarks,
    blockW: BLOCK_W,
    blockD: BLOCK_D,
    cityWidth: xAxis.total,
    cityDepth: zAxis.total,
    minX: xAxis.start,
    maxX: xAxis.end,
    minZ: zAxis.start,
    maxZ: zAxis.end,
    riverCenterBase,
    getRiverCenterZ,
    centerPlaza: blocks.find((b) => b.type === 'plaza'),
    northPlaza: blocks.find((b) => b.type === 'north_plaza'),
  };

  return cachedLayout;
}
