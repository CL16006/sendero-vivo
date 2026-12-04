import React, { useState } from 'react';
import { CheckCircle2, GitBranch, Sparkles, X } from 'lucide-react';
import { TrophicLinkDefinition } from '../game/types';
import { SPECIES_CATALOG, TROPHIC_LINKS } from '../game/worldData';

interface FoodWebModalProps {
  open: boolean;
  discoveredSpecies: string[];
  solvedTrophicLinks: string[];
  onClose: () => void;
  onTrophicLinkSolved: (linkId: string) => void;
}

const RELATION_LABELS: Record<TrophicLinkDefinition['relation'], string> = {
  poliniza: 'Poliniza a',
  alimenta: 'Sostiene / Alimenta a',
  recicla: 'Recicla nutrientes para',
};

const NODE_COORDS: Record<string, { x: number; y: number }> = {
  mariposa_monarca: { x: 92, y: 74 },
  girasol_alpino: { x: 92, y: 176 },
  colibri_esmeralda: { x: 240, y: 66 },
  orquidea_niebla: { x: 240, y: 168 },
  hongo_luminoso: { x: 240, y: 274 },
  helecho_arbol: { x: 396, y: 168 },
  venado_cola_blanca: { x: 396, y: 66 },
  zorro_rojo: { x: 540, y: 66 },
  cactus_candelabro: { x: 540, y: 172 },
  iguana_basalto: { x: 540, y: 274 },
  cangrejo_violinista: { x: 92, y: 274 },
  loto_dorado: { x: 185, y: 332 },
  rana_esmeralda: { x: 396, y: 274 },
  garza_real: { x: 396, y: 344 },
};

export const FoodWebModal: React.FC<FoodWebModalProps> = ({
  open,
  discoveredSpecies,
  solvedTrophicLinks,
  onClose,
  onTrophicLinkSolved,
}) => {
  const [fromId, setFromId] = useState<string>('');
  const [relation, setRelation] = useState<TrophicLinkDefinition['relation']>('poliniza');
  const [toId, setToId] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const webSpeciesIds = Object.keys(NODE_COORDS);

  const handleSelectNode = (spId: string) => {
    setFeedback(null);
    if (!fromId) {
      setFromId(spId);
      return;
    }
    if (fromId === spId) {
      setFromId('');
      setToId('');
      return;
    }
    setToId(spId);
  };

  const handleConnect = () => {
    if (!fromId || !toId) {
      setFeedback('Selecciona una especie origen y una especie destino en el tablero.');
      return;
    }
    const match = TROPHIC_LINKS.find(
      (link) =>
        link.fromId === fromId && link.toId === toId && link.relation === relation,
    );
    if (match) {
      if (solvedTrophicLinks.includes(match.id)) {
        setFeedback('Esa conexión ecológica ya estaba verificada.');
      } else {
        onTrophicLinkSolved(match.id);
        setFeedback(`Conexión validada: ${match.explanation}`);
      }
      setFromId('');
      setToId('');
    } else {
      setFeedback(
        'Esa relación exacta no coincide con el flujo de energía observado. Revisa rol trófico o dieta en el Atlas.',
      );
    }
  };

  const fromName = SPECIES_CATALOG.find((s) => s.id === fromId)?.name || '—';
  const toName = SPECIES_CATALOG.find((s) => s.id === toId)?.name || '—';

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="Tablero de Red Trófica"
    >
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0b1116] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 bg-[#0e161d]">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-emerald-400">
              ECOLOGÍA DE SISTEMAS · INTERDEPENDENCIA
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-100">
              Tablero de Red Trófica
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <span className="font-mono-tabular text-xs text-emerald-300">
              {solvedTrophicLinks.length}/{TROPHIC_LINKS.length} conexiones verificadas
            </span>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar red trófica"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">
          {/* Interactive Ecological Graph Canvas */}
          <div className="lg:col-span-8 p-4 bg-[#070c10] flex flex-col items-center justify-center overflow-auto">
            <svg
              viewBox="0 0 640 380"
              className="w-full max-w-[640px] rounded-xl border border-slate-800 bg-[#0a1218]"
            >
              <defs>
                <marker
                  id="arrowSolved"
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="3"
                  orient="auto"
                >
                  <path d="M0,0 L0,6 L7,3 z" fill="#34d399" />
                </marker>
              </defs>

              {/* Solved Connection Lines */}
              {TROPHIC_LINKS.map((link) => {
                const a = NODE_COORDS[link.fromId];
                const b = NODE_COORDS[link.toId];
                if (!a || !b) return null;
                const solved = solvedTrophicLinks.includes(link.id);
                const strokeColor =
                  link.relation === 'poliniza'
                    ? '#f59e0b'
                    : link.relation === 'recicla'
                    ? '#38bdf8'
                    : '#34d399';

                return (
                  <line
                    key={link.id}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke={solved ? strokeColor : 'rgba(148,163,184,0.16)'}
                    strokeWidth={solved ? 2.6 : 1}
                    strokeDasharray={solved ? undefined : '4 4'}
                    markerEnd={solved ? 'url(#arrowSolved)' : undefined}
                  />
                );
              })}

              {/* Species Nodes */}
              {webSpeciesIds.map((spId) => {
                const sp = SPECIES_CATALOG.find((s) => s.id === spId);
                const pos = NODE_COORDS[spId];
                if (!sp || !pos) return null;
                const discovered = discoveredSpecies.includes(spId);
                const isFrom = fromId === spId;
                const isTo = toId === spId;
                return (
                  <g
                    key={spId}
                    onClick={() => handleSelectNode(spId)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={pos.x - 62}
                      y={pos.y - 18}
                      width="124"
                      height="36"
                      rx="7"
                      fill={
                        isFrom
                          ? '#0e7490'
                          : isTo
                          ? '#065f46'
                          : discovered
                          ? '#111c24'
                          : '#0b1015'
                      }
                      stroke={
                        isFrom
                          ? '#22d3ee'
                          : isTo
                          ? '#34d399'
                          : discovered
                          ? '#334155'
                          : '#1e293b'
                      }
                      strokeWidth={isFrom || isTo ? 2 : 1}
                    />
                    <text
                      x={pos.x}
                      y={pos.y - 2}
                      textAnchor="middle"
                      fill={discovered ? '#f1f5f9' : '#94a3b8'}
                      fontSize="9.5"
                      fontWeight="600"
                    >
                      {sp.name.length > 20 ? `${sp.name.slice(0, 19)}…` : sp.name}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + 10}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize="8"
                    >
                      {sp.trophicRole.toUpperCase()}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right Link Builder & Log */}
          <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-800 p-5 overflow-y-auto forest-scroll space-y-4 bg-[#0b1116]">
            <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/60 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase text-cyan-400">
                <GitBranch className="w-4 h-4" />
                <span>Constructor de Enlace</span>
              </div>

              <div className="text-xs text-slate-400 space-y-1.5">
                <div>
                  Origen: <strong className="text-cyan-200">{fromName}</strong>
                </div>
                <div>
                  Destino: <strong className="text-emerald-200">{toName}</strong>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono-tabular text-slate-400">TIPO DE VÍNCULO</div>
                <div className="flex flex-col gap-1.5">
                  {(['poliniza', 'alimenta', 'recicla'] as const).map((rel) => (
                    <button
                      key={rel}
                      type="button"
                      onClick={() => setRelation(rel)}
                      className={`px-3 py-1.5 rounded-md border text-left text-xs font-medium cursor-pointer ${
                        relation === rel
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {RELATION_LABELS[rel]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleConnect}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Conectar y verificar relación</span>
              </button>

              {feedback && (
                <div className="p-2.5 rounded-lg border border-slate-700 bg-slate-950 text-xs text-cyan-200 leading-relaxed">
                  {feedback}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-mono-tabular uppercase text-slate-400">
                Conexiones pendientes y verificadas
              </div>
              {TROPHIC_LINKS.map((link) => {
                const solved = solvedTrophicLinks.includes(link.id);
                const fromSp = SPECIES_CATALOG.find((s) => s.id === link.fromId);
                const toSp = SPECIES_CATALOG.find((s) => s.id === link.toId);
                return (
                  <div
                    key={link.id}
                    className={`p-2.5 rounded-lg border text-xs ${
                      solved
                        ? 'bg-emerald-950/25 border-emerald-500/35 text-emerald-100'
                        : 'bg-slate-900/40 border-slate-800 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-semibold">
                      {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                      <span>
                        {fromSp?.name} → {toSp?.name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] opacity-85">
                      {solved ? link.explanation : `Pista: relación tipo "${link.relation}"`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
