import React, { useState } from 'react';
import { CheckCircle2, Lock, Navigation, Sparkles, Wrench, X } from 'lucide-react';
import { EquipmentId } from '../game/types';
import {
  BIOME_LABELS,
  EQUIPMENT_CATALOG,
  FIELD_CLUES,
  MISSION_INTERACTABLES,
  MISSIONS_CATALOG,
  RESCUE_ANIMALS,
  SAMPLE_NODES,
  SPECIES_CATALOG,
  TROPHIC_LINKS,
} from '../game/worldData';

interface MissionsModalProps {
  open: boolean;
  discoveredSpecies: string[];
  completedInteractables: string[];
  completedMissions: string[];
  discoveredClues?: string[];
  analyzedSamples?: string[];
  healedAnimals?: string[];
  solvedTrophicLinks?: string[];
  unlockedTools?: EquipmentId[];
  onClose: () => void;
  onTrackTarget: (label: string, x: number, z: number) => void;
}

export const MissionsModal: React.FC<MissionsModalProps> = ({
  open,
  discoveredSpecies,
  completedInteractables,
  completedMissions,
  discoveredClues = [],
  analyzedSamples = [],
  healedAnimals = [],
  solvedTrophicLinks = [],
  unlockedTools = ['scanner', 'sampler'],
  onClose,
  onTrackTarget,
}) => {
  const [tab, setTab] = useState<'missions' | 'mystery' | 'gear'>('missions');

  if (!open) return null;

  const coveredBiomesCount = new Set(
    SPECIES_CATALOG.filter((sp) => discoveredSpecies.includes(sp.id)).map((sp) => sp.biome),
  ).size;

  const getMissionProgress = (missionId: string) => {
    const m = MISSIONS_CATALOG.find((item) => item.id === missionId)!;
    if (m.targetType === 'scan_count' || m.targetType === 'biome_diversity') {
      return Math.min(m.requiredCount, discoveredSpecies.length);
    }
    if (m.targetType === 'biome_species' && m.targetBiome) {
      return SPECIES_CATALOG.filter(
        (sp) => sp.biome === m.targetBiome && discoveredSpecies.includes(sp.id),
      ).length;
    }
    if (m.targetType === 'interact_kind' && m.interactKind) {
      return MISSION_INTERACTABLES.filter(
        (i) => i.kind === m.interactKind && completedInteractables.includes(i.id),
      ).length;
    }
    if (m.targetType === 'clues_count') {
      return Math.min(m.requiredCount, discoveredClues.length);
    }
    if (m.targetType === 'samples_analyzed') {
      return Math.min(m.requiredCount, analyzedSamples.length);
    }
    if (m.targetType === 'rescues_count') {
      return Math.min(m.requiredCount, healedAnimals.length);
    }
    if (m.targetType === 'trophic_links') {
      return Math.min(m.requiredCount, solvedTrophicLinks.length);
    }
    return 0;
  };

  const handleTrackNextForMission = (missionId: string) => {
    const m = MISSIONS_CATALOG.find((item) => item.id === missionId);
    if (!m) return;

    if (m.targetType === 'scan_count' || m.targetType === 'biome_diversity') {
      const coveredBiomes = new Set(
        SPECIES_CATALOG.filter((sp) => discoveredSpecies.includes(sp.id)).map((sp) => sp.biome),
      );
      const nextSpecies =
        SPECIES_CATALOG.find(
          (sp) => !discoveredSpecies.includes(sp.id) && !coveredBiomes.has(sp.biome),
        ) || SPECIES_CATALOG.find((sp) => !discoveredSpecies.includes(sp.id));

      if (nextSpecies) {
        onTrackTarget(nextSpecies.name, nextSpecies.position[0], nextSpecies.position[1]);
        onClose();
      }
      return;
    }

    if (m.targetType === 'biome_species' && m.targetBiome) {
      const nextSpecies = SPECIES_CATALOG.find(
        (sp) => sp.biome === m.targetBiome && !discoveredSpecies.includes(sp.id),
      );
      if (nextSpecies) {
        onTrackTarget(nextSpecies.name, nextSpecies.position[0], nextSpecies.position[1]);
        onClose();
      }
      return;
    }

    if (m.targetType === 'interact_kind' && m.interactKind) {
      const nextItem = MISSION_INTERACTABLES.find(
        (item) => item.kind === m.interactKind && !completedInteractables.includes(item.id),
      );
      if (nextItem) {
        onTrackTarget(nextItem.label, nextItem.position[0], nextItem.position[1]);
        onClose();
      }
      return;
    }

    if (m.targetType === 'clues_count') {
      const nextClue = FIELD_CLUES.find((c) => !discoveredClues.includes(c.id));
      if (nextClue) {
        onTrackTarget(nextClue.label, nextClue.position[0], nextClue.position[1]);
        onClose();
      }
      return;
    }

    if (m.targetType === 'samples_analyzed') {
      const nextSample = SAMPLE_NODES.find((s) => !analyzedSamples.includes(s.id));
      if (nextSample) {
        onTrackTarget(nextSample.label, nextSample.position[0], nextSample.position[1]);
        onClose();
      }
      return;
    }

    if (m.targetType === 'rescues_count') {
      const nextAnimal = RESCUE_ANIMALS.find((a) => !healedAnimals.includes(a.id));
      if (nextAnimal) {
        onTrackTarget(nextAnimal.name, nextAnimal.position[0], nextAnimal.position[1]);
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/78"
      role="dialog"
      aria-modal="true"
      aria-label="Bitácora de Misiones, Misterio y Equipo"
    >
      <div className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl bg-[#0e1511] border border-white/15 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f4f1ea]">
              Conservación, Misterio y Equipo
            </h2>
            <p className="text-xs text-[#a5a399] mt-0.5 font-mono-tabular">
              {completedMissions.length}/{MISSIONS_CATALOG.length} misiones · {coveredBiomesCount}/7 biomas · {unlockedTools.length}/6 herramientas
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/6 text-[#d6d3c9] hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
            aria-label="Cerrar misiones"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Sub-navigation */}
        <div className="flex items-center gap-2 px-6 py-2.5 border-b border-white/10 bg-black/25">
          <button
            type="button"
            onClick={() => setTab('missions')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'missions'
                ? 'bg-amber-500/20 text-amber-200'
                : 'text-[#a5a399] hover:text-white'
            }`}
          >
            Misiones ({completedMissions.length}/{MISSIONS_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mystery')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'mystery'
                ? 'bg-cyan-500/20 text-cyan-200'
                : 'text-[#a5a399] hover:text-white'
            }`}
          >
            Misterio: El Velo Ácido ({analyzedSamples.length}/4)
          </button>
          <button
            type="button"
            onClick={() => setTab('gear')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'gear'
                ? 'bg-emerald-500/20 text-emerald-200'
                : 'text-[#a5a399] hover:text-white'
            }`}
          >
            Equipo de Campo ({unlockedTools.length}/6)
          </button>
        </div>

        <div className="flex-1 overflow-y-auto forest-scroll p-6 space-y-4">
          {tab === 'missions' &&
            MISSIONS_CATALOG.map((m) => {
              const done = completedMissions.includes(m.id);
              const current = getMissionProgress(m.id);
              const pct = Math.min(100, Math.round((current / m.requiredCount) * 100));
              const biomeName =
                m.biome === 'reserva' ? 'Toda la reserva' : BIOME_LABELS[m.biome].name;

              return (
                <div
                  key={m.id}
                  className={`p-5 rounded-xl border transition-colors ${
                    done
                      ? 'bg-emerald-950/35 border-emerald-500/30'
                      : 'bg-white/4 border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-[#9c9a90]">
                        Misión {String(m.order).padStart(2, '0')} · {biomeName} ·{' '}
                        <span className={done ? 'text-emerald-400' : 'text-amber-300'}>
                          {done ? 'Completada' : 'En curso'}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold text-[#f4f1ea] mt-1 flex items-center gap-2">
                        {done && <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />}
                        <span>{m.title}</span>
                      </h3>
                    </div>
                    <div className="font-mono-tabular text-sm font-semibold text-[#e5e2d9] shrink-0 text-right">
                      <div>
                        {current}/{m.requiredCount}
                      </div>
                      {m.targetType === 'biome_diversity' && (
                        <div className="text-[11px] font-normal text-[#9c9a90]">
                          {coveredBiomesCount}/{m.requiredBiomes} biomas
                        </div>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-[#c7c4b8] mt-2 leading-relaxed">{m.summary}</p>

                  <div className="mt-3 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        done ? 'bg-emerald-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[#9c9a90]">{m.rewardImpact}</span>
                    {!done && m.targetType !== 'trophic_links' && (
                      <button
                        type="button"
                        onClick={() => handleTrackNextForMission(m.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500/20 text-amber-200 border border-amber-400/30 hover:bg-amber-500/30 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Guiar al siguiente objetivo</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

          {tab === 'mystery' && (
            <div className="space-y-4">
              <div className="p-5 rounded-xl border border-cyan-500/25 bg-cyan-950/20">
                <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase text-cyan-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Investigación Regional · Fenómeno del Velo Ácido</span>
                </div>
                <p className="text-sm text-[#d6d3c9] mt-2 leading-relaxed">
                  En los últimos meses, las aguas del Humedal se acidificaron, dos especies emblemáticas desaparecieron de los senderos y las nieblas volcánicas arrastraron ceniza sulfurosa. Reúne las 4 muestras y analízalas en el Laboratorio Portátil para revelar la cadena completa de causas.
                </p>
              </div>

              {SAMPLE_NODES.map((sample, idx) => {
                const unlocked = analyzedSamples.includes(sample.id);
                return (
                  <div
                    key={sample.id}
                    className={`p-4 rounded-xl border ${
                      unlocked
                        ? 'bg-white/5 border-emerald-500/30'
                        : 'bg-white/3 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-mono-tabular">
                      <span className="text-cyan-300">
                        Fragmento 0{idx + 1} · {BIOME_LABELS[sample.biome].name}
                      </span>
                      <span className={unlocked ? 'text-emerald-400' : 'text-[#8b8980]'}>
                        {unlocked ? 'Descifrado' : 'Pendiente de laboratorio'}
                      </span>
                    </div>
                    <p className="text-sm text-[#e5e2d9] mt-2">
                      {unlocked
                        ? sample.mysteryFragment
                        : `Recolecta "${sample.label}" y completa el análisis de laboratorio para descifrar este fragmento.`}
                    </p>
                  </div>
                );
              })}

              <div className="p-4 rounded-xl border border-amber-500/25 bg-amber-950/20 text-xs text-amber-100 leading-relaxed">
                <strong>Especies relictas vinculadas:</strong> Erradicar las malezas invasoras devuelve el{' '}
                <strong>Colibrí Esmeralda Relicto</strong> a la Pradera Alpina; despejar los respiraderos termales del Cañón permite el retorno del{' '}
                <strong>Ajolote Dorado</strong> al atardecer.
              </div>
            </div>
          )}

          {tab === 'gear' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {EQUIPMENT_CATALOG.map((eq) => {
                const isUnlocked = unlockedTools.includes(eq.id);
                return (
                  <div
                    key={eq.id}
                    className={`p-4 rounded-xl border ${
                      isUnlocked
                        ? 'bg-emerald-950/25 border-emerald-500/35'
                        : 'bg-white/3 border-white/10'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-bold text-[#f4f1ea]">
                        {isUnlocked ? (
                          <Wrench className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Lock className="w-4 h-4 text-[#8b8980] shrink-0" />
                        )}
                        <span>{eq.name}</span>
                      </div>
                      <span className="font-mono-tabular text-xs text-[#9c9a90]">
                        Tecla [{eq.hotkey}]
                      </span>
                    </div>
                    <p className="text-xs text-[#c7c4b8] mt-2 leading-relaxed">{eq.summary}</p>
                    <div
                      className={`mt-2.5 text-[11px] font-mono-tabular ${
                        isUnlocked ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {isUnlocked ? '✓ Desbloqueado' : `Requisito: ${eq.unlockRequirementLabel}`}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
