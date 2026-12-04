import React, { useEffect, useState } from 'react';
import { CheckCircle2, Flame, Mountain, Navigation, X } from 'lucide-react';
import { MissionInteractable } from '../game/types';
import { MISSION_INTERACTABLES } from '../game/worldData';

interface VolcanoInfoModalProps {
  open: boolean;
  initialStationId?: string | null;
  completedInteractables: string[];
  onClose: () => void;
  onTrackStation: (label: string, x: number, z: number) => void;
}

export const VolcanoInfoModal: React.FC<VolcanoInfoModalProps> = ({
  open,
  initialStationId,
  completedInteractables,
  onClose,
  onTrackStation,
}) => {
  const stations: MissionInteractable[] = MISSION_INTERACTABLES.filter(
    (item) => item.kind === 'volcano_info' && item.volcanoInfo,
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialStationId || stations[0]?.id || '',
  );

  useEffect(() => {
    if (initialStationId) {
      setSelectedId(initialStationId);
    }
  }, [initialStationId]);

  if (!open || stations.length === 0) return null;

  const activeStation = stations.find((s) => s.id === selectedId) || stations[0];
  const isUnlocked = completedInteractables.includes(activeStation.id);
  const info = activeStation.volcanoInfo!;
  const unlockedCount = stations.filter((s) => completedInteractables.includes(s.id)).length;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/76"
      role="dialog"
      aria-modal="true"
      aria-label="Guía Vulcanológica de Campo"
    >
      <div className="w-full max-w-4xl max-h-[86vh] flex flex-col rounded-2xl bg-[#0e1511] border border-orange-400/25 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-500/18 border border-orange-400/30 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f4f1ea]">
                Guía Vulcanológica — Cumbre de Fuego
              </h2>
              <p className="text-xs text-[#a5a399] mt-0.5 font-mono-tabular">
                {unlockedCount} / {stations.length} estaciones geológicas consultadas en el ascenso
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-white/6 text-[#d6d3c9] hover:bg-white/14 hover:text-white transition-colors cursor-pointer"
            aria-label="Cerrar guía volcánica"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 overflow-y-auto forest-scroll p-3 space-y-2 max-h-52 md:max-h-none">
            {stations.map((st, idx) => {
              const unlocked = completedInteractables.includes(st.id);
              const isSelected = st.id === activeStation.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedId(st.id)}
                  className={`w-full flex items-start gap-3 p-3 rounded-xl text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500/14 border border-orange-400/35'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono-tabular font-bold shrink-0 ${
                      unlocked
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-white/8 text-[#9c9a90]'
                    }`}
                  >
                    {unlocked ? <CheckCircle2 className="w-3.5 h-3.5" /> : `0${idx + 1}`}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#f4f1ea] truncate">
                      {unlocked ? st.volcanoInfo?.title : st.label}
                    </div>
                    <div className="text-[11px] text-[#9c9a90] mt-0.5 font-mono-tabular">
                      {st.volcanoInfo?.altitudeLabel}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="md:col-span-8 overflow-y-auto forest-scroll p-6 flex flex-col justify-between gap-6">
            <div>
              <div className="text-xs text-orange-300 font-medium">
                {info.chapter} · <span className="font-mono-tabular">{info.altitudeLabel}</span>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#f4f1ea] mt-1">
                {isUnlocked ? info.title : activeStation.label}
              </h3>

              {isUnlocked ? (
                <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#d9d6cc]">
                  <p className="text-base text-[#f4f1ea] leading-relaxed">{info.summary}</p>

                  <div className="pt-4 border-t border-white/10">
                    <h4 className="text-xs font-semibold text-orange-300 mb-1">
                      Dinámica geológica y ciencia de campo
                    </h4>
                    <p>{info.scienceDetail}</p>
                  </div>

                  <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-400/25">
                    <h4 className="text-xs font-semibold text-amber-300 mb-1">
                      Dato clave de exploración
                    </h4>
                    <p className="text-sm text-[#f4f1ea]">{info.keyTakeaway}</p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 p-5 rounded-xl bg-white/4 border border-white/10 space-y-3 text-sm text-[#c7c4b8]">
                  <div className="flex items-center gap-2 text-orange-300 font-medium">
                    <Mountain className="w-4 h-4 shrink-0" />
                    <span>Estación aún no visitada en el ascenso</span>
                  </div>
                  <p>
                    Sigue el sendero en espiral marcado con hitos luminosos en las laderas del Volcán Cumbre de Fuego hasta llegar a este punto e interactuar con la consola de campo [E].
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  onTrackStation(
                    activeStation.label,
                    activeStation.position[0],
                    activeStation.position[1],
                  );
                  onClose();
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-orange-600 text-white hover:bg-orange-500 transition-colors cursor-pointer"
              >
                <Navigation className="w-4 h-4" />
                <span>{isUnlocked ? 'Marcar ubicación en brújula' : 'Guiar hacia esta estación'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
