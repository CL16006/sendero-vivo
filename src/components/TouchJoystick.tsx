import React, { useCallback, useEffect, useRef, useState } from 'react';

interface TouchJoystickProps {
  onMove: (x: number, z: number) => void;
  className?: string;
}

const BASE_SIZE = 112;
const KNOB_SIZE = 48;
const EDGE_PADDING = 8;
const DEAD_ZONE = 0.14;

/**
 * Analog thumbstick for touch devices.
 *
 * Emits values in the same space as `WorldEngine.setVirtualMove`: x is
 * strafe (right positive) and z is forward/back (down/back positive), with a
 * magnitude clamped to 1. Uses pointer capture so releasing or sliding the
 * finger off the base always stops the player.
 */
export const TouchJoystick: React.FC<TouchJoystickProps> = ({ onMove, className = '' }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  useEffect(() => {
    onMoveRef.current = onMove;
  }, [onMove]);

  // Always stop movement when the control unmounts.
  useEffect(
    () => () => {
      onMoveRef.current(0, 0);
    },
    [],
  );

  const applyFromPointer = useCallback((clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;

    const rect = base.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const radius = Math.min(rect.width, rect.height) / 2 - KNOB_SIZE / 2 - EDGE_PADDING;
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    const distance = Math.hypot(dx, dy);

    if (distance > radius) {
      dx = (dx / distance) * radius;
      dy = (dy / distance) * radius;
    }

    setKnob({ x: dx, y: dy });

    const normX = dx / radius;
    const normZ = dy / radius;
    const magnitude = Math.hypot(normX, normZ);

    if (magnitude < DEAD_ZONE) {
      onMoveRef.current(0, 0);
      return;
    }

    // Rescale after the dead zone so the first pixels of travel are smooth.
    const scaled = (magnitude - DEAD_ZONE) / (1 - DEAD_ZONE);
    onMoveRef.current((normX / magnitude) * scaled, (normZ / magnitude) * scaled);
  }, []);

  const stop = useCallback((event?: React.PointerEvent<HTMLDivElement>) => {
    const base = baseRef.current;
    if (event && base) {
      try {
        if (base.hasPointerCapture(event.pointerId)) {
          base.releasePointerCapture(event.pointerId);
        }
      } catch {
        // Pointer capture is best-effort; releasing is safe to skip.
      }
    }
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMoveRef.current(0, 0);
  }, []);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== null) return;
    event.preventDefault();
    pointerIdRef.current = event.pointerId;
    try {
      baseRef.current?.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers reject capture for synthetic or stale pointers.
    }
    applyFromPointer(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerIdRef.current) return;
    event.preventDefault();
    applyFromPointer(event.clientX, event.clientY);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerIdRef.current) return;
    stop(event);
  };

  const handleLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerIdRef.current) return;
    stop();
  };

  return (
    <div
      className={`relative touch-none select-none ${className}`}
      style={{ width: BASE_SIZE, height: BASE_SIZE }}
    >
      <div
        ref={baseRef}
        role="group"
        aria-label="Joystick de movimiento"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={handleLostPointerCapture}
        className="absolute inset-0 rounded-full bg-[#0e1511]/92 border border-white/15 shadow-2xl"
      >
        <div className="absolute inset-2 rounded-full border border-white/10" aria-hidden="true" />
        <div
          className="absolute left-1/2 top-1/2 h-px w-2/3 -translate-x-1/2 -translate-y-1/2 bg-white/8"
          aria-hidden="true"
        />
        <div
          className="absolute left-1/2 top-1/2 h-2/3 w-px -translate-x-1/2 -translate-y-1/2 bg-white/8"
          aria-hidden="true"
        />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 rounded-full bg-[#152019] border border-emerald-400/70 shadow-[0_4px_14px_rgba(0,0,0,0.5)] transition-transform duration-100 motion-reduce:transition-none"
          style={{
            width: KNOB_SIZE,
            height: KNOB_SIZE,
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          }}
        >
          <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-300/90" />
        </div>
      </div>
    </div>
  );
};
