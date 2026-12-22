// Smart screen-space projected @handle pills above houses.
// Keeps labels ultra-crisp like Dreamer City while preventing ugly label clutter.

import * as THREE from 'three';

const LEVEL_COLORS = {
  1: '#22c55e',
  2: '#0ea5e9',
  3: '#f59e0b',
  4: '#8b5cf6',
  5: '#ff4e3a',
};

export class LabelsOverlay {
  constructor(container, onSelectResident) {
    this.container = container;
    this.onSelectResident = onSelectResident;
    this.items = new Map(); // residentId -> { el, resident, plot, yTop }
    this.tempVec = new THREE.Vector3();
  }

  sync(residents, plotMap, heightMap) {
    const alive = new Set();

    for (const r of residents) {
      const plot = plotMap.get(r.plotId);
      if (!plot) continue;
      alive.add(r.id);

      const yTop = heightMap.get(r.id) || 8;
      let entry = this.items.get(r.id);
      if (!entry) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'house-label';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onSelectResident(r.id);
        });
        this.container.appendChild(el);
        entry = { el, resident: r, plot, yTop };
        this.items.set(r.id, entry);
      }

      entry.resident = r;
      entry.plot = plot;
      entry.yTop = yTop;

      const lvl = Math.min(5, Math.max(1, r.level || r.comments || 1));
      const dotColor = LEVEL_COLORS[lvl] || '#ff4e3a';
      entry.el.innerHTML = `<span class="lbl-dot" style="background:${dotColor}"></span><span class="lbl-txt">@${escapeHtml(r.handle)}</span>`;
      entry.el.dataset.level = String(lvl);
    }

    for (const [id, entry] of this.items.entries()) {
      if (!alive.has(id)) {
        entry.el.remove();
        this.items.delete(id);
      }
    }
  }

  update(camera, width, height, selectedId, mode) {
    if (!this.items.size) return;

    const camPos = camera.position;
    const isAerial = mode === 'aerial';
    const maxDist = isAerial ? 360 : 120;
    const minVisibleLabels = isAerial ? 42 : 16;

    const candidates = [];
    for (const [id, entry] of this.items.entries()) {
      const { plot, yTop, resident, el } = entry;
      const dist = camPos.distanceTo(this.tempVec.set(plot.x, yTop, plot.z));
      const isSelected = id === selectedId;

      if (!isSelected && dist > maxDist) {
        el.style.display = 'none';
        continue;
      }

      // Project to NDC
      this.tempVec.set(plot.x, yTop + 0.6, plot.z).project(camera);
      if (this.tempVec.z < -1 || this.tempVec.z > 1) {
        el.style.display = 'none';
        continue;
      }

      const sx = (this.tempVec.x * 0.5 + 0.5) * width;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;
      if (sx < -80 || sx > width + 80 || sy < -40 || sy > height + 40) {
        el.style.display = 'none';
        continue;
      }

      const lvl = Math.min(5, Math.max(1, resident.level || resident.comments || 1));
      const priority = (isSelected ? 10000 : 0) + lvl * 120 - dist;
      candidates.push({ id, entry, sx, sy, dist, priority, isSelected, lvl });
    }

    // Sort highest priority first so skyscrapers & selected houses always win overlap space
    candidates.sort((a, b) => b.priority - a.priority);

    const occupied = [];
    let shown = 0;

    for (const c of candidates) {
      const { el } = c.entry;
      const estW = Math.min(180, Math.max(66, c.entry.resident.handle.length * 7.2 + 26));
      const estH = 22;

      if (!c.isSelected && shown >= minVisibleLabels && c.dist > 140) {
        el.style.display = 'none';
        continue;
      }

      let collides = false;
      if (!c.isSelected) {
        for (const box of occupied) {
          if (
            Math.abs(c.sx - box.x) * 2 < estW + box.w + 4 &&
            Math.abs(c.sy - box.y) * 2 < estH + box.h + 4
          ) {
            collides = true;
            break;
          }
        }
      }

      if (collides) {
        el.style.display = 'none';
        continue;
      }

      occupied.push({ x: c.sx, y: c.sy, w: estW, h: estH });
      shown += 1;

      const scale = c.isSelected ? 1.06 : Math.max(0.76, Math.min(1.0, 1.05 - c.dist / 360));
      el.style.display = 'inline-flex';
      el.style.transform = `translate(-50%, -100%) translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
      el.style.zIndex = c.isSelected ? '35' : String(Math.max(1, 20 - Math.floor(c.dist / 25)));
      el.classList.toggle('is-selected', c.isSelected);
    }
  }

  dispose() {
    this.container.innerHTML = '';
    this.items.clear();
  }
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&': return '&amp;';
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '"': return '&quot;';
      case "'": return '&#39;';
      default: return ch;
    }
  });
}
