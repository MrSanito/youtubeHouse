// Smart screen-space projected @handle pills above houses.
// Optimized for low-end devices: skips DOM writes when handle/level/coords haven't changed
// and caps visible labels smoothly.

import * as THREE from 'three';

const LEVEL_COLORS = {
  1: '#22c55e',
  2: '#0ea5e9',
  3: '#f59e0b',
  4: '#8b5cf6',
  5: '#ff4e3a',
};

export class LabelsOverlay {
  constructor(container, onSelectResident, maxLabels = 40, onSelectLandmark = null) {
    this.container = container;
    this.onSelectResident = onSelectResident;
    this.onSelectLandmark = onSelectLandmark;
    this.maxLabels = maxLabels;
    this.items = new Map();
    this.landmarkItems = [];
    this.tempVec = new THREE.Vector3();
  }

  setLandmarks(landmarks = []) {
    for (const entry of this.landmarkItems) entry.el.remove();
    this.landmarkItems = landmarks.map((lm) => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'landmark-label';
      el.style.background = lm.badgeColor || '#e8590c';
      el.innerHTML = `<span aria-hidden="true">${lm.badgeIcon || '🏛️'}</span><span>${escapeHtml(lm.name)}</span>`;
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this.onSelectLandmark) this.onSelectLandmark(lm.id);
      });
      this.container.appendChild(el);
      return { el, lm, visible: false, sx: -9999, sy: -9999 };
    });
  }

  sync(residents, plotMap, heightMap) {
    const alive = new Set();

    for (const r of residents) {
      const plot = plotMap.get(r.plotId);
      if (!plot) continue;
      alive.add(r.id);

      const yTop = heightMap.get(r.id) || 8;
      const lvl = Math.min(5, Math.max(1, r.level || r.comments || 1));
      const sig = `${r.handle}|${lvl}`;

      let entry = this.items.get(r.id);
      if (!entry) {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'house-label';
        el.style.display = 'none';
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onSelectResident(r.id);
        });
        this.container.appendChild(el);
        entry = { el, resident: r, plot, yTop, sig: '', visible: false, sx: -9999, sy: -9999, sc: -1, sel: false };
        this.items.set(r.id, entry);
      }

      entry.resident = r;
      entry.plot = plot;
      entry.yTop = yTop;

      if (entry.sig !== sig) {
        entry.sig = sig;
        const dotColor = LEVEL_COLORS[lvl] || '#ff4e3a';
        entry.el.innerHTML = `<span class="lbl-dot" style="background:${dotColor}"></span><span class="lbl-txt">@${escapeHtml(r.handle)}</span>`;
        entry.el.dataset.level = String(lvl);
      }
    }

    for (const [id, entry] of this.items.entries()) {
      if (!alive.has(id)) {
        entry.el.remove();
        this.items.delete(id);
      }
    }
  }

  update(camera, width, height, selectedId, mode) {
    // Always project floating landmark pill badges (Shri Ram Mandir, Jama Masjid)
    for (const entry of this.landmarkItems) {
      const p = entry.lm.labelPos;
      this.tempVec.set(p.x, p.y, p.z).project(camera);
      if (this.tempVec.z < -1 || this.tempVec.z > 1) {
        if (entry.visible) { entry.el.style.display = 'none'; entry.visible = false; }
        continue;
      }
      const sx = (this.tempVec.x * 0.5 + 0.5) * width;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;
      if (sx < -120 || sx > width + 120 || sy < -60 || sy > height + 60) {
        if (entry.visible) { entry.el.style.display = 'none'; entry.visible = false; }
        continue;
      }
      if (!entry.visible) { entry.el.style.display = 'inline-flex'; entry.visible = true; }
      if (Math.abs(sx - entry.sx) > 0.4 || Math.abs(sy - entry.sy) > 0.4) {
        entry.sx = sx;
        entry.sy = sy;
        entry.el.style.transform = `translate(-50%, -100%) translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      }
    }

    if (!this.items.size) return;

    const camPos = camera.position;
    const isAerial = mode === 'aerial';
    const maxDist = isAerial ? 380 : 120;
    const maxDistSq = maxDist * maxDist;
    const minVisibleLabels = isAerial ? this.maxLabels : Math.min(16, this.maxLabels);

    const candidates = [];
    for (const [id, entry] of this.items.entries()) {
      const { plot, yTop, resident, el } = entry;
      const dx = camPos.x - plot.x;
      const dy = camPos.y - yTop;
      const dz = camPos.z - plot.z;
      const distSq = dx * dx + dy * dy + dz * dz;
      const isSelected = id === selectedId;

      if (!isSelected && distSq > maxDistSq) {
        if (entry.visible) {
          el.style.display = 'none';
          entry.visible = false;
        }
        continue;
      }

      this.tempVec.set(plot.x, yTop + 0.6, plot.z).project(camera);
      if (this.tempVec.z < -1 || this.tempVec.z > 1) {
        if (entry.visible) {
          el.style.display = 'none';
          entry.visible = false;
        }
        continue;
      }

      const sx = (this.tempVec.x * 0.5 + 0.5) * width;
      const sy = (-this.tempVec.y * 0.5 + 0.5) * height;
      if (sx < -80 || sx > width + 80 || sy < -40 || sy > height + 40) {
        if (entry.visible) {
          el.style.display = 'none';
          entry.visible = false;
        }
        continue;
      }

      const dist = Math.sqrt(distSq);
      const lvl = Math.min(5, Math.max(1, resident.level || resident.comments || 1));
      const priority = (isSelected ? 10000 : 0) + lvl * 120 - dist;
      candidates.push({ entry, sx, sy, dist, priority, isSelected });
    }

    candidates.sort((a, b) => b.priority - a.priority);

    const occupied = [];
    let shown = 0;

    for (const c of candidates) {
      const entry = c.entry;
      const el = entry.el;
      const estW = Math.min(180, Math.max(66, entry.resident.handle.length * 7.2 + 26));
      const estH = 22;

      let hide = false;
      if (!c.isSelected && shown >= minVisibleLabels && c.dist > 120) {
        hide = true;
      } else if (!c.isSelected) {
        for (const box of occupied) {
          if (Math.abs(c.sx - box.x) * 2 < estW + box.w + 4 && Math.abs(c.sy - box.y) * 2 < estH + box.h + 4) {
            hide = true;
            break;
          }
        }
      }

      if (hide) {
        if (entry.visible) {
          el.style.display = 'none';
          entry.visible = false;
        }
        continue;
      }

      occupied.push({ x: c.sx, y: c.sy, w: estW, h: estH });
      shown += 1;

      const scale = c.isSelected ? 1.06 : Math.max(0.76, Math.min(1.0, 1.05 - c.dist / 380));
      if (!entry.visible) {
        el.style.display = 'inline-flex';
        entry.visible = true;
      }
      if (Math.abs(c.sx - entry.sx) > 0.4 || Math.abs(c.sy - entry.sy) > 0.4 || Math.abs(scale - entry.sc) > 0.02) {
        entry.sx = c.sx;
        entry.sy = c.sy;
        entry.sc = scale;
        el.style.transform = `translate(-50%, -100%) translate3d(${c.sx.toFixed(1)}px, ${c.sy.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
      }
      if (entry.sel !== c.isSelected) {
        entry.sel = c.isSelected;
        el.style.zIndex = c.isSelected ? '35' : String(Math.max(1, 20 - Math.floor(c.dist / 25)));
        el.classList.toggle('is-selected', c.isSelected);
      }
    }
  }

  dispose() {
    this.container.innerHTML = '';
    this.items.clear();
    this.landmarkItems = [];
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
