import React from 'react';

interface TopCompassProps {
  cameraYaw: number;
  trackedTarget: {
    label: string;
    distance: number;
    bearingRad: number;
  } | null;
}

const CARDINALS: Array<{ label: string; angleDeg: number; major?: boolean }> = [
  { label: 'N', angleDeg: 0, major: true },
  { label: 'NE', angleDeg: 45 },
  { label: 'E', angleDeg: 90, major: true },
  { label: 'SE', angleDeg: 135 },
  { label: 'S', angleDeg: 180, major: true },
  { label: 'SO', angleDeg: 225 },
  { label: 'O', angleDeg: 270, major: true },
  { label: 'NO', angleDeg: 315 },
];

function normalizeAngleDeg(deg: number): number {
  let d = deg % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export const TopCompass: React.FC<TopCompassProps> = React.memo(({ cameraYaw, trackedTarget }) => {
  // cameraYaw = 0 looks toward -Z (North = 0 deg)
  const headingDeg = (-cameraYaw * 180) / Math.PI;

  return (
    <div
      className="hidden md:flex fixed top-4 left-1/2 -translate-x-1/2 z-10 pointer-events-none flex-col items-center"
      aria-hidden="true"
    >
      <div className="relative w-72 h-8 rounded-lg bg-[#0d1410]/88 border border-white/12 overflow-hidden flex items-center justify-center shadow-lg">
        {/* Center notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0.5 h-2 bg-emerald-400" />

        {CARDINALS.map((c) => {
          const diff = normalizeAngleDeg(c.angleDeg - headingDeg);
          if (Math.abs(diff) > 82) return null;
          const leftPct = 50 + (diff / 82) * 46;
          return (
            <span
              key={c.label}
              className={`absolute font-mono-tabular -translate-x-1/2 ${
                c.major ? 'text-xs font-semibold text-[#f4f1ea]' : 'text-[10px] text-[#8b8980]'
              }`}
              style={{ left: `${leftPct}%` }}
            >
              {c.label}
            </span>
          );
        })}

        {/* Tracked waypoint indicator on compass tape */}
        {trackedTarget && (() => {
          const diffDeg = normalizeAngleDeg((trackedTarget.bearingRad * 180) / Math.PI);
          const clamped = Math.max(-78, Math.min(78, diffDeg));
          const leftPct = 50 + (clamped / 82) * 46;
          return (
            <div
              className="absolute bottom-0.5 -translate-x-1/2 flex flex-col items-center"
              style={{ left: `${leftPct}%` }}
            >
              <span className="w-2 h-2 rotate-45 bg-amber-400 border border-[#0d1410]" />
            </div>
          );
        })()}
      </div>
    </div>
  );
});
