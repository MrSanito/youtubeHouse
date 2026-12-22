'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  COLOR_THEMES,
  LEVELS,
  commentsToLevel,
  computeStats,
  normalizeHandle,
} from '@/lib/config';
import { getCityLayout } from '@/lib/cityLayout';

export default function AdminPanel({ initialAuthenticated, initialData, initialHealth }) {
  const layout = useMemo(() => getCityLayout(), []);
  const [authenticated, setAuthenticated] = useState(Boolean(initialAuthenticated));
  const [adminKeyInput, setAdminKeyInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [residents, setResidents] = useState(initialData?.residents || []);
  const [stats, setStats] = useState(initialData?.stats || computeStats([]));
  const [redisPing, setRedisPing] = useState(initialHealth?.pingMs ?? initialData?.pingMs ?? null);

  // Single Add / Edit state
  const [tab, setTab] = useState('single');
  const [editingId, setEditingId] = useState(null);
  const [handle, setHandle] = useState('');
  const [comments, setComments] = useState(1);
  const [note, setNote] = useState('');
  const [color, setColor] = useState('auto');
  const [plotChoice, setPlotChoice] = useState('');
  const [actionKeyConfirm, setActionKeyConfirm] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null); // { kind: 'ok'|'err', msg }

  // Table filter & sort
  const [filterQ, setFilterQ] = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const flash = (msg, kind = 'ok') => {
    setFeedback({ msg, kind });
    setTimeout(() => {
      setFeedback((cur) => (cur?.msg === msg ? null : cur));
    }, 3600);
  };

  const buildHeaders = () => {
    const h = { 'Content-Type': 'application/json' };
    if (actionKeyConfirm.trim()) h['x-admin-key'] = actionKeyConfirm.trim();
    return h;
  };

  const refreshData = async () => {
    const res = await fetch('/api/residents', { cache: 'no-store' });
    const data = await res.json();
    if (res.ok && data.ok) {
      setResidents(data.residents);
      setStats(data.stats);
      if (typeof data.pingMs === 'number') setRedisPing(data.pingMs);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: adminKeyInput }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setLoginError(data.error || 'Invalid admin key.');
        return;
      }
      setAuthenticated(true);
      setActionKeyConfirm(adminKeyInput.trim());
      setAdminKeyInput('');
      await refreshData();
    } catch {
      setLoginError('Could not reach server. Try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'DELETE' });
    setAuthenticated(false);
    setActionKeyConfirm('');
    setResidents([]);
    setStats(computeStats([]));
  };

  const handleSubmitSingle = async (e) => {
    e.preventDefault();
    const clean = normalizeHandle(handle);
    if (!clean) {
      flash('Enter a valid YouTube @handle.', 'err');
      return;
    }

    setSaving(true);
    try {
      if (editingId) {
        const res = await fetch(`/api/residents/${editingId}`, {
          method: 'PATCH',
          headers: buildHeaders(),
          body: JSON.stringify({
            handle: clean,
            comments: Number(comments) || 1,
            note,
            color,
            plotId: plotChoice || undefined,
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          setAuthenticated(false);
          setLoginError(data.error || 'Admin key validation failed.');
          return;
        }
        if (!res.ok || !data.ok) {
          flash(data.error || 'Failed to update resident.', 'err');
          return;
        }
        setResidents((prev) => prev.map((r) => (r.id === data.resident.id ? data.resident : r)));
        setStats(data.stats);
        setEditingId(null);
        setHandle('');
        setComments(1);
        setNote('');
        setColor('auto');
        setPlotChoice('');
        flash(`Updated @${data.resident.handle} (Level ${data.resident.level})!`);
      } else {
        const res = await fetch('/api/residents', {
          method: 'POST',
          headers: buildHeaders(),
          body: JSON.stringify({
            handle: clean,
            comments: Number(comments) || 1,
            note,
            color,
            plotId: plotChoice || null,
            mode: 'add_comments',
          }),
        });
        const data = await res.json();
        if (res.status === 401) {
          setAuthenticated(false);
          setLoginError(data.error || 'Admin key validation failed.');
          return;
        }
        if (!res.ok || !data.ok) {
          flash(data.error || 'Failed to add house.', 'err');
          return;
        }
        await refreshData();
        setHandle('');
        setComments(1);
        setNote('');
        setPlotChoice('');
        flash(
          data.action === 'updated'
            ? `Added comment(s) to @${data.resident.handle} → LVL ${data.resident.level}!`
            : `Built Level ${data.resident.level} house for @${data.resident.handle}!`
        );
      }
    } catch {
      flash('Server error while saving.', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkSubmit = async (e) => {
    e.preventDefault();
    if (!bulkText.trim()) return;
    setSaving(true);
    try {
      const res = await fetch('/api/residents/bulk', {
        method: 'POST',
        headers: buildHeaders(),
        body: JSON.stringify({ text: bulkText }),
      });
      const data = await res.json();
      if (res.status === 401) {
        setAuthenticated(false);
        setLoginError(data.error || 'Admin key validation failed.');
        return;
      }
      if (!res.ok || !data.ok) {
        flash(data.error || 'Bulk add failed.', 'err');
        return;
      }
      setResidents(data.residents);
      setStats(data.stats);
      setBulkText('');
      flash(`Saved ${data.createdCount} new & updated ${data.updatedCount} commenters!`);
    } catch {
      flash('Server error during bulk add.', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleDelta = async (resident, delta) => {
    const res = await fetch(`/api/residents/${resident.id}`, {
      method: 'PATCH',
      headers: buildHeaders(),
      body: JSON.stringify({ delta }),
    });
    const data = await res.json();
    if (res.status === 401) {
      setAuthenticated(false);
      setLoginError(data.error || 'Session expired.');
      return;
    }
    if (!res.ok || !data.ok) {
      flash(data.error || 'Update failed', 'err');
      return;
    }
    setResidents((prev) => prev.map((r) => (r.id === data.resident.id ? data.resident : r)));
    setStats(data.stats);
    flash(`@${data.resident.handle} → ${data.resident.comments} comments (LVL ${data.resident.level})`);
  };

  const handleDelete = async (resident) => {
    if (!window.confirm(`Delete @${resident.handle}'s house from Redis?`)) return;
    const res = await fetch(`/api/residents/${resident.id}`, {
      method: 'DELETE',
      headers: buildHeaders(),
    });
    const data = await res.json();
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (!res.ok || !data.ok) {
      flash(data.error || 'Delete failed', 'err');
      return;
    }
    setResidents((prev) => prev.filter((r) => r.id !== resident.id));
    setStats(data.stats);
    flash(`Removed @${resident.handle}`);
  };

  const handleDataAction = async (action, extra = {}) => {
    if (action === 'clear' && !window.confirm('Clear ALL houses from Redis?')) return;
    if (action === 'seed' && !window.confirm('Replace current residents with 42 demo commenters?')) return;
    const res = await fetch('/api/residents/data', {
      method: 'POST',
      headers: buildHeaders(),
      body: JSON.stringify({ action, ...extra }),
    });
    const data = await res.json();
    if (res.status === 401) {
      setAuthenticated(false);
      return;
    }
    if (!res.ok || !data.ok) {
      flash(data.error || 'Action failed', 'err');
      return;
    }
    setResidents(data.residents);
    setStats(data.stats);
    flash(
      action === 'clear'
        ? 'City cleared in Redis!'
        : action === 'seed'
        ? 'Loaded 42 demo houses into Redis!'
        : `Imported ${data.residents.length} houses into Redis!`
    );
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const list = Array.isArray(json) ? json : json.residents;
      if (!Array.isArray(list)) {
        flash('Invalid JSON (expected residents array).', 'err');
        return;
      }
      await handleDataAction('import', { residents: list });
    } catch {
      flash('Could not parse JSON file.', 'err');
    }
  };

  const startEdit = (r) => {
    setEditingId(r.id);
    setTab('single');
    setHandle(r.handle);
    setComments(r.comments);
    setNote(r.note || '');
    setColor(r.color || 'auto');
    setPlotChoice(r.plotId || '');
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const openPlots = useMemo(() => {
    const occupied = new Set(residents.map((r) => r.plotId));
    return layout.plots.filter((p) => !occupied.has(p.id) || p.id === plotChoice).slice(0, 60);
  }, [layout.plots, residents, plotChoice]);

  const filteredList = useMemo(() => {
    const q = filterQ.trim().replace(/^@+/, '').toLowerCase();
    const list = residents.filter((r) => {
      if (filterLevel !== 'all' && r.level !== Number(filterLevel)) return false;
      if (q && !r.handle.toLowerCase().includes(q)) return false;
      return true;
    });
    list.sort((a, b) => {
      if (sortBy === 'level') return b.level - a.level || b.comments - a.comments;
      if (sortBy === 'comments') return b.comments - a.comments;
      if (sortBy === 'name') return a.handle.localeCompare(b.handle);
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
    return list;
  }, [residents, filterQ, filterLevel, sortBy]);

  const previewLevel = commentsToLevel(comments);
  const previewMeta = LEVELS[previewLevel];
  const openCount = Math.max(0, layout.plots.length - residents.length);

  if (!authenticated) {
    return (
      <main className="admin-shell admin-auth-center">
        <div className="admin-auth-card">
          <div className="brand-logo" style={{ width: 42, height: 42, borderRadius: 14, marginBottom: 12 }}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none">
              <path d="M12 3.2L3 10.6h2.8V20h12.4v-9.4H21L12 3.2z" fill="currentColor" />
              <path d="M10.2 11.4l5.2 3-5.2 3v-6z" fill="#ff4e3a" />
            </svg>
          </div>
          <h1>YouTube House Admin</h1>
          <p className="admin-sub">
            Enter your server <code>ADMIN_KEY</code> to add, level up, or manage commenter houses in Redis.
          </p>
          <form onSubmit={handleLogin} className="modal-form" style={{ marginTop: 18 }}>
            <label className="field">
              <span>Admin Key</span>
              <input
                type="password"
                autoFocus
                required
                value={adminKeyInput}
                onChange={(e) => setAdminKeyInput(e.target.value)}
                placeholder="Enter admin key..."
              />
            </label>
            {loginError && <div className="form-error">{loginError}</div>}
            <button type="submit" className="btn-solid-coral" disabled={loggingIn}>
              {loggingIn ? 'Validating...' : 'Unlock Admin Console'}
            </button>
          </form>
          <div style={{ marginTop: 16, textAlign: 'center' }}>
            <Link href="/" className="admin-back-link">← Back to 3D City</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-shell">
      <div className="admin-container">
        <header className="admin-topbar">
          <div>
            <div className="admin-title-row">
              <h1>YouTube House · Admin</h1>
              <span className="server-pill">
                ● Redis Live{typeof redisPing === 'number' ? ` · ${redisPing}ms` : ''}
              </span>
            </div>
            <p className="admin-sub">
              Every write request is validated against <code>ADMIN_KEY</code> on the server.
            </p>
          </div>
          <div className="admin-topbar-actions">
            <Link href="/" className="btn-soft">🗺️ Open 3D City</Link>
            <button type="button" className="btn-soft danger" onClick={handleLogout}>
              Sign Out
            </button>
          </div>
        </header>

        {feedback && (
          <div className={`admin-banner ${feedback.kind === 'err' ? 'err' : 'ok'}`}>
            {feedback.msg}
          </div>
        )}

        <section className="admin-stats-grid">
          <div className="admin-stat-card">
            <span className="admin-stat-label">Houses Built</span>
            <strong>{stats.houses}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Total Comments</span>
            <strong>{stats.totalComments}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Open Plots Left</span>
            <strong>{openCount}</strong>
          </div>
          <div className="admin-stat-card">
            <span className="admin-stat-label">Levels (5 / 4 / 3 / 2 / 1)</span>
            <div className="admin-lv-pills">
              {[5, 4, 3, 2, 1].map((l) => (
                <span key={l} className={`level-badge lv${l}`}>L{l}: {stats.byLevel[l] || 0}</span>
              ))}
            </div>
          </div>
        </section>

        <div className="admin-main-grid">
          {/* Left: Add / Bulk Form */}
          <section className="admin-card">
            <div className="modal-header" style={{ marginBottom: 10 }}>
              <h2>{editingId ? 'Edit Resident' : 'Add Commenter House'}</h2>
              {editingId && (
                <button
                  type="button"
                  className="btn-soft"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => {
                    setEditingId(null);
                    setHandle('');
                    setComments(1);
                    setNote('');
                    setPlotChoice('');
                  }}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {!editingId && (
              <div className="modal-tabs">
                <button
                  type="button"
                  className={`tab-btn ${tab === 'single' ? 'active' : ''}`}
                  onClick={() => setTab('single')}
                >
                  Single Add
                </button>
                <button
                  type="button"
                  className={`tab-btn ${tab === 'bulk' ? 'active' : ''}`}
                  onClick={() => setTab('bulk')}
                >
                  Bulk Paste
                </button>
              </div>
            )}

            {tab === 'single' || editingId ? (
              <form className="modal-form" onSubmit={handleSubmitSingle}>
                <label className="field">
                  <span>YouTube Handle</span>
                  <div className="handle-input-wrap">
                    <span className="at-prefix">@</span>
                    <input
                      type="text"
                      required
                      maxLength={40}
                      value={handle}
                      onChange={(e) => setHandle(e.target.value)}
                      placeholder="rahul_creates"
                    />
                  </div>
                </label>

                <div className="field-row">
                  <label className="field grow">
                    <span>Comments</span>
                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                    />
                  </label>
                  <div className="field level-preview-box">
                    <span>House Level</span>
                    <div className="level-preview" style={{ background: previewMeta.badgeBg }}>
                      LVL {previewLevel} · {previewMeta.name}
                    </div>
                  </div>
                </div>

                <div className="quick-levels">
                  {[1, 2, 3, 4, 5].map((l) => (
                    <button
                      type="button"
                      key={l}
                      className={`lvl-chip ${previewLevel === l ? 'active' : ''}`}
                      onClick={() => setComments(l)}
                    >
                      {l} · {LEVELS[l].shortName}
                    </button>
                  ))}
                </div>

                <label className="field">
                  <span>Latest Comment (optional)</span>
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Build me a tower near the river!"
                  />
                </label>

                <label className="field">
                  <span>Plot Placement</span>
                  <select value={plotChoice} onChange={(e) => setPlotChoice(e.target.value)}>
                    <option value="">Auto-assign nearest riverfront/center plot</option>
                    {openPlots.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.address}{p.isRiverfront ? ' · Riverfront' : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="field">
                  <span>Accent Color</span>
                  <div className="color-swatches">
                    {Object.values(COLOR_THEMES).map((theme) => (
                      <button
                        type="button"
                        key={theme.id}
                        title={theme.label}
                        className={`swatch-btn ${color === theme.id ? 'active' : ''}`}
                        style={{ background: theme.swatch }}
                        onClick={() => setColor(theme.id)}
                      />
                    ))}
                  </div>
                </div>

                <label className="field">
                  <span>Admin Key (optional override / re-validate)</span>
                  <input
                    type="password"
                    value={actionKeyConfirm}
                    onChange={(e) => setActionKeyConfirm(e.target.value)}
                    placeholder="Uses active verified session if blank"
                  />
                </label>

                <button type="submit" className="btn-solid-coral" disabled={saving}>
                  {saving ? 'Validating & Saving...' : editingId ? 'Save Changes' : 'Validate & Place House'}
                </button>
              </form>
            ) : (
              <form className="modal-form" onSubmit={handleBulkSubmit}>
                <p className="bulk-help">
                  One commenter per line. Optional count or comment after <code>|</code>. Repeated handles stack automatically.
                </p>
                <textarea
                  rows={8}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={`@alex_gaming\n@priya_codes 3\n@rohit_vlogs | Riverfront please!\n@alex_gaming`}
                />
                <button type="submit" className="btn-solid-coral" disabled={saving || !bulkText.trim()}>
                  {saving ? 'Validating & Saving...' : 'Add All to Redis'}
                </button>
              </form>
            )}
          </section>

          {/* Right: Live Redis Table */}
          <section className="admin-card admin-table-card">
            <div className="admin-table-head">
              <h2>Residents ({filteredList.length})</h2>
              <div className="admin-data-btns">
                <a className="btn-soft" href="/api/residents/data" download="youtube-house-city.json">
                  Export
                </a>
                <label className="btn-soft" style={{ cursor: 'pointer' }}>
                  Import
                  <input type="file" accept=".json,application/json" hidden onChange={handleImportFile} />
                </label>
                <button type="button" className="btn-soft" onClick={() => handleDataAction('seed')}>
                  Load Demo
                </button>
                <button type="button" className="btn-soft danger" onClick={() => handleDataAction('clear')}>
                  Clear All
                </button>
              </div>
            </div>

            <div className="drawer-toolbar" style={{ padding: '10px 0' }}>
              <input
                type="text"
                value={filterQ}
                onChange={(e) => setFilterQ(e.target.value)}
                placeholder="Search @handle..."
              />
              <select value={filterLevel} onChange={(e) => setFilterLevel(e.target.value)}>
                <option value="all">All Levels</option>
                {[5, 4, 3, 2, 1].map((l) => (
                  <option key={l} value={l}>Level {l}</option>
                ))}
              </select>
              <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="newest">Recent</option>
                <option value="level">Level</option>
                <option value="comments">Comments</option>
                <option value="name">A → Z</option>
              </select>
            </div>

            <div className="admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Handle</th>
                    <th>Level</th>
                    <th>Comments</th>
                    <th>Plot</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredList.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="tbl-handle">@{r.handle}</div>
                        {r.note && <div className="tbl-note">{r.note}</div>}
                      </td>
                      <td>
                        <span className={`level-badge lv${r.level}`}>LVL {r.level}</span>
                      </td>
                      <td><strong>{r.comments}</strong></td>
                      <td className="tbl-plot">{layout.plotMap.get(r.plotId)?.blockLabel || r.plotId}</td>
                      <td>
                        <div className="tbl-actions">
                          <button type="button" className="mini-btn plus" onClick={() => handleDelta(r, 1)}>+1</button>
                          <button type="button" className="mini-btn" disabled={r.comments <= 1} onClick={() => handleDelta(r, -1)}>−1</button>
                          <button type="button" className="mini-btn" onClick={() => startEdit(r)}>Edit</button>
                          <Link href={`/?focus=${encodeURIComponent(r.handle)}`} className="mini-btn link-btn">View</Link>
                          <button type="button" className="mini-btn del" onClick={() => handleDelete(r)}>×</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!filteredList.length && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: '#64748b' }}>
                        No residents yet. Add your first YouTube commenter on the left!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
