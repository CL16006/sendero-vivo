import React, { useEffect, useState } from 'react';
import { Lock, Navigation, Search, Sparkles, X } from 'lucide-react';
import { BiomeId, SpeciesBehavior, SpeciesDefinition } from '../game/types';
import {
  BIOME_LABELS,
  FIELD_CLUES,
  SAMPLE_NODES,
  SPECIES_CATALOG,
  TROPHIC_LINKS,
} from '../game/worldData';
import { SpeciesIllustration } from './SpeciesIllustration';

interface FieldGuideModalProps {
  open: boolean;
  discoveredIds: string[];
  discoveredClues?: string[];
  analyzedSamples?: string[];
  solvedTrophicLinks?: string[];
  initialSelectedId?: string | null;
  onClose: () => void;
  onTrackSpecies: (species: SpeciesDefinition) => void;
}

const BEHAVIOR_LABELS: Record<SpeciesBehavior, string> = {
  docil: 'Dócil',
  esquiva: 'Esquiva (requiere sigilo o viento a favor)',
  nocturna: 'Nocturna / Crepuscular',
  post_lluvia: 'Brote en lluvia / post-lluvia',
  creida_extinta: 'Relicto (creída extinta)',
};

export const FieldGuideModal: React.FC<FieldGuideModalProps> = ({
  open,
  discoveredIds,
  discoveredClues = [],
  analyzedSamples = [],
  solvedTrophicLinks = [],
  initialSelectedId,
  onClose,
  onTrackSpecies,
}) => {
  const [biomeFilter, setBiomeFilter] = useState<'todos' | BiomeId>('todos');
  const [behaviorFilter, setBehaviorFilter] = useState<'todos' | SpeciesBehavior>('todos');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || SPECIES_CATALOG[0].id,
  );

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  if (!open) return null;

  const hasClueForSpecies = (speciesId: string) =>
    FIELD_CLUES.some((c) => c.speciesId === speciesId && discoveredClues.includes(c.id));

  const hasLabDataForSpecies = (speciesId: string) =>
    SAMPLE_NODES.some(
      (s) => s.linkedSpeciesId === speciesId && analyzedSamples.includes(s.id),
    ) ||
    TROPHIC_LINKS.some(
      (l) =>
        (l.fromId === speciesId || l.toId === speciesId) &&
        solvedTrophicLinks.includes(l.id),
    );

  const filtered = SPECIES_CATALOG.filter((sp) => {
    if (biomeFilter !== 'todos' && sp.biome !== biomeFilter) return false;
    if (behaviorFilter !== 'todos' && sp.behavior !== behaviorFilter) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const found = discoveredIds.includes(sp.id);
      const matchBiome = BIOME_LABELS[sp.biome].name.toLowerCase().includes(q);
      const matchCat = sp.category.toLowerCase().includes(q);
      const matchName =
        found &&
        (sp.name.toLowerCase().includes(q) || sp.scientificName.toLowerCase().includes(q));
      return matchBiome || matchCat || matchName;
    }
    return true;
  });

  const activeSpecies =
    SPECIES_CATALOG.find((s) => s.id === selectedId) || filtered[0] || SPECIES_CATALOG[0];
  const isDiscovered = discoveredIds.includes(activeSpecies.id);
  const clueUnlocked = hasClueForSpecies(activeSpecies.id);
  const labUnlocked = hasLabDataForSpecies(activeSpecies.id);
  const linkedSample = SAMPLE_NODES.find(
    (s) => s.linkedSpeciesId === activeSpecies.id && analyzedSamples.includes(s.id),
  );
  const linkedClue = FIELD_CLUES.find((c) => c.speciesId === activeSpecies.id);

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="Diario de Campo Vivo"
    >
      <div className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-2xl bg-[#0e1511] border border-white/15 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4f1ea]">
              Diario de Campo Vivo — Atlas Ecológico
            </h2>
            <p className="text-xs text-[#a5a399] mt-0.5 font-mono-tabular">
              {discoveredIds.length}/{SPECIES_CATALOG.length} especies · {discoveredClues.length}/{FIELD_CLUES.length} rastros · notas evolutivas por campo y laboratorio
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8b8980] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar especie o bioma..."
                className="pl-8 pr-3 py-1.5 w-48 sm:w-56 rounded-lg bg-white/5 border border-white/10 text-xs text-[#f4f1ea] placeholder-[#7f7d74] focus:outline-none focus:border-emerald-400/50"
              />
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/6 text-[#d6d3c9] hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
              aria-label="Cerrar diario de campo"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Biome & Behavior Filter Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-2.5 border-b border-white/10 bg-black/25">
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setBiomeFilter('todos')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                biomeFilter === 'todos'
                  ? 'bg-emerald-500/22 text-emerald-200'
                  : 'text-[#a5a399] hover:text-white'
              }`}
            >
              Todos ({SPECIES_CATALOG.length})
            </button>
            {(Object.keys(BIOME_LABELS) as BiomeId[]).map((bId) => {
              const totalInBiome = SPECIES_CATALOG.filter((s) => s.biome === bId).length;
              const foundInBiome = SPECIES_CATALOG.filter(
                (s) => s.biome === bId && discoveredIds.includes(s.id),
              ).length;
              return (
                <button
                  key={bId}
                  type="button"
                  onClick={() => setBiomeFilter(bId)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    biomeFilter === bId
                      ? 'bg-emerald-500/22 text-emerald-200'
                      : 'text-[#a5a399] hover:text-white'
                  }`}
                >
                  {BIOME_LABELS[bId].name}{' '}
                  <span className="font-mono-tabular opacity-75">
                    {foundInBiome}/{totalInBiome}
                  </span>
                </button>
              );
            })}
          </div>

          <select
            value={behaviorFilter}
            onChange={(e) => setBehaviorFilter(e.target.value as 'todos' | SpeciesBehavior)}
            aria-label="Filtrar por comportamiento"
            className="px-2.5 py-1 rounded-md bg-[#121c16] border border-white/12 text-xs text-[#d6d3c9] focus:outline-none cursor-pointer"
          >
            <option value="todos">Comportamiento: Todos</option>
            <option value="esquiva">Solo Esquivas (Sigilo)</option>
            <option value="nocturna">Solo Nocturnas / Crepúsculo</option>
            <option value="post_lluvia">Solo Lluvia / Post-lluvia</option>
            <option value="creida_extinta">Solo Relictas (Creídas extintas)</option>
          </select>
        </div>

        {/* Content Split */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto forest-scroll p-3 space-y-1.5 max-h-56 md:max-h-none">
            {filtered.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#9c9a90]">
                No hay coincidencias con los filtros actuales.
              </div>
            ) : (
              filtered.map((sp) => {
                const found = discoveredIds.includes(sp.id);
                const clue = hasClueForSpecies(sp.id);
                const isSelected = sp.id === activeSpecies.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => setSelectedId(sp.id)}
                    className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-white/10 border border-white/15'
                        : 'hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <SpeciesIllustration
                      speciesId={sp.id}
                      discovered={found}
                      className="w-11 h-11 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-[#f4f1ea] truncate">
                        {found
                          ? sp.name
                          : clue
                          ? `${sp.name} (rastro hallado)`
                          : 'Espécimen sin registrar'}
                      </div>
                      <div className="text-xs text-[#9c9a90] truncate">
                        {sp.category} · {BIOME_LABELS[sp.biome].name} · {BEHAVIOR_LABELS[sp.behavior].split(' ')[0]}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        found
                          ? 'text-emerald-400'
                          : clue
                          ? 'text-amber-300'
                          : 'text-[#6e6d65]'
                      }`}
                    >
                      {found ? 'Completa' : clue ? 'Rastreada' : 'Pendiente'}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div className="md:col-span-7 overflow-y-auto forest-scroll p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-start gap-5">
                <div className="p-3 rounded-2xl bg-white/5 border border-white/10 shrink-0">
                  <SpeciesIllustration
                    speciesId={activeSpecies.id}
                    discovered={isDiscovered}
                    className="w-20 h-20"
                  />
                </div>
                <div className="min-w-0">
                  <div className="text-xs text-[#9c9a90]">
                    {activeSpecies.category} · {BIOME_LABELS[activeSpecies.biome].name} ·{' '}
                    <span className={isDiscovered ? 'text-emerald-400' : 'text-amber-300'}>
                      {activeSpecies.status}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[#f4f1ea] mt-1">
                    {isDiscovered || clueUnlocked ? activeSpecies.name : 'Especie por descubrir'}
                  </h3>
                  <p className="text-sm italic text-[#a5a399] mt-0.5">
                    {isDiscovered
                      ? activeSpecies.scientificName
                      : 'Observación directa pendiente · acércate y escanea con [E]'}
                  </p>
                  <div className="mt-2 text-xs font-mono-tabular text-sky-300/90">
                    Conducta: {BEHAVIOR_LABELS[activeSpecies.behavior]}
                    {activeSpecies.activeTimes
                      ? ` · Horario: ${activeSpecies.activeTimes.join(', ')}`
                      : ''}
                  </div>
                </div>
              </div>

              {/* Living Journal Progressive Layers */}
              <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#d9d6cc]">
                {/* Tier 1: Clues & Field Signs */}
                <div className="p-4 rounded-xl bg-white/4 border border-white/10">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-amber-300 mb-1">
                    Nivel 1 · Notas de Rastreo y Hábitat
                  </div>
                  {clueUnlocked || isDiscovered ? (
                    <div className="space-y-1 text-xs text-[#d6d3c9]">
                      <p>
                        Hábitat: <strong className="text-white">{BIOME_LABELS[activeSpecies.biome].name}</strong> — {BIOME_LABELS[activeSpecies.biome].subtitle}.
                      </p>
                      {linkedClue && <p>Pista de campo: {linkedClue.hintText}</p>}
                    </div>
                  ) : (
                    <p className="text-xs text-[#9c9a90] flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Inspecciona huellas, plumas o nidos cercanos en {BIOME_LABELS[activeSpecies.biome].name}, o escanea la especie directamente.
                      </span>
                    </p>
                  )}
                </div>

                {/* Tier 2: Sighting & Behavior */}
                {isDiscovered ? (
                  <div className="space-y-4 p-4 rounded-xl bg-white/4 border border-emerald-500/20">
                    <div className="text-xs font-mono-tabular uppercase tracking-wider text-emerald-400">
                      Nivel 2 · Avistamiento y Dieta
                    </div>
                    <p className="text-sm">{activeSpecies.description}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-white/10 text-xs">
                      <div>
                        <span className="text-[#9c9a90] block">Rol trófico</span>
                        <span className="text-white font-semibold uppercase font-mono-tabular">
                          {activeSpecies.trophicRole}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#9c9a90] block">Dieta principal</span>
                        <span className="text-[#e5e2d9]">{activeSpecies.diet}</span>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-white/10 text-xs">
                      <span className="text-emerald-400 font-semibold block mb-0.5">
                        Función en el ecosistema
                      </span>
                      <span>{activeSpecies.ecologicalRole}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-white/3 border border-white/8 text-xs text-[#9c9a90] flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>
                      Nivel 2 bloqueado: escanea esta especie con el Escáner, Binoculares [3] o Cámara Trampa [4] para desbloquear su boceto completo y dieta.
                    </span>
                  </div>
                )}

                {/* Tier 3: Conservation Threats & Lab Notes */}
                {(isDiscovered || labUnlocked) && (
                  <div className="p-4 rounded-xl bg-white/4 border border-cyan-500/20 space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-mono-tabular uppercase tracking-wider text-cyan-300">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Nivel 3 · Amenazas, Conservación y Laboratorio</span>
                    </div>
                    <div className="text-xs text-[#d6d3c9]">
                      <strong className="text-amber-200">Factores de amenaza:</strong> {activeSpecies.threats}
                    </div>
                    <div className="text-xs text-[#c7c4b8]">
                      <strong className="text-emerald-300">Dato de campo:</strong> {activeSpecies.funFact}
                    </div>
                    {linkedSample && (
                      <div className="pt-2 border-t border-white/10 text-xs text-cyan-200">
                        <strong>Resultado de laboratorio:</strong> {linkedSample.findingSummary}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onTrackSpecies(activeSpecies);
                  onClose();
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Navigation className="w-4 h-4" />
                <span>{isDiscovered ? 'Volver a localizar en brújula' : 'Rastrear en brújula'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
