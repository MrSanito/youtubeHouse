'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  COLOR_THEMES,
  LEVELS,
  MAX_LEVEL,
  commentsToLevel,
  computeStats,
  normalizeHandle,
} from '@/lib/config';
import { getCityLayout } from '@/lib/cityLayout';
import { soundFX } from '@/lib/audio';
import { CityEngine } from '@/engine/cityEngine';

const EMOJIS = ['👋', '❤️', '😂', '🎉', '🔥', '🎆'];

export default function YouTubeHouseApp({ initialData, isAdmin = false, initialFocusHandle = '' }) {
  const layout = useMemo(() => getCityLayout(), []);
  const canvasWrapRef = useRef(null);
  const labelsRef = useRef(null);
  const minimapRef = useRef(null);
  const engineRef = useRef(null);

  const [residents, setResidents] = useState(initialData?.residents || []);
  const [stats, setStats] = useState(
    initialData?.stats || computeStats(initialData?.residents || [])
  );
  const [selectedId, setSelectedId] = useState(null);
  const [mode, setMode] = useState('aerial'); // aerial | explore | heli
  const [dragMode, setDragMode] = useState('pan'); // pan | orbit
  const [isNight, setIsNight] = useState(false);
  const [redisPing, setRedisPing] = useState(initialData?.pingMs ?? null);
  const [soundOn, setSoundOn] = useState(true);
  const [inCar, setInCar] = useState(true);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [altitude, setAltitude] = useState(48);

  // Overlays & modals
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState('');
  const [drawerSort, setDrawerSort] = useState('level');

  // Add / Edit / Bulk Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState('single'); // single | bulk
  const [editingResident, setEditingResident] = useState(null);
  const [targetPlotId, setTargetPlotId] = useState(null);
  const [formHandle, setFormHandle] = useState('');
  const [formComments, setFormComments] = useState(1);
  const [formNote, setFormNote] = useState('');
  const [formColor, setFormColor] = useState('auto');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bulkText, setBulkText] = useState('');

  // Toasts & rising emoji FX
  const [toasts, setToasts] = useState([]);
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  const residentsRef = useRef(residents);
  useEffect(() => {
    residentsRef.current = residents;
  }, [residents]);

  const showToast = useCallback((text, kind = 'info') => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev.slice(-2), { id, text, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const selectedResident = useMemo(
    () => residents.find((r) => r.id === selectedId) || null,
    [residents, selectedId]
  );

  const openAddModal = useCallback((plotId = null) => {
    setEditingResident(null);
    setTargetPlotId(plotId);
    setModalTab('single');
    setFormHandle('');
    setFormComments(1);
    setFormNote('');
    setFormColor('auto');
    setFormError('');
    setModalOpen(true);
    setPlacesOpen(false);
  }, []);

  const openEditModal = useCallback((resident) => {
    setEditingResident(resident);
    setTargetPlotId(resident.plotId);
    setModalTab('single');
    setFormHandle(resident.handle);
    setFormComments(resident.comments);
    setFormNote(resident.note || '');
    setFormColor(resident.color || 'auto');
    setFormError('');
    setModalOpen(true);
  }, []);

  // Mount Three.js CityEngine once
  useEffect(() => {
    if (!canvasWrapRef.current || !labelsRef.current) return;

    const engine = new CityEngine({
      container: canvasWrapRef.current,
      labelsContainer: labelsRef.current,
      minimapCanvas: minimapRef.current,
      callbacks: {
        onSelectResident: (id) => {
          setSelectedId(id);
          setPlacesOpen(false);
          engineRef.current?.setSelectedResident(id);
          engineRef.current?.focusResident(id);
        },
        onClickEmptyPlot: (plotId) => {
          if (isAdmin) {
            openAddModal(plotId);
          } else {
            const plot = layout.plotMap.get(plotId);
            showToast(`Open plot ${plot?.blockLabel || ''} · Add houses in /admin`);
          }
        },
        onDeselect: () => {
          setSelectedId(null);
          setPlacesOpen(false);
          engineRef.current?.setSelectedResident(null);
        },
        onModeChange: (nextMode, info) => {
          setMode(nextMode);
          if (typeof info?.inCar === 'boolean') setInCar(info.inCar);
        },
        onHudUpdate: (hud) => {
          setSpeedKmh(hud.speedKmh ?? 0);
          if (typeof hud.altitude === 'number') setAltitude(hud.altitude);
          if (typeof hud.inCar === 'boolean') setInCar(hud.inCar);
        },
      },
    });

    engineRef.current = engine;
    engine.syncResidents(residentsRef.current, []);

    // If linked from /admin "View", fly straight to that house!
    if (initialFocusHandle) {
      const target = residentsRef.current.find(
        (r) => r.handle.toLowerCase() === initialFocusHandle.replace(/^@+/, '').toLowerCase()
      );
      if (target) {
        setSelectedId(target.id);
        engine.setSelectedResident(target.id);
        setTimeout(() => engine.focusResident(target.id), 120);
      }
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [openAddModal, isAdmin, layout, showToast, initialFocusHandle]);

  // Attach minimap canvas when switching to explore/heli
  useEffect(() => {
    engineRef.current?.setMinimapCanvas(minimapRef.current);
  }, [mode]);

  // Keep engine synced whenever residents list changes
  const prevIdsRef = useRef(new Set((initialData?.residents || []).map((r) => `${r.id}:${r.level}`)));
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const highlightIds = [];
    const nextSig = new Set();
    for (const r of residents) {
      const sig = `${r.id}:${r.level}`;
      nextSig.add(sig);
      if (!prevIdsRef.current.has(sig)) {
        highlightIds.push(r.id);
      }
    }
    prevIdsRef.current = nextSig;
    engine.syncResidents(residents, highlightIds);
    setStats(computeStats(residents));
  }, [residents]);

  // Sound toggle
  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundFX.setEnabled(next);
    if (next) soundFX.playPop();
  };

  // Night toggle
  const handleToggleNight = () => {
    const next = engineRef.current?.toggleNight() ?? !isNight;
    setIsNight(next);
    soundFX.playPop();
  };

  // Search autocomplete
  const searchMatches = useMemo(() => {
    const q = normalizeHandle(searchQuery).toLowerCase();
    if (!q) return residents.slice(0, 6);
    return residents
      .filter((r) => r.handle.toLowerCase().includes(q))
      .slice(0, 8);
  }, [residents, searchQuery]);

  const handleSearchSubmit = (e) => {
    e?.preventDefault();
    const q = normalizeHandle(searchQuery).toLowerCase();
    if (!q) return;
    const exact = residents.find((r) => r.handle.toLowerCase() === q);
    const match = exact || searchMatches[0];
    if (match) {
      setSelectedId(match.id);
      setSearchOpen(false);
      engineRef.current?.setSelectedResident(match.id);
      engineRef.current?.focusResident(match.id);
      soundFX.playPop();
    } else {
      setFormHandle(normalizeHandle(searchQuery));
      setTargetPlotId(null);
      setEditingResident(null);
      setModalTab('single');
      setFormComments(1);
      setModalOpen(true);
      setSearchOpen(false);
    }
  };

  // API mutations
  const reloadResidents = async () => {
    const res = await fetch('/api/residents', { cache: 'no-store' });
    const data = await res.json();
    if (data.ok) {
      setResidents(data.residents);
      setStats(data.stats);
      if (typeof data.pingMs === 'number') setRedisPing(data.pingMs);
    }
  };

  const handleToggleDragMode = () => {
    const next = dragMode === 'pan' ? 'orbit' : 'pan';
    setDragMode(next);
    engineRef.current?.applyDragMode(next);
    soundFX.playPop();
    showToast(next === 'pan' ? 'Drone Pan: Left-drag glides map' : 'Orbit Mode: Left-drag rotates camera');
  };

  const handleSingleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    const clean = normalizeHandle(formHandle);
    if (!clean) {
      setFormError('Please enter a valid YouTube @handle.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingResident) {
        const res = await fetch(`/api/residents/${editingResident.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            handle: clean,
            comments: Number(formComments) || 1,
            note: formNote,
            color: formColor,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setFormError(data.error || 'Could not update house.');
          return;
        }
        setResidents((prev) => prev.map((r) => (r.id === data.resident.id ? data.resident : r)));
        setSelectedId(data.resident.id);
        setModalOpen(false);
        engineRef.current?.setSelectedResident(data.resident.id);
        engineRef.current?.focusResident(data.resident.id);
        if (data.leveledUp) {
          soundFX.playLevelUp(data.resident.level);
          engineRef.current?.celebrateResident(data.resident.id);
          showToast(`@${data.resident.handle} upgraded to Level ${data.resident.level}!`, 'success');
        } else {
          soundFX.playPop();
          showToast(`Updated @${data.resident.handle}`, 'success');
        }
      } else {
        const res = await fetch('/api/residents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            handle: clean,
            comments: Number(formComments) || 1,
            note: formNote,
            color: formColor,
            plotId: targetPlotId,
            mode: 'add_comments',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setFormError(data.error || 'Could not save house.');
          return;
        }
        await reloadResidents();
        setSelectedId(data.resident.id);
        setModalOpen(false);
        engineRef.current?.setSelectedResident(data.resident.id);
        setTimeout(() => engineRef.current?.focusResident(data.resident.id), 60);
        if (data.action === 'updated') {
          soundFX.playLevelUp(data.resident.level);
          showToast(
            `Added comments to @${data.resident.handle} → Level ${data.resident.level}!`,
            'success'
          );
        } else {
          soundFX.playAdd();
          showToast(`Built Level ${data.resident.level} house for @${data.resident.handle}!`, 'success');
        }
      }
    } catch {
      setFormError('Server request failed. Check your connection.');
    } finally {
      setSubmitting(false);
    }
  };

  const bulkPreviewCount = useMemo(() => {
    return bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#')).length;
  }, [bulkText]);

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!bulkPreviewCount) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/residents/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: bulkText }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Bulk add failed', 'error');
        return;
      }
      setResidents(data.residents);
      setStats(data.stats);
      setBulkText('');
      setModalOpen(false);
      soundFX.playLevelUp(5);
      showToast(
        `Added ${data.createdCount} new & updated ${data.updatedCount} commenters!`,
        'success'
      );
      if (data.touchedIds?.[0]) {
        engineRef.current?.focusResident(data.touchedIds[0]);
      }
    } catch {
      showToast('Server error during bulk add', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeltaComments = async (resident, delta) => {
    try {
      const res = await fetch(`/api/residents/${resident.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ delta }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Update failed', 'error');
        return;
      }
      setResidents((prev) => prev.map((r) => (r.id === data.resident.id ? data.resident : r)));
      if (data.leveledUp) {
        soundFX.playLevelUp(data.resident.level);
        engineRef.current?.celebrateResident(data.resident.id);
        showToast(`@${data.resident.handle} leveled up to LVL ${data.resident.level}!`, 'success');
      } else if (delta > 0) {
        soundFX.playPop();
        engineRef.current?.celebrateResident(data.resident.id);
        showToast(`@${data.resident.handle} now has ${data.resident.comments} comments!`);
      } else {
        soundFX.playPop();
      }
    } catch {
      showToast('Could not reach server', 'error');
    }
  };

  const handleDeleteResident = async (resident) => {
    if (!window.confirm(`Remove @${resident.handle}'s house from the city?`)) return;
    try {
      const res = await fetch(`/api/residents/${resident.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Delete failed', 'error');
        return;
      }
      setResidents((prev) => prev.filter((r) => r.id !== resident.id));
      if (selectedId === resident.id) {
        setSelectedId(null);
        engineRef.current?.setSelectedResident(null);
      }
      soundFX.playPop();
      showToast(`Removed @${resident.handle}`);
    } catch {
      showToast('Could not reach server', 'error');
    }
  };

  const handleDataAction = async (action, extra = {}) => {
    if (action === 'clear' && !window.confirm('Clear EVERY house from the server database?')) return;
    if (action === 'seed' && !window.confirm('Replace current residents with the 42 demo commenters?')) return;
    try {
      const res = await fetch('/api/residents/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...extra }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showToast(data.error || 'Action failed', 'error');
        return;
      }
      setResidents(data.residents);
      setStats(data.stats);
      setSelectedId(null);
      engineRef.current?.setSelectedResident(null);
      engineRef.current?.focusOverview();
      soundFX.playAdd();
      showToast(
        action === 'clear'
          ? 'City cleared!'
          : action === 'seed'
          ? 'Demo city restored!'
          : `Imported ${data.residents.length} houses!`,
        'success'
      );
    } catch {
      showToast('Server error', 'error');
    }
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const list = Array.isArray(json) ? json : json.residents;
      if (!Array.isArray(list)) {
        showToast('Invalid JSON format (expected residents array)', 'error');
        return;
      }
      await handleDataAction('import', { residents: list });
    } catch {
      showToast('Could not parse JSON file', 'error');
    }
  };

  const handlePlaceJump = (place) => {
    setPlacesOpen(false);
    const engine = engineRef.current;
    if (!engine) return;

    if (place === 'center') {
      engine.focusPoint(0, 4, 0, [72, 66, 128]);
    } else if (place === 'river') {
      engine.focusPoint(0, 2, layout.riverCenterBase, [155, 92, 145]);
    } else if (place === 'skyline') {
      const top = [...residents].sort((a, b) => b.comments - a.comments)[0];
      if (top) {
        setSelectedId(top.id);
        engine.setSelectedResident(top.id);
        engine.focusResident(top.id);
      } else {
        engine.focusOverview();
      }
    } else if (place === 'latest') {
      const latest = [...residents].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))[0];
      if (latest) {
        setSelectedId(latest.id);
        engine.setSelectedResident(latest.id);
        engine.focusResident(latest.id);
      }
    } else if (place === 'random') {
      if (residents.length) {
        const pick = residents[Math.floor(Math.random() * residents.length)];
        setSelectedId(pick.id);
        engine.setSelectedResident(pick.id);
        engine.focusResident(pick.id);
      }
    } else if (place === 'empty') {
      const occupied = new Set(residents.map((r) => r.plotId));
      const open = layout.plots.find((p) => !occupied.has(p.id));
      if (open) {
        engine.focusPlot(open.id);
        showToast(`Next open lot: ${open.address}`);
      } else {
        showToast('All city plots are full!', 'error');
      }
    }
  };

  const handleReaction = (emoji) => {
    engineRef.current?.triggerReaction(emoji);
    const id = `${Date.now()}_${Math.random()}`;
    const leftPct = 36 + Math.random() * 28;
    setFloatingEmojis((prev) => [...prev.slice(-10), { id, emoji, leftPct }]);
    setTimeout(() => {
      setFloatingEmojis((prev) => prev.filter((x) => x.id !== id));
    }, 1550);
  };

  // Filtered & sorted list for Manage drawer
  const sortedResidents = useMemo(() => {
    const q = drawerFilter.trim().replace(/^@+/, '').toLowerCase();
    const list = q
      ? residents.filter((r) => r.handle.toLowerCase().includes(q))
      : [...residents];

    list.sort((a, b) => {
      if (drawerSort === 'comments') return b.comments - a.comments;
      if (drawerSort === 'name') return a.handle.localeCompare(b.handle);
      if (drawerSort === 'newest') return (b.createdAt || '').localeCompare(a.createdAt || '');
      return b.level - a.level || b.comments - a.comments;
    });
    return list;
  }, [residents, drawerFilter, drawerSort]);

  const previewLevel = commentsToLevel(formComments);
  const previewMeta = LEVELS[previewLevel];
  const targetPlotObj = targetPlotId ? layout.plotMap.get(targetPlotId) : null;
  const openPlotsRemaining = Math.max(0, layout.plots.length - residents.length);

  return (
    <>
      <div ref={canvasWrapRef} id="canvas-wrap" aria-label="YouTube House 3D City" />
      <div ref={labelsRef} id="labels-layer" />
      <div id="fx-layer" aria-hidden="true">
        {floatingEmojis.map((fx) => (
          <span key={fx.id} className="floating-emoji" style={{ left: `${fx.leftPct}%` }}>
            {fx.emoji}
          </span>
        ))}
      </div>

      {/* Aerial Mode Top Bar */}
      {mode === 'aerial' && (
        <header className="top-bar">
          <div className="brand-group">
            <div className="brand-logo" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none">
                <path d="M12 3.2L3 10.6h2.8V20h12.4v-9.4H21L12 3.2z" fill="currentColor" />
                <path d="M10.2 11.4l5.2 3-5.2 3v-6z" fill="#ff4e3a" />
              </svg>
            </div>
            <span className="brand-name">YouTube House</span>
            <span className="stat-pill">
              {stats.houses} houses · {stats.totalComments} comments
            </span>
          </div>

          <button
            className="pill-btn"
            onClick={() => {
              setDrawerOpen(true);
              setPlacesOpen(false);
              reloadResidents().catch(() => {});
            }}
            title="Manage all residents"
          >
            <span aria-hidden="true">📋</span>
            <span className="hide-sm">List</span>
          </button>

          <button
            className="pill-btn icon-only"
            onClick={handleToggleSound}
            title="Toggle sound effects"
            aria-label="Toggle sound effects"
          >
            <span aria-hidden="true">{soundOn ? '🔊' : '🔇'}</span>
          </button>

          <button
            className="pill-btn icon-only info-btn"
            onClick={() => setInfoOpen(true)}
            title="How levels work"
            aria-label="How levels work"
          >
            i
          </button>

          <div className="cta-wrap">
            {isAdmin ? (
              <button className="cta-btn" onClick={() => openAddModal(null)}>
                <span aria-hidden="true">🔑</span>
                <span>Add House</span>
              </button>
            ) : (
              <Link href="/admin" className="cta-btn" style={{ textDecoration: 'none' }}>
                <span aria-hidden="true">🔐</span>
                <span>Admin</span>
              </Link>
            )}
            <div className="cta-tooltip">
              {isAdmin
                ? '1 comment = +1 level · Max Level 5 skyscraper ✨'
                : 'Admin key required to add or level up houses ✨'}
            </div>
          </div>

          {isAdmin && (
            <Link href="/admin" className="pill-btn" style={{ textDecoration: 'none' }} title="Open Admin Console">
              <span aria-hidden="true">⚙️</span>
              <span className="hide-sm">Admin</span>
            </Link>
          )}

          <form className="search-wrap" onSubmit={handleSearchSubmit}>
            <span className="search-home" aria-hidden="true">🏠</span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 160)}
              placeholder="Search @youtube handle..."
              aria-label="Search YouTube handle"
            />
            <button type="submit" className="search-go" title="Find house" aria-label="Find house">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round">
                <circle cx="11" cy="11" r="6.5" />
                <path d="M16 16l4.2 4.2" />
              </svg>
            </button>

            {searchOpen && (
              <div className="search-results">
                {searchMatches.length ? (
                  searchMatches.map((r) => (
                    <button
                      type="button"
                      key={r.id}
                      className="search-item"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setSearchQuery(`@${r.handle}`);
                        setSearchOpen(false);
                        setSelectedId(r.id);
                        engineRef.current?.setSelectedResident(r.id);
                        engineRef.current?.focusResident(r.id);
                      }}
                    >
                      <span>@{r.handle}</span>
                      <span className={`level-badge lv${r.level}`}>LVL {r.level}</span>
                    </button>
                  ))
                ) : isAdmin ? (
                  <button
                    type="button"
                    className="search-item"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setFormHandle(normalizeHandle(searchQuery));
                      setTargetPlotId(null);
                      setEditingResident(null);
                      setModalTab('single');
                      setFormComments(1);
                      setModalOpen(true);
                      setSearchOpen(false);
                    }}
                  >
                    <span>+ Add @{normalizeHandle(searchQuery) || 'handle'}</span>
                    <span className="level-badge lv1">NEW</span>
                  </button>
                ) : (
                  <div className="search-item" style={{ color: '#64748b', cursor: 'default' }}>
                    <span>No house found for “{searchQuery}”</span>
                  </div>
                )}
              </div>
            )}
          </form>
        </header>
      )}

      {/* Bottom Floating Dock (Aerial Mode) */}
      {mode === 'aerial' && (
        <nav className="bottom-dock" aria-label="City controls">
          <button
            className="dock-btn active"
            onClick={() => {
              setPlacesOpen(false);
              engineRef.current?.focusOverview();
            }}
          >
            <span aria-hidden="true">🗺️</span>
            <span>Full City</span>
          </button>
          <button
            className={`dock-btn ${dragMode === 'pan' ? 'active-soft' : ''}`}
            onClick={handleToggleDragMode}
            title="Switch Left-Drag between Glide (Pan) and Rotate (Orbit)"
          >
            <span aria-hidden="true">{dragMode === 'pan' ? '🖐️' : '🔄'}</span>
            <span>{dragMode === 'pan' ? 'Pan' : 'Orbit'}</span>
          </button>
          <button className={`dock-btn ${isNight ? 'active' : ''}`} onClick={handleToggleNight}>
            <span aria-hidden="true">{isNight ? '☀️' : '🌙'}</span>
            <span>{isNight ? 'Day' : 'Night'}</span>
          </button>
          <button
            className={`dock-btn ${placesOpen ? 'active' : ''}`}
            onClick={() => setPlacesOpen((v) => !v)}
          >
            <span aria-hidden="true">🧭</span>
            <span>Places</span>
          </button>
          <button className="dock-btn" onClick={() => engineRef.current?.setMode('explore')}>
            <span aria-hidden="true">🎮</span>
            <span>Explore</span>
          </button>
          <button className="dock-btn" onClick={() => engineRef.current?.setMode('heli')}>
            <span aria-hidden="true">🚁</span>
            <span>Helicopter</span>
          </button>
        </nav>
      )}

      {/* Subtle drone controls hint in aerial mode */}
      {mode === 'aerial' && (
        <div className="drone-hint">
          {dragMode === 'pan' ? 'Drag Move' : 'Drag Rotate'} · Right-Drag {dragMode === 'pan' ? 'Rotate' : 'Move'} · WASD / Arrows Glide · Q/E Altitude · Scroll Zoom
        </div>
      )}

      {/* Places Popover */}
      {mode === 'aerial' && placesOpen && (
        <div className="popover" role="menu">
          <div className="popover-title">Quick Destinations</div>
          <button className="popover-item" onClick={() => handlePlaceJump('center')}>🏛️ Central Plaza</button>
          <button className="popover-item" onClick={() => handlePlaceJump('skyline')}>🏙️ Top Level 5 Tower</button>
          <button className="popover-item" onClick={() => handlePlaceJump('river')}>🌉 River Bridges</button>
          <button className="popover-item" onClick={() => handlePlaceJump('latest')}>✨ Latest Commenter</button>
          <button className="popover-item" onClick={() => handlePlaceJump('random')}>🎲 Random House</button>
          <button className="popover-item" onClick={() => handlePlaceJump('empty')}>➕ Next Open Plot ({openPlotsRemaining} left)</button>
        </div>
      )}

      {/* Resident Inspector Card */}
      {mode === 'aerial' && selectedResident && (
        <aside className="inspector-card" aria-live="polite">
          <div className="inspector-head">
            <div>
              <div className="insp-handle">@{selectedResident.handle}</div>
              <div className="insp-meta">
                {layout.plotMap.get(selectedResident.plotId)?.address || 'City Plot'}
                {layout.plotMap.get(selectedResident.plotId)?.isRiverfront ? ' · Riverfront' : ''}
              </div>
            </div>
            <button
              className="close-x"
              onClick={() => {
                setSelectedId(null);
                engineRef.current?.setSelectedResident(null);
              }}
              aria-label="Close card"
            >
              ×
            </button>
          </div>

          <div className="insp-level-row">
            <span className={`level-badge lv${selectedResident.level}`}>
              LVL {selectedResident.level}
            </span>
            <span className="insp-building-name">{LEVELS[selectedResident.level]?.name}</span>
            <span className="insp-comments-count">
              {selectedResident.comments} {selectedResident.comments === 1 ? 'comment' : 'comments'}
            </span>
          </div>

          <div className="insp-progress" aria-label="Level progress">
            <div
              className="insp-progress-fill"
              style={{ width: `${Math.min(100, (selectedResident.level / MAX_LEVEL) * 100)}%` }}
            />
          </div>

          {selectedResident.note && (
            <blockquote className="insp-note">“{selectedResident.note}”</blockquote>
          )}

          {isAdmin && (
            <div className="insp-actions-primary">
              <button
                className="btn-solid-coral"
                onClick={() => handleDeltaComments(selectedResident, 1)}
              >
                +1 Comment
              </button>
              <button
                className="btn-soft"
                disabled={selectedResident.comments <= 1}
                onClick={() => handleDeltaComments(selectedResident, -1)}
              >
                −1
              </button>
            </div>
          )}

          <div className="insp-actions-secondary">
            {isAdmin && (
              <button className="btn-soft" onClick={() => openEditModal(selectedResident)}>
                Edit
              </button>
            )}
            <button
              className="btn-soft"
              onClick={() => engineRef.current?.driveToResident(selectedResident.id)}
            >
              Drive Here
            </button>
            {isAdmin && (
              <button
                className="btn-soft danger"
                onClick={() => handleDeleteResident(selectedResident)}
              >
                Delete
              </button>
            )}
          </div>
        </aside>
      )}

      {/* Street Explore & Helicopter HUD */}
      {mode !== 'aerial' && (
        <div className="hud-overlay">
          <div className="hud-top-left">
            <div className="hud-pill">
              {mode === 'heli'
                ? `Helicopter · ${speedKmh} km/h · ${altitude}m`
                : `Explorer · ${speedKmh} km/h`}
            </div>
            <div className="hud-pill hud-coins-pill">
              <span aria-hidden="true">★</span>
              <span>
                {stats.totalComments} comments · {stats.houses} houses
              </span>
            </div>
          </div>

          <div className="hud-reactions" aria-label="Emote reactions">
            {EMOJIS.map((em) => (
              <button
                key={em}
                className="react-btn"
                onClick={() => handleReaction(em)}
                title={`Send ${em}`}
              >
                {em}
              </button>
            ))}
          </div>

          <div className="hud-minimap-wrap">
            <canvas ref={minimapRef} id="minimap-canvas" width={144} height={144} />
            <span className="minimap-badge">Map</span>
          </div>

          {mode === 'explore' && (
            <button
              className="hud-vehicle-cta"
              onClick={() => {
                const nowInCar = engineRef.current?.toggleCar();
                if (typeof nowInCar === 'boolean') setInCar(nowInCar);
              }}
            >
              <span aria-hidden="true">{inCar ? '🚶' : '🚗'}</span>
              <span>{inCar ? 'Exit Car (E)' : 'Enter Car (E)'}</span>
            </button>
          )}

          <div className="hud-controls-hint">
            {mode === 'heli'
              ? 'WASD / Arrows Fly · E / Space Up · Q / Shift Down · Drag to Look'
              : 'WASD / Arrows Move · Shift Sprint · Space Jump · E Car · H Horn · Drag to Look'}
          </div>

          <div className="hud-right-actions">
            <button
              className="round-btn"
              title="Central Plaza"
              onClick={() => engineRef.current?.teleportHome()}
            >
              🏠
            </button>
            <button
              className="round-btn"
              title="Back to Full City"
              onClick={() => engineRef.current?.setMode('aerial')}
            >
              ✕
            </button>
            <button
              className="round-btn"
              title="Toggle Walk / Car"
              onClick={() => {
                if (mode !== 'explore') engineRef.current?.setMode('explore');
                else engineRef.current?.toggleCar();
              }}
            >
              {inCar ? '🚶' : '🚗'}
            </button>
            <button
              className="round-btn"
              title="Change car color"
              onClick={() => {
                const paint = engineRef.current?.cycleCarColor();
                if (paint) showToast(`Car paint: ${paint.name}`);
              }}
            >
              🎨
            </button>
            <button
              className="round-btn"
              title="Toggle Day / Night"
              onClick={handleToggleNight}
            >
              {isNight ? '☀️' : '🌙'}
            </button>
            <button
              className="round-btn"
              title="Turbo Boost!"
              onClick={() => engineRef.current?.triggerBoost()}
            >
              🚀
            </button>
            <button
              className={`round-btn ${mode === 'heli' ? 'active' : ''}`}
              title="Toggle Helicopter"
              onClick={() => engineRef.current?.setMode(mode === 'heli' ? 'explore' : 'heli')}
            >
              🚁
            </button>
          </div>
        </div>
      )}

      {/* Add / Edit / Bulk Modal */}
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editingResident ? `Edit @${editingResident.handle}` : 'Add Commenter House'}</h2>
              <button className="close-x" onClick={() => setModalOpen(false)} aria-label="Close">×</button>
            </div>

            {!editingResident && (
              <div className="modal-tabs">
                <button
                  type="button"
                  className={`tab-btn ${modalTab === 'single' ? 'active' : ''}`}
                  onClick={() => setModalTab('single')}
                >
                  Single Add
                </button>
                <button
                  type="button"
                  className={`tab-btn ${modalTab === 'bulk' ? 'active' : ''}`}
                  onClick={() => setModalTab('bulk')}
                >
                  Bulk Paste
                </button>
              </div>
            )}

            {modalTab === 'single' || editingResident ? (
              <form className="modal-form" onSubmit={handleSingleSubmit}>
                <label className="field">
                  <span>YouTube Handle</span>
                  <div className="handle-input-wrap">
                    <span className="at-prefix">@</span>
                    <input
                      type="text"
                      maxLength={40}
                      required
                      autoFocus
                      value={formHandle}
                      onChange={(e) => setFormHandle(e.target.value)}
                      placeholder="rahul_creates"
                    />
                  </div>
                </label>

                <div className="field-row">
                  <label className="field grow">
                    <span>Comments Count</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={formComments}
                      onChange={(e) => setFormComments(e.target.value)}
                    />
                  </label>
                  <div className="field level-preview-box">
                    <span>House Level (1 comment = 1 level)</span>
                    <div
                      className="level-preview"
                      style={{ background: previewMeta.badgeBg }}
                    >
                      LVL {previewLevel} · {previewMeta.name}
                    </div>
                  </div>
                </div>

                <div className="quick-levels">
                  {[1, 2, 3, 4, 5].map((lvl) => (
                    <button
                      type="button"
                      key={lvl}
                      className={`lvl-chip ${previewLevel === lvl ? 'active' : ''}`}
                      onClick={() => setFormComments(lvl)}
                    >
                      {lvl} · {LEVELS[lvl].shortName}
                    </button>
                  ))}
                </div>

                <label className="field">
                  <span>Latest Comment (optional)</span>
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="Build me a skyscraper by the river!"
                  />
                </label>

                <div className="field">
                  <span>Accent Color</span>
                  <div className="color-swatches">
                    {Object.values(COLOR_THEMES).map((theme) => (
                      <button
                        type="button"
                        key={theme.id}
                        title={theme.label}
                        className={`swatch-btn ${formColor === theme.id ? 'active' : ''}`}
                        style={{ background: theme.swatch }}
                        onClick={() => setFormColor(theme.id)}
                      />
                    ))}
                  </div>
                </div>

                <div className="plot-info-pill">
                  {editingResident
                    ? `Plot: ${layout.plotMap.get(editingResident.plotId)?.address || 'Assigned'}`
                    : targetPlotObj
                    ? `Selected Plot: ${targetPlotObj.address}${targetPlotObj.isRiverfront ? ' (Riverfront!)' : ''}`
                    : `Auto-assign nearest open plot to Central Plaza (${openPlotsRemaining} open)`}
                </div>

                {formError && <div className="form-error">{formError}</div>}

                <div className="modal-footer">
                  <button type="button" className="btn-soft" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn-solid-coral" disabled={submitting}>
                    {submitting
                      ? 'Saving...'
                      : editingResident
                      ? 'Save Changes'
                      : 'Place House'}
                  </button>
                </div>
              </form>
            ) : (
              <form className="modal-form" onSubmit={handleBulkSubmit}>
                <p className="bulk-help">
                  Paste one YouTube commenter per line. Add an optional comment count or message separated by <code>|</code>.
                  Repeating an existing handle automatically adds to their comment total!
                </p>
                <textarea
                  rows={7}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`@alex_gaming\n@priya_codes 3\n@rohit_vlogs | Build me a tall tower!\n@alex_gaming`}
                />
                <div className="plot-info-pill">
                  {bulkPreviewCount} {bulkPreviewCount === 1 ? 'line' : 'lines'} ready to save to server
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-soft" onClick={() => setModalOpen(false)}>
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-solid-coral"
                    disabled={submitting || !bulkPreviewCount}
                  >
                    {submitting ? 'Saving...' : 'Add All Commenters'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Manage Residents Drawer */}
      {drawerOpen && (
        <aside className="drawer" aria-label="Residents list">
          <div className="drawer-header">
            <div>
              <h2>Residents</h2>
              <p className="drawer-sub">
                {stats.houses} / {layout.plots.length} plots · {stats.totalComments} comments
              </p>
              <span className="server-pill">
                ● Redis Live{typeof redisPing === 'number' ? ` · ${redisPing}ms` : ''}
              </span>
            </div>
            <button className="close-x" onClick={() => setDrawerOpen(false)} aria-label="Close">×</button>
          </div>

          <div className="drawer-toolbar">
            <input
              type="text"
              value={drawerFilter}
              onChange={(e) => setDrawerFilter(e.target.value)}
              placeholder="Filter @handle..."
            />
            <select value={drawerSort} onChange={(e) => setDrawerSort(e.target.value)}>
              <option value="level">Highest Level</option>
              <option value="comments">Most Comments</option>
              <option value="newest">Newest</option>
              <option value="name">A → Z</option>
            </select>
          </div>

          <div className="level-breakdown">
            {[5, 4, 3, 2, 1].map((lvl) => (
              <span key={lvl} className="bd-chip">
                L{lvl}: {stats.byLevel[lvl] || 0}
              </span>
            ))}
          </div>

          <div className="drawer-list">
            {sortedResidents.map((r) => (
              <div key={r.id} className="res-row">
                <button
                  type="button"
                  className="res-row-main"
                  onClick={() => {
                    setDrawerOpen(false);
                    setSelectedId(r.id);
                    engineRef.current?.setSelectedResident(r.id);
                    engineRef.current?.focusResident(r.id);
                  }}
                >
                  <div className="res-row-handle">@{r.handle}</div>
                  <div className="res-row-meta">
                    LVL {r.level} · {r.comments} {r.comments === 1 ? 'comment' : 'comments'} ·{' '}
                    {layout.plotMap.get(r.plotId)?.blockLabel || ''}
                  </div>
                </button>
                <span className={`level-badge lv${r.level}`}>L{r.level}</span>
                {isAdmin && (
                  <button
                    type="button"
                    className="mini-btn plus"
                    title="Add +1 comment"
                    onClick={() => handleDeltaComments(r, 1)}
                  >
                    +1
                  </button>
                )}
              </div>
            ))}
            {!sortedResidents.length && (
              <div className="plot-info-pill" style={{ textAlign: 'center', marginTop: 12 }}>
                No residents yet. Add houses via <strong>/admin</strong>!
              </div>
            )}
          </div>

          {isAdmin ? (
            <div className="drawer-footer">
              <a className="btn-soft" href="/api/residents/data" download="youtube-house-city.json">
                Export JSON
              </a>
              <label className="btn-soft" style={{ cursor: 'pointer' }}>
                Import JSON
                <input type="file" accept=".json,application/json" hidden onChange={handleImportFile} />
              </label>
              <button type="button" className="btn-soft" onClick={() => handleDataAction('seed')}>
                Load Demo
              </button>
              <button type="button" className="btn-soft danger" onClick={() => handleDataAction('clear')}>
                Clear All
              </button>
            </div>
          ) : (
            <div className="drawer-footer" style={{ gridTemplateColumns: '1fr' }}>
              <Link href="/admin" className="btn-solid-coral" style={{ textAlign: 'center', textDecoration: 'none' }}>
                🔐 Open /admin to Manage Houses
              </Link>
            </div>
          )}
        </aside>
      )}

      {/* Info Modal */}
      {infoOpen && (
        <div className="modal-backdrop" onClick={() => setInfoOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>How YouTube House Works</h2>
              <button className="close-x" onClick={() => setInfoOpen(false)} aria-label="Close">×</button>
            </div>
            <p className="info-lead">
              Every YouTube comment adds <strong>+1 level</strong> to a viewer’s house, manually managed by you and synced live with <strong>Redis</strong>.
            </p>
            <div className="level-guide-list">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <div key={lvl} className="guide-row">
                  <span className={`level-badge lv${lvl}`}>LVL {lvl}</span>
                  <div>
                    <strong>{LEVELS[lvl].name}</strong> — {lvl === 5 ? '5+ comments' : `${lvl} ${lvl === 1 ? 'comment' : 'comments'}`} · {LEVELS[lvl].description}
                  </div>
                </div>
              ))}
            </div>
            <div className="info-tips">
              <strong>Pro Tips:</strong> Click any house to give <strong>+1 Comment</strong>. Click any <strong>open green plot</strong> to build right there. Switch to <strong>Explore</strong> to drive through the grand avenues, or <strong>Helicopter</strong> for cinematic YouTube flyovers!
            </div>
            <div className="modal-footer">
              <button className="btn-solid-coral" onClick={() => setInfoOpen(false)}>
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div className="toast-wrap" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            {t.text}
          </div>
        ))}
      </div>
    </>
  );
}
