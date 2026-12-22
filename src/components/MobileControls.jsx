'use client';

import React, { useCallback, useRef, useState } from 'react';

export default function MobileControls({ mode, inCar, engineRef }) {
  const padRef = useRef(null);
  const pointerIdRef = useRef(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [sprintOn, setSprintOn] = useState(false);

  const sendVector = useCallback(
    (nx, ny) => {
      // Up on joystick (negative ny) = forward (+1), right (positive nx) = turn right (-1)
      engineRef.current?.setVirtualInput({
        forward: Math.max(-1, Math.min(1, -ny)),
        turn: Math.max(-1, Math.min(1, -nx)),
      });
    },
    [engineRef]
  );

  const updateFromEvent = useCallback(
    (e) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = rect.width * 0.36;
      let dx = e.clientX - cx;
      let dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxR && dist > 0) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }
      setKnob({ x: dx, y: dy });
      sendVector(dx / maxR, dy / maxR);
    },
    [sendVector]
  );

  const onDown = (e) => {
    e.stopPropagation();
    if (pointerIdRef.current !== null) return;
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setActive(true);
    updateFromEvent(e);
  };

  const onMove = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    updateFromEvent(e);
  };

  const onUp = (e) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    sendVector(0, 0);
  };

  const setAlt = (val) => engineRef.current?.setVirtualInput({ up: val });

  const toggleSprint = () => {
    const next = !sprintOn;
    setSprintOn(next);
    engineRef.current?.setVirtualInput({ sprint: next });
  };

  return (
    <div className="touch-controls" aria-label="Touch controls">
      {/* Left Thumb Analog Joystick */}
      <div
        ref={padRef}
        className={`joy-pad ${active ? 'is-active' : ''}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <div className="joy-cross" aria-hidden="true">
          <span>▲</span>
          <span>▼</span>
          <span>◀</span>
          <span>▶</span>
        </div>
        <div
          className="joy-knob"
          style={{ transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)` }}
        />
      </div>

      {/* Right-side Thumb Context Action Pad */}
      <div className="touch-action-pad">
        {mode === 'heli' ? (
          <>
            <button
              type="button"
              className="touch-btn"
              onPointerDown={(e) => { e.stopPropagation(); setAlt(1); }}
              onPointerUp={() => setAlt(0)}
              onPointerCancel={() => setAlt(0)}
              onPointerLeave={() => setAlt(0)}
              aria-label="Fly Up"
            >
              <span>▲</span>
              <small>Up</small>
            </button>
            <button
              type="button"
              className="touch-btn"
              onPointerDown={(e) => { e.stopPropagation(); setAlt(-1); }}
              onPointerUp={() => setAlt(0)}
              onPointerCancel={() => setAlt(0)}
              onPointerLeave={() => setAlt(0)}
              aria-label="Fly Down"
            >
              <span>▼</span>
              <small>Down</small>
            </button>
          </>
        ) : inCar ? (
          <>
            <button
              type="button"
              className="touch-btn"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerHorn();
              }}
              aria-label="Car Horn"
            >
              <span>📣</span>
              <small>Horn</small>
            </button>
            <button
              type="button"
              className="touch-btn accent"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerBoost();
              }}
              aria-label="Turbo Boost"
            >
              <span>🚀</span>
              <small>Boost</small>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              className={`touch-btn ${sprintOn ? 'active' : ''}`}
              onPointerDown={(e) => {
                e.stopPropagation();
                toggleSprint();
              }}
              aria-label="Toggle Sprint"
            >
              <span>⚡</span>
              <small>Run</small>
            </button>
            <button
              type="button"
              className="touch-btn accent"
              onPointerDown={(e) => {
                e.stopPropagation();
                engineRef.current?.triggerJump();
              }}
              aria-label="Jump"
            >
              <span>⤒</span>
              <small>Jump</small>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
