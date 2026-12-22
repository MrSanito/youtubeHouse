'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';

function haptic(ms = 12) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(ms);
    }
  } catch {
    // Unsupported (e.g. iOS Safari) — silently ignore
  }
}

export default function MobileControls({
  mode,
  inCar,
  engineRef,
  driveStyle = 'pedals', // 'pedals' | 'joystick'
  opacity = 0.92,
  forceShow = false,
}) {
  const zoneRef = useRef(null);
  const joyPointerId = useRef(null);
  const joyOrigin = useRef({ x: 0, y: 0 });
  const [joyVisible, setJoyVisible] = useState(false);
  const [joyBase, setJoyBase] = useState({ x: 0, y: 0 });
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [autoSprint, setAutoSprint] = useState(false);
  const [sprintLocked, setSprintLocked] = useState(false);

  // Car pedal / steer multi-touch states
  const [steerState, setSteerState] = useState({ left: false, right: false });
  const [pedalState, setPedalState] = useState({ gas: false, brake: false });
  const [altState, setAltState] = useState({ up: false, down: false });

  const steerRef = useRef({ left: false, right: false });
  const pedalRef = useRef({ gas: false, brake: false });
  const altRef = useRef({ up: false, down: false });

  // Reset transient inputs when mode or vehicle state changes
  useEffect(() => {
    joyPointerId.current = null;
    setJoyVisible(false);
    setKnob({ x: 0, y: 0 });
    setAutoSprint(false);
    steerRef.current = { left: false, right: false };
    pedalRef.current = { gas: false, brake: false };
    altRef.current = { up: false, down: false };
    setSteerState({ left: false, right: false });
    setPedalState({ gas: false, brake: false });
    setAltState({ up: false, down: false });
    engineRef.current?.setVirtualInput({
      forward: 0,
      strafe: 0,
      turn: 0,
      throttle: 0,
      steer: 0,
      up: 0,
      cameraRelative: mode === 'explore' && !inCar,
    });
  }, [mode, inCar, engineRef]);

  const applySteer = (side, pressed) => {
    steerRef.current = { ...steerRef.current, [side]: pressed };
    setSteerState(steerRef.current);
    const val = (steerRef.current.left ? 1 : 0) - (steerRef.current.right ? 1 : 0);
    engineRef.current?.setVirtualInput({ steer: val });
    if (pressed) haptic(10);
  };

  const applyPedal = (which, pressed) => {
    pedalRef.current = { ...pedalRef.current, [which]: pressed };
    setPedalState(pedalRef.current);
    const val = (pedalRef.current.gas ? 1 : 0) - (pedalRef.current.brake ? 1 : 0);
    engineRef.current?.setVirtualInput({ throttle: val });
    if (pressed) haptic(12);
  };

  const applyAlt = (which, pressed) => {
    altRef.current = { ...altRef.current, [which]: pressed };
    setAltState(altRef.current);
    const val = (altRef.current.up ? 1 : 0) - (altRef.current.down ? 1 : 0);
    engineRef.current?.setVirtualInput({ up: val });
    if (pressed) haptic(10);
  };

  // Floating dynamic virtual joystick (spawns right under your left thumb!)
  const DEADZONE = 0.12;
  const MAX_R = 46;

  const updateJoystick = useCallback(
    (clientX, clientY) => {
      let dx = clientX - joyOrigin.current.x;
      let dy = clientY - joyOrigin.current.y;
      const dist = Math.hypot(dx, dy);
      if (dist > MAX_R && dist > 0) {
        dx = (dx / dist) * MAX_R;
        dy = (dy / dist) * MAX_R;
      }
      setKnob({ x: dx, y: dy });

      const mag = Math.min(1, dist / MAX_R);
      if (mag < DEADZONE) {
        setAutoSprint(false);
        engineRef.current?.setVirtualInput({
          forward: 0,
          strafe: 0,
          turn: 0,
          autoSprint: false,
        });
        return;
      }
      const norm = (mag - DEADZONE) / (1 - DEADZONE);
      const nx = (dx / (dist || 1)) * norm;
      const ny = (dy / (dist || 1)) * norm;

      if (mode === 'explore' && !inCar) {
        // Human mode: camera-relative analog movement + outer-ring auto-sprint!
        const sprintOuter = mag > 0.88;
        setAutoSprint(sprintOuter);
        engineRef.current?.setVirtualInput({
          forward: -ny,
          strafe: nx,
          turn: 0,
          cameraRelative: true,
          autoSprint: sprintOuter,
        });
      } else {
        // Car (joystick mode) or Helicopter: up/down = forward/reverse, left/right = yaw/turn
        setAutoSprint(false);
        engineRef.current?.setVirtualInput({
          forward: -ny,
          turn: -nx,
          cameraRelative: false,
        });
      }
    },
    [engineRef, mode, inCar]
  );

  const onZoneDown = (e) => {
    e.stopPropagation();
    if (joyPointerId.current !== null) return;
    const rect = zoneRef.current?.getBoundingClientRect();
    if (!rect) return;
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    // Keep ring nicely inside the zone margins
    const ox = Math.max(58, Math.min(rect.width - 58, e.clientX - rect.left));
    const oy = Math.max(58, Math.min(rect.height - 58, e.clientY - rect.top));
    joyOrigin.current = { x: rect.left + ox, y: rect.top + oy };
    setJoyBase({ x: ox, y: oy });
    setJoyVisible(true);
    setKnob({ x: 0, y: 0 });
    haptic(8);
  };

  const onZoneMove = (e) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    updateJoystick(e.clientX, e.clientY);
  };

  const onZoneUp = (e) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    joyPointerId.current = null;
    setJoyVisible(false);
    setKnob({ x: 0, y: 0 });
    setAutoSprint(false);
    engineRef.current?.setVirtualInput({
      forward: 0,
      strafe: 0,
      turn: 0,
      autoSprint: false,
    });
  };

  const toggleSprintLock = () => {
    const next = !sprintLocked;
    setSprintLocked(next);
    engineRef.current?.setVirtualInput({ sprint: next });
    haptic(14);
  };

  const useCarPedals = mode === 'explore' && inCar && driveStyle === 'pedals';

  return (
    <div
      className={`touch-controls ${forceShow ? 'force-visible' : ''}`}
      style={{ opacity }}
      aria-label="Mobile touch controls"
    >
      {/* LEFT THUMB: Car Steer Buttons OR Floating Dynamic Analog Joystick */}
      {useCarPedals ? (
        <div className="car-steer-pad" role="group" aria-label="Steering">
          <button
            type="button"
            className={`steer-btn ${steerState.left ? 'is-pressed' : ''}`}
            onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applySteer('left', true); }}
            onPointerUp={(e) => { e.stopPropagation(); applySteer('left', false); }}
            onPointerCancel={() => applySteer('left', false)}
            aria-label="Steer Left"
          >
            ◀
          </button>
          <button
            type="button"
            className={`steer-btn ${steerState.right ? 'is-pressed' : ''}`}
            onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applySteer('right', true); }}
            onPointerUp={(e) => { e.stopPropagation(); applySteer('right', false); }}
            onPointerCancel={() => applySteer('right', false)}
            aria-label="Steer Right"
          >
            ▶
          </button>
        </div>
      ) : (
        <div
          ref={zoneRef}
          className="joy-float-zone"
          onPointerDown={onZoneDown}
          onPointerMove={onZoneMove}
          onPointerUp={onZoneUp}
          onPointerCancel={onZoneUp}
        >
          {/* Subtle resting guide ring when thumb isn't down */}
          {!joyVisible && (
            <div className="joy-pad joy-idle" aria-hidden="true">
              <div className="joy-cross">
                <span>▲</span>
                <span>▼</span>
                <span>◀</span>
                <span>▶</span>
              </div>
              <div className="joy-knob" />
            </div>
          )}

          {/* Active floating ring positioned right under thumb! */}
          {joyVisible && (
            <div
              className={`joy-pad is-active ${autoSprint ? 'is-sprint' : ''}`}
              style={{
                position: 'absolute',
                left: `${joyBase.x}px`,
                top: `${joyBase.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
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
          )}
        </div>
      )}

      {/* RIGHT THUMB: Context-aware action buttons & GTA-Mobile driving pedals */}
      <div className="touch-right-stack">
        {mode === 'heli' ? (
          <div className="touch-action-pad">
            <button
              type="button"
              className={`touch-btn ${altState.down ? 'active' : ''}`}
              onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applyAlt('down', true); }}
              onPointerUp={() => applyAlt('down', false)}
              onPointerCancel={() => applyAlt('down', false)}
              aria-label="Fly Down"
            >
              <span>▼</span>
              <small>Down</small>
            </button>
            <button
              type="button"
              className="touch-btn"
              onPointerDown={(e) => { e.stopPropagation(); haptic(18); engineRef.current?.triggerBoost(); }}
              aria-label="Turbo Boost"
            >
              <span>🚀</span>
              <small>Boost</small>
            </button>
            <button
              type="button"
              className={`touch-btn accent ${altState.up ? 'active' : ''}`}
              onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applyAlt('up', true); }}
              onPointerUp={() => applyAlt('up', false)}
              onPointerCancel={() => applyAlt('up', false)}
              aria-label="Fly Up"
            >
              <span>▲</span>
              <small>Up</small>
            </button>
          </div>
        ) : inCar ? (
          <>
            <div className="car-mini-row">
              <button
                type="button"
                className="touch-btn sm"
                onPointerDown={(e) => { e.stopPropagation(); haptic(20); engineRef.current?.triggerHorn(); }}
                aria-label="Car Horn"
              >
                <span>📣</span>
                <small>Horn</small>
              </button>
              <button
                type="button"
                className="touch-btn sm accent"
                onPointerDown={(e) => { e.stopPropagation(); haptic(20); engineRef.current?.triggerBoost(); }}
                aria-label="Turbo Boost"
              >
                <span>🚀</span>
                <small>Boost</small>
              </button>
            </div>
            {useCarPedals && (
              <div className="car-pedal-row">
                <button
                  type="button"
                  className={`pedal-btn brake ${pedalState.brake ? 'is-pressed' : ''}`}
                  onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applyPedal('brake', true); }}
                  onPointerUp={(e) => { e.stopPropagation(); applyPedal('brake', false); }}
                  onPointerCancel={() => applyPedal('brake', false)}
                  aria-label="Brake or Reverse"
                >
                  <span>▼</span>
                  <small>Brake</small>
                </button>
                <button
                  type="button"
                  className={`pedal-btn gas ${pedalState.gas ? 'is-pressed' : ''}`}
                  onPointerDown={(e) => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); applyPedal('gas', true); }}
                  onPointerUp={(e) => { e.stopPropagation(); applyPedal('gas', false); }}
                  onPointerCancel={() => applyPedal('gas', false)}
                  aria-label="Accelerate"
                >
                  <span>▲</span>
                  <small>Gas</small>
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="touch-action-pad">
            <button
              type="button"
              className="touch-btn sm"
              onPointerDown={(e) => { e.stopPropagation(); haptic(10); engineRef.current?.resetCameraBehind(); }}
              aria-label="Recenter Camera"
            >
              <span>🎯</span>
              <small>Cam</small>
            </button>
            <button
              type="button"
              className={`touch-btn ${sprintLocked || autoSprint ? 'active' : ''}`}
              onPointerDown={(e) => { e.stopPropagation(); toggleSprintLock(); }}
              aria-label="Toggle Sprint"
            >
              <span>⚡</span>
              <small>Run</small>
            </button>
            <button
              type="button"
              className="touch-btn accent"
              onPointerDown={(e) => { e.stopPropagation(); haptic(18); engineRef.current?.triggerJump(); }}
              aria-label="Jump"
            >
              <span>⤒</span>
              <small>Jump</small>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
