'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  LEVELS,
  MAX_LEVEL,
  computeStats,
  normalizeHandle,
} from '@/lib/config';
import { getCityLayout } from '@/lib/cityLayout';
import { soundFX } from '@/lib/audio';
import { CityEngine } from '@/engine/cityEngine';
import MobileControls from './MobileControls';

const EMOJIS = ['👋', '❤️', '😂', '🎉', '🔥', '🎆'];

export default function YouTubeHouseApp({ initialData, initialFocusHandle = '' }) {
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
  const [soundOn, setSoundOn] = useState(true);
  const [inCar, setInCar] = useState(true);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [altitude, setAltitude] = useState(62);
  const [headlightMode, setHeadlightMode] = useState('low');

  // Overlays & popovers (pure public city viewer — zero admin UI on home)
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [placesOpen, setPlacesOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerFilter, setDrawerFilter] = useState('');
  const [drawerSort, setDrawerSort] = useState('level');
  const [floatingEmojis, setFloatingEmojis] = useState([]);

  // Mobile / Touch control preferences (persisted in localStorage)
  const [touchMenuOpen, setTouchMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [driveStyle, setDriveStyle] = useState('pedals'); // 'pedals' | 'joystick'
  const [camSens, setCamSens] = useState(1.0);
  const [invertY, setInvertY] = useState(false);
  const [ctrlOpacity, setCtrlOpacity] = useState(0.92);
  const [forceTouchUI, setForceTouchUI] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('yth_touch_prefs_v1');
      if (raw) {
        const p = JSON.parse(raw);
        if (p.driveStyle === 'pedals' || p.driveStyle === 'joystick') setDriveStyle(p.driveStyle);
        if (typeof p.camSens === 'number') setCamSens(p.camSens);
        if (typeof p.invertY === 'boolean') setInvertY(p.invertY);
        if (typeof p.ctrlOpacity === 'number') setCtrlOpacity(p.ctrlOpacity);
        if (typeof p.forceTouchUI === 'boolean') setForceTouchUI(p.forceTouchUI);
      }
    } catch {
      // ignore storage errors
    }
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  useEffect(() => {
    engineRef.current?.setCameraPrefs({ sensitivity: camSens, invertY });
    try {
      localStorage.setItem(
        'yth_touch_prefs_v1',
        JSON.stringify({ driveStyle, camSens, invertY, ctrlOpacity, forceTouchUI })
      );
    } catch {
      // ignore storage errors
    }
  }, [driveStyle, camSens, invertY, ctrlOpacity, forceTouchUI]);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen?.();
        try {
          await screen.orientation?.lock?.('landscape');
        } catch {
          // Optional — some browsers restrict orientation lock
        }
      } else {
        await document.exitFullscreen?.();
      }
    } catch {
      showToast('Fullscreen is not supported on this browser');
    }
  };

  const residentsRef = useRef(residents);
  useEffect(() => {
    residentsRef.current = residents;
  }, [residents]);

  const showToast = useCallback((text, kind = 'info') => {
    if (kind === 'success') toast.success(text);
    else if (kind === 'error') toast.error(text);
    else toast(text);
  }, []);

  const selectedResident = useMemo(
    () => residents.find((r) => r.id === selectedId) || null,
    [residents, selectedId]
  );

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
          const plot = layout.plotMap.get(plotId);
          showToast(`Open plot ${plot?.address || ''}`);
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
        onHeadlightChange: (hlMode) => {
          setHeadlightMode(hlMode);
          const label = hlMode === 'off' ? 'Headlights Drawn Down (OFF)' : hlMode === 'high' ? 'Headlights High Beam' : 'Headlights Low Beam';
          showToast(label);
        },
      },
    });

    engineRef.current = engine;
    engine.syncResidents(residentsRef.current, []);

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
  }, [layout, showToast, initialFocusHandle]);

  useEffect(() => {
    engineRef.current?.setMinimapCanvas(minimapRef.current);
  }, [mode]);

  useEffect(() => {
    engineRef.current?.syncResidents(residents, []);
    setStats(computeStats(residents));
  }, [residents]);

  const reloadResidents = async () => {
    try {
      const res = await fetch('/api/residents', { cache: 'no-store' });
      const data = await res.json();
      if (data.ok) {
        setResidents(data.residents);
        setStats(data.stats);
      }
    } catch {
      // ignore background refresh error
    }
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundFX.setEnabled(next);
    if (next) soundFX.playPop();
  };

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
      showToast(`No house found for @${normalizeHandle(searchQuery)}`, 'error');
    }
  };

  const handlePlaceJump = (place) => {
    setPlacesOpen(false);
    const engine = engineRef.current;
    if (!engine) return;

    if (place === 'ram') {
      engine.focusLandmark('ram_mandir');
    } else if (place === 'ram_darshan') {
      engine.viewRamDarshan();
    } else if (place === 'ram_walk') {
      engine.enterLandmark('ram_mandir');
    } else if (place === 'jama') {
      engine.focusLandmark('jama_masjid');
    } else if (place === 'jama_walk') {
      engine.enterLandmark('jama_masjid');
    } else if (place === 'center') {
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
      } else {
        showToast('No houses built yet');
      }
    } else if (place === 'random') {
      if (residents.length) {
        const pick = residents[Math.floor(Math.random() * residents.length)];
        setSelectedId(pick.id);
        engine.setSelectedResident(pick.id);
        engine.focusResident(pick.id);
      } else {
        showToast('No houses built yet');
      }
    } else if (place === 'empty') {
      const occupied = new Set(residents.map((r) => r.plotId));
      const open = layout.plots.find((p) => !occupied.has(p.id));
      if (open) {
        engine.focusPlot(open.id);
        showToast(`Open plot: ${open.address}`);
      } else {
        showToast('All city plots are occupied!', 'error');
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

      {/* Clean Public Top Bar (no admin UI on home) */}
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
              reloadResidents();
            }}
            title="View residents directory"
          >
            <span aria-hidden="true">📋</span>
            <span className="hide-sm">Residents</span>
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
            title="How house levels work"
            aria-label="How house levels work"
          >
            i
          </button>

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
                ) : (
                  <div className="search-item" style={{ color: '#64748b', cursor: 'default' }}>
                    <span>No house found yet</span>
                  </div>
                )}
              </div>
            )}
          </form>
        </header>
      )}

      {/* Bottom Floating Dock */}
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

      {mode === 'aerial' && (
        <div className="drone-hint">
          Drag to Move · WASD / Arrows Glide · Q/E Altitude · Scroll Zoom
        </div>
      )}

      {/* Places Popover */}
      {mode === 'aerial' && placesOpen && (
        <div className="popover" role="menu">
          <div className="popover-title">Landmarks &amp; Destinations</div>
          <button className="popover-item" onClick={() => handlePlaceJump('ram')}>🛕 Shri Ram Mandir (Ayodhya)</button>
          <button className="popover-item" onClick={() => handlePlaceJump('ram_darshan')}>🙏 Ram Lalla Darshan (Inside)</button>
          <button className="popover-item" onClick={() => handlePlaceJump('ram_walk')}>🚶 Walk from Front Gate</button>
          <button className="popover-item" onClick={() => handlePlaceJump('jama')}>🕌 Jama Masjid (Delhi)</button>
          <button className="popover-item" onClick={() => handlePlaceJump('jama_walk')}>🚶 Explore Jama Masjid</button>
          <button className="popover-item" onClick={() => handlePlaceJump('center')}>🏛️ Central Plaza</button>
          <button className="popover-item" onClick={() => handlePlaceJump('river')}>🌉 Middle River Bridges</button>
          <button className="popover-item" onClick={() => handlePlaceJump('skyline')}>🏙️ Top Level 5 Tower</button>
          <button className="popover-item" onClick={() => handlePlaceJump('latest')}>✨ Latest Commenter</button>
          <button className="popover-item" onClick={() => handlePlaceJump('random')}>🎲 Random House</button>
          <button className="popover-item" onClick={() => handlePlaceJump('empty')}>🌳 Open Plot ({openPlotsRemaining} left)</button>
        </div>
      )}

      {/* Read-only Resident Showcase Card */}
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

          <div className="insp-actions-secondary">
            <button
              className="btn-solid-coral"
              onClick={() => engineRef.current?.driveToResident(selectedResident.id)}
            >
              🚗 Drive Here
            </button>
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
              <button key={em} className="react-btn" onClick={() => handleReaction(em)} title={`Send ${em}`}>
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
              : inCar
              ? 'WASD Drive · Shift Nitro · Space Drift · L Lights · C Inside · E Exit'
              : 'WASD / Arrows Move · Shift Sprint · Space Jump · E Car · Drag to Look'}
          </div>

          <MobileControls
            mode={mode}
            inCar={inCar}
            engineRef={engineRef}
            driveStyle={driveStyle}
            opacity={ctrlOpacity}
            forceShow={forceTouchUI}
          />

          {touchMenuOpen && (
            <div className="touch-settings-card" onClick={(e) => e.stopPropagation()}>
              <div className="touch-settings-head">
                <strong>Phone Controls</strong>
                <button type="button" className="close-x" onClick={() => setTouchMenuOpen(false)}>×</button>
              </div>
              <div className="ts-row">
                <span>Driving</span>
                <div className="ts-seg">
                  <button
                    type="button"
                    className={driveStyle === 'pedals' ? 'active' : ''}
                    onClick={() => setDriveStyle('pedals')}
                  >
                    Pedals
                  </button>
                  <button
                    type="button"
                    className={driveStyle === 'joystick' ? 'active' : ''}
                    onClick={() => setDriveStyle('joystick')}
                  >
                    Joystick
                  </button>
                </div>
              </div>
              <label className="ts-row">
                <span>Look Sensitivity ({camSens.toFixed(1)}×)</span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.1}
                  value={camSens}
                  onChange={(e) => setCamSens(Number(e.target.value))}
                />
              </label>
              <label className="ts-row">
                <span>Opacity ({Math.round(ctrlOpacity * 100)}%)</span>
                <input
                  type="range"
                  min={0.45}
                  max={1.0}
                  step={0.05}
                  value={ctrlOpacity}
                  onChange={(e) => setCtrlOpacity(Number(e.target.value))}
                />
              </label>
              <label className="ts-check">
                <input type="checkbox" checked={invertY} onChange={(e) => setInvertY(e.target.checked)} />
                <span>Invert Vertical Look</span>
              </label>
              <label className="ts-check">
                <input type="checkbox" checked={forceTouchUI} onChange={(e) => setForceTouchUI(e.target.checked)} />
                <span>Always Show Touch Pad</span>
              </label>
              <div className="ts-tip">
                Tip: Push joystick to outer edge to auto-run · Pinch to zoom · Double-tap screen to recenter camera.
              </div>
            </div>
          )}

          <div className="hud-right-actions">
            <button className="round-btn" title="Central Plaza" onClick={() => engineRef.current?.teleportHome()}>
              🏠
            </button>
            <button className="round-btn" title="Back to Full City" onClick={() => { setTouchMenuOpen(false); engineRef.current?.setMode('aerial'); }}>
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
            {mode === 'explore' && inCar && (
              <>
                <button
                  className="round-btn"
                  title="Inside Car / Chase Camera (C)"
                  onClick={() => {
                    const cm = engineRef.current?.toggleCarCam();
                    if (cm) showToast(cm === 'cockpit' ? 'Interior Cockpit View' : 'Chase View');
                  }}
                >
                  🎥
                </button>
                <button
                  className={`round-btn ${headlightMode === 'off' ? '' : 'active'}`}
                  title={`Headlights: ${headlightMode.toUpperCase()} (L)`}
                  onClick={() => engineRef.current?.cycleHeadlights()}
                >
                  {headlightMode === 'off' ? '🌑' : headlightMode === 'high' ? '🔆' : '💡'}
                </button>
              </>
            )}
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
              title="Fullscreen + Landscape"
              onClick={handleToggleFullscreen}
            >
              {isFullscreen ? '🗗' : '⛶'}
            </button>
            <button
              className={`round-btn ${touchMenuOpen ? 'active' : ''}`}
              title="Phone Control Settings"
              onClick={() => setTouchMenuOpen((v) => !v)}
            >
              ⚙️
            </button>
            <button className="round-btn" title="Turbo Boost!" onClick={() => engineRef.current?.triggerBoost()}>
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

      {/* Read-only Residents Directory Drawer */}
      {drawerOpen && (
        <aside className="drawer" aria-label="Residents directory">
          <div className="drawer-header">
            <div>
              <h2>Residents</h2>
              <p className="drawer-sub">
                {stats.houses} / {layout.plots.length} plots · {stats.totalComments} comments
              </p>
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
              </div>
            ))}
            {!sortedResidents.length && (
              <div className="plot-info-pill" style={{ textAlign: 'center', marginTop: 12 }}>
                No residents have moved in yet.
              </div>
            )}
          </div>
        </aside>
      )}

      {/* Info Modal */}
      {infoOpen && (
        <div className="modal-backdrop" onClick={() => setInfoOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>How House Levels Work</h2>
              <button className="close-x" onClick={() => setInfoOpen(false)} aria-label="Close">×</button>
            </div>
            <p className="info-lead">
              Every YouTube comment adds <strong>+1 level</strong> to a viewer’s house, growing from a cozy cottage into a soaring glass skyscraper!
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
              <strong>Controls:</strong> Drag to pan across the city, scroll to zoom, and use WASD/Arrows to glide. Switch to <strong>Explore</strong> to drive through streets &amp; river bridges, or <strong>Helicopter</strong> to fly over the skyline!
            </div>
            <div className="modal-footer">
              <button className="btn-solid-coral" onClick={() => setInfoOpen(false)}>
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
