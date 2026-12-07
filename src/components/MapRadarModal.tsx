import React from 'react';
import { Wind, X } from 'lucide-react';
import { ActiveEventSnapshot, BiomeId, CameraTrapState } from '../game/types';
import {
  BIOME_LABELS,
  CANYON_CENTER_X,
  CANYON_CENTER_Z,
  COAST_CENTER_X,
  COAST_CENTER_Z,
  FIELD_CLUES,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  MISSION_INTERACTABLES,
  PLAYABLE_RADIUS,
  RESCUE_ANIMALS,
  SAMPLE_NODES,
  SPECIES_CATALOG,
  VOLCANO_CENTER_X,
  VOLCANO_CENTER_Z,
} from '../game/worldData';

interface MapRadarModalProps {
  open: boolean;
  playerX: number;
  playerZ: number;
  discoveredSpecies: string[];
  completedInteractables: string[];
  discoveredClues?: string[];
  collectedSamples?: string[];
  healedAnimals?: string[];
  cameraTraps?: CameraTrapState[];
  windAngleRad?: number;
  windStrength?: number;
  activeEvent?: ActiveEventSnapshot | null;
  onClose: () => void;
  onTrackTarget: (label: string, x: number, z: number) => void;
}

export const MapRadarModal: React.FC<MapRadarModalProps> = ({
  open,
  playerX,
  playerZ,
  discoveredSpecies,
  completedInteractables,
  discoveredClues = [],
  collectedSamples = [],
  healedAnimals = [],
  cameraTraps = [],
  windAngleRad = 0,
  windStrength = 0.5,
  activeEvent = null,
  onClose,
  onTrackTarget,
}) => {
  if (!open) return null;

  const size = 480;
  const half = size / 2;
  const scale = (half - 24) / PLAYABLE_RADIUS;
  const toSvg = (wx: number, wz: number) => ({
    x: half + wx * scale,
    y: half + wz * scale,
  });

  const playerPt = toSvg(playerX, playerZ);
  const lakePt = toSvg(LAKE_CENTER_X, LAKE_CENTER_Z);
  const campPt = toSvg(0, -2);
  const coastPt = toSvg(COAST_CENTER_X, COAST_CENTER_Z);
  const canyonPt = toSvg(CANYON_CENTER_X, CANYON_CENTER_Z);
  const volcanoPt = toSvg(VOLCANO_CENTER_X, VOLCANO_CENTER_Z);

  const windDeg = Math.round((windAngleRad * 180) / Math.PI);
  const claroPt = toSvg(-48, -48);
  const praderaPt = toSvg(54, -8);
  const bosquePt = toSvg(0, -12);

  const biomeHalos: Record<BiomeId, { x: number; y: number; r: number }> = {
    bosque: { x: bosquePt.x, y: bosquePt.y, r: 30 * scale },
    humedal: { x: lakePt.x, y: lakePt.y, r: 30 * scale },
    pradera: { x: praderaPt.x, y: praderaPt.y, r: 28 * scale },
    claro: { x: claroPt.x, y: claroPt.y, r: 28 * scale },
    canon: { x: canyonPt.x, y: canyonPt.y, r: 34 * scale },
    costa: { x: coastPt.x, y: coastPt.y, r: 34 * scale },
    volcan: { x: volcanoPt.x, y: volcanoPt.y, r: 46 * scale },
  };

  const eventRemaining = activeEvent ? Math.max(0, Math.ceil(activeEvent.remainingSec)) : 0;
  const eventPhaseTag =
    activeEvent?.phase === 'aviso'
      ? `Iniciando en ${eventRemaining}s`
      : activeEvent?.phase === 'post_evento'
        ? `Ventana ecológica activa (${eventRemaining}s)`
        : activeEvent
          ? `Fenómeno en curso (${eventRemaining}s)`
          : null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="Mapa Topográfico de la Reserva"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0e1511] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4f1ea]">
              Mapa Topográfico — 7 Biomas
            </h2>
            <p className="text-xs text-[#a5a399] mt-0.5">
              Pulsa cualquier especie, rastro, muestra, rescate o cámara trampa para fijarlo en la brújula
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-xs font-mono-tabular text-sky-300">
              <Wind
                className="w-4 h-4"
                style={{ transform: `rotate(${windDeg}deg)` }}
              />
              <span>Viento {Math.round(windStrength * 100)}%</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/6 text-[#d6d3c9] hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar mapa"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 flex flex-col items-center">
          {activeEvent && eventPhaseTag && (
            <div className="mb-3 w-full max-w-[460px] flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/5 border border-white/12 text-xs">
              <span className="font-semibold text-[#f4f1ea] truncate">{activeEvent.title}</span>
              <span className="font-mono-tabular text-emerald-300 shrink-0">{eventPhaseTag}</span>
            </div>
          )}

          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full max-w-[460px] aspect-square rounded-xl bg-[#09111a] border border-white/10"
          >
            {/* Playable island */}
            <circle
              cx={half}
              cy={half}
              r={PLAYABLE_RADIUS * scale}
              fill="#15261c"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.5"
            />

            {/* Subtle active-event biome halos rendered underneath interactive pins */}
            {activeEvent &&
              activeEvent.affectedBiomes.map((biomeId) => {
                const halo = biomeHalos[biomeId];
                const color = BIOME_LABELS[biomeId].color;
                return (
                  <circle
                    key={`halo-${biomeId}`}
                    cx={halo.x}
                    cy={halo.y}
                    r={halo.r}
                    fill={color}
                    fillOpacity={activeEvent.phase === 'activo' ? 0.14 : 0.08}
                    stroke={color}
                    strokeOpacity={0.65}
                    strokeWidth="1.5"
                    strokeDasharray={activeEvent.phase === 'aviso' ? '4 4' : undefined}
                    className={`pointer-events-none motion-reduce:animate-none ${
                      activeEvent.phase === 'activo' ? 'animate-pulse' : ''
                    }`}
                  />
                );
              })}

            {/* Western coastal water inlet */}
            <path
              d={`M ${coastPt.x - 36} ${half - 90} Q ${coastPt.x + 18} ${coastPt.y} ${coastPt.x - 36} ${half + 90} L 0 ${half + 90} L 0 ${half - 90} Z`}
              fill="rgba(20, 95, 118, 0.55)"
            />

            {/* Volcano concentric elevation contours & magma crater */}
            <g
              className="cursor-pointer"
              onClick={() => {
                onTrackTarget('Volcán Cumbre de Fuego', VOLCANO_CENTER_X, VOLCANO_CENTER_Z + 9.5);
                onClose();
              }}
            >
              <circle
                cx={volcanoPt.x}
                cy={volcanoPt.y}
                r={45 * scale}
                fill="rgba(68, 48, 42, 0.55)"
                stroke="rgba(249, 115, 22, 0.35)"
                strokeWidth="1"
              />
              <circle
                cx={volcanoPt.x}
                cy={volcanoPt.y}
                r={26 * scale}
                fill="none"
                stroke="rgba(249, 115, 22, 0.3)"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              <circle
                cx={volcanoPt.x}
                cy={volcanoPt.y}
                r={9.5 * scale}
                fill="rgba(249, 115, 22, 0.72)"
                stroke="#fed7aa"
                strokeWidth="1.2"
              />
              <text
                x={volcanoPt.x - 24}
                y={volcanoPt.y - 36}
                fill="rgba(251,146,60,0.85)"
                fontSize="10"
                fontWeight="700"
              >
                VOLCÁN
              </text>
              <title>Volcán Cumbre de Fuego (2,680 m)</title>
            </g>

            {/* Biome Region Labels */}
            <text x={half - 135} y={half - 96} fill="rgba(167,139,250,0.55)" fontSize="10" fontWeight="600">
              CLARO ANCESTRAL
            </text>
            <text x={half + 65} y={half - 2} fill="rgba(251,191,36,0.55)" fontSize="10" fontWeight="600">
              PRADERA ALPINA
            </text>
            <text x={half - 28} y={half - 38} fill="rgba(52,211,153,0.55)" fontSize="10" fontWeight="600">
              BOSQUE TEMPLADO
            </text>
            <text x={coastPt.x - 14} y={coastPt.y - 36} fill="rgba(45,212,191,0.65)" fontSize="10" fontWeight="600">
              COSTA
            </text>
            <text x={canyonPt.x - 38} y={canyonPt.y - 38} fill="rgba(251,113,133,0.65)" fontSize="10" fontWeight="600">
              CAÑÓN BASALTO
            </text>

            {/* Lagoon basin */}
            <circle
              cx={lakePt.x}
              cy={lakePt.y}
              r={26 * scale}
              fill="rgba(29, 138, 145, 0.48)"
              stroke="rgba(56, 189, 248, 0.45)"
              strokeWidth="1"
            />
            <text x={lakePt.x - 20} y={lakePt.y + 4} fill="rgba(186,230,253,0.75)" fontSize="9.5">
              Humedal
            </text>

            {/* Canyon Hot Spring */}
            <circle
              cx={canyonPt.x}
              cy={canyonPt.y}
              r={10 * scale}
              fill="rgba(56, 189, 248, 0.35)"
              stroke="rgba(251, 113, 133, 0.45)"
              strokeWidth="1"
            />

            {/* Grid crosshairs */}
            <line x1={half} y1={16} x2={half} y2={size - 16} stroke="rgba(255,255,255,0.05)" />
            <line x1={16} y1={half} x2={size - 16} y2={half} stroke="rgba(255,255,255,0.05)" />

            {/* Research Camp */}
            <g
              className="cursor-pointer"
              onClick={() => {
                onTrackTarget('Estación Base', 0, 2);
                onClose();
              }}
            >
              <rect x={campPt.x - 5} y={campPt.y - 5} width="10" height="10" rx="2" fill="#f4f1ea" />
              <title>Estación Base</title>
            </g>

            {/* Field Clues */}
            {FIELD_CLUES.map((clue) => {
              if (discoveredClues.includes(clue.id)) return null;
              const pt = toSvg(clue.position[0], clue.position[1]);
              return (
                <g
                  key={clue.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(clue.label, clue.position[0], clue.position[1]);
                    onClose();
                  }}
                >
                  <polygon
                    points={`${pt.x},${pt.y - 4.5} ${pt.x + 4},${pt.y + 3.5} ${pt.x - 4},${pt.y + 3.5}`}
                    fill="#fb923c"
                    stroke="#0d1511"
                    strokeWidth="1"
                  />
                  <title>Rastro: {clue.label}</title>
                </g>
              );
            })}

            {/* Sample Nodes */}
            {SAMPLE_NODES.map((sample) => {
              if (collectedSamples.includes(sample.id)) return null;
              const pt = toSvg(sample.position[0], sample.position[1]);
              return (
                <g
                  key={sample.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(sample.label, sample.position[0], sample.position[1]);
                    onClose();
                  }}
                >
                  <rect
                    x={pt.x - 3.5}
                    y={pt.y - 3.5}
                    width="7"
                    height="7"
                    rx="1.5"
                    fill="#22d3ee"
                    stroke="#0d1511"
                    strokeWidth="1"
                  />
                  <title>Muestra: {sample.label}</title>
                </g>
              );
            })}

            {/* Rescue Animals */}
            {RESCUE_ANIMALS.map((animal) => {
              if (healedAnimals.includes(animal.id)) return null;
              const pt = toSvg(animal.position[0], animal.position[1]);
              return (
                <g
                  key={animal.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(animal.name, animal.position[0], animal.position[1]);
                    onClose();
                  }}
                >
                  <path
                    d={`M${pt.x - 4} ${pt.y}H${pt.x + 4}M${pt.x} ${pt.y - 4}V${pt.y + 4}`}
                    stroke="#fb7185"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <title>Rescate: {animal.name}</title>
                </g>
              );
            })}

            {/* Deployed Camera Traps */}
            {cameraTraps.map((trap, i) => {
              const pt = toSvg(trap.x, trap.z);
              return (
                <g
                  key={trap.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(`Cámara Trampa #${i + 1}`, trap.x, trap.z);
                    onClose();
                  }}
                >
                  <circle cx={pt.x} cy={pt.y} r="4.5" fill="none" stroke="#a78bfa" strokeWidth="1.8" />
                  <title>Cámara Trampa #{i + 1}</title>
                </g>
              );
            })}

            {/* Mission Interactables */}
            {MISSION_INTERACTABLES.map((item) => {
              const done = completedInteractables.includes(item.id);
              if (done) return null;
              const pt = toSvg(item.position[0], item.position[1]);
              return (
                <g
                  key={item.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(item.label, item.position[0], item.position[1]);
                    onClose();
                  }}
                >
                  <polygon
                    points={`${pt.x},${pt.y - 4.5} ${pt.x + 4.5},${pt.y} ${pt.x},${pt.y + 4.5} ${pt.x - 4.5},${pt.y}`}
                    fill="#38bdf8"
                    stroke="#0c4a6e"
                    strokeWidth="1"
                  />
                  <title>{item.label}</title>
                </g>
              );
            })}

            {/* Species Markers */}
            {SPECIES_CATALOG.map((sp) => {
              const found = discoveredSpecies.includes(sp.id);
              const pt = toSvg(sp.position[0], sp.position[1]);
              return (
                <g
                  key={sp.id}
                  className="cursor-pointer"
                  onClick={() => {
                    onTrackTarget(sp.name, sp.position[0], sp.position[1]);
                    onClose();
                  }}
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={found ? 4 : 4.8}
                    fill={found ? '#34d399' : '#fbbf24'}
                    stroke="#0d1511"
                    strokeWidth="1.5"
                  />
                  <title>{found ? sp.name : `Especie sin descubrir (${sp.category})`}</title>
                </g>
              );
            })}

            {/* Player position */}
            <circle cx={playerPt.x} cy={playerPt.y} r="7" fill="rgba(255,255,255,0.22)" />
            <circle cx={playerPt.x} cy={playerPt.y} r="4" fill="#ffffff" />
          </svg>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-[#c7c4b8]">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" /> Especie
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" /> Registrada
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rotate-45 bg-sky-400 inline-block" /> Restauración
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-cyan-400 inline-block" /> Muestra Lab
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-orange-400 inline-block" /> Rastro
            </span>
            <span className="flex items-center gap-1.5">
              <span className="text-rose-400 font-bold">+</span> Rescate
            </span>
          </div>

          <p className="mt-2.5 text-[11px] text-[#9c9a90] text-center">
            {activeEvent
              ? activeEvent.hint
              : 'Ecosistema estable · sin fenómenos activos en este momento'}
          </p>
        </div>
      </div>
    </div>
  );
};
