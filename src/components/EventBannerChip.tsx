import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CloudRain, Flame, Waves } from 'lucide-react';
import { ActiveEventSnapshot, GlobalEventId } from '../game/types';
import { BIOME_LABELS } from '../game/worldData';

interface EventBannerChipProps {
  activeEvent: ActiveEventSnapshot | null;
  hidden?: boolean;
  variant: 'desktop' | 'mobile';
  onClick: () => void;
}

const EVENT_ICON: Record<GlobalEventId, React.ReactNode> = {
  marea: <Waves className="w-4 h-4 shrink-0 text-[#2dd4bf]" aria-hidden="true" />,
  tormenta_bioluminiscente: (
    <CloudRain className="w-4 h-4 shrink-0 text-[#38bdf8]" aria-hidden="true" />
  ),
  pulso_volcanico: <Flame className="w-4 h-4 shrink-0 text-[#f97316]" aria-hidden="true" />,
};

const PHASE_LABEL: Record<ActiveEventSnapshot['phase'], string> = {
  aviso: 'Próximo',
  activo: 'En curso',
  post_evento: 'Ventana',
};

function formatCountdown(remainingSec: number): string {
  const total = Math.max(0, Math.ceil(remainingSec));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const EventBannerChip: React.FC<EventBannerChipProps> = React.memo(
  ({ activeEvent, hidden = false, variant, onClick }) => {
    const [announcement, setAnnouncement] = useState('');
    const lastPhaseKeyRef = useRef<string>('');

    useEffect(() => {
      if (!activeEvent) {
        lastPhaseKeyRef.current = '';
        return;
      }
      const phaseKey = `${activeEvent.id}:${activeEvent.phase}`;
      if (phaseKey !== lastPhaseKeyRef.current) {
        lastPhaseKeyRef.current = phaseKey;
        const biomesText = activeEvent.affectedBiomes
          .map((b) => BIOME_LABELS[b].name)
          .join(', ');
        setAnnouncement(`${PHASE_LABEL[activeEvent.phase]}: ${activeEvent.title} en ${biomesText}`);
      }
    }, [activeEvent]);

    if (!activeEvent || hidden) {
      return null;
    }

    const primaryBiome = activeEvent.affectedBiomes[0];
    const primaryAccent = BIOME_LABELS[primaryBiome].color;
    const biomeSummary = activeEvent.affectedBiomes
      .map((b) => BIOME_LABELS[b].name.split(' ')[0])
      .join(' · ');
    const clock = formatCountdown(activeEvent.remainingSec);

    const borderClass =
      activeEvent.phase === 'aviso'
        ? 'border-amber-300/45 border-dashed'
        : activeEvent.phase === 'post_evento'
          ? 'border-emerald-400/50'
          : 'border-white/25';

    const phaseTextClass =
      activeEvent.phase === 'aviso'
        ? 'text-amber-200'
        : activeEvent.phase === 'post_evento'
          ? 'text-emerald-200'
          : 'text-[#d6d3c9]';

    const ariaLabel = `${PHASE_LABEL[activeEvent.phase]}: ${activeEvent.title} en ${biomeSummary}, ${Math.max(0, Math.ceil(activeEvent.remainingSec))} segundos restantes. Pulsar para orientar o abrir mapa.`;

    return (
      <>
        {variant === 'desktop' && (
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {announcement}
          </span>
        )}

        <button
          type="button"
          onClick={onClick}
          aria-label={ariaLabel}
          style={
            activeEvent.phase === 'activo'
              ? { borderColor: `${primaryAccent}66` }
              : undefined
          }
          className={
            variant === 'mobile'
              ? `md:hidden pointer-events-auto min-h-[44px] w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#0e1511]/92 border ${borderClass} shadow-xl text-left hover:bg-[#152019] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors cursor-pointer motion-reduce:animate-none`
              : `hidden md:flex fixed top-4 right-4 z-10 pointer-events-auto min-h-[44px] items-center gap-3 px-3.5 py-2 rounded-xl bg-[#0e1511]/92 border ${borderClass} shadow-xl text-left hover:bg-[#152019] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors cursor-pointer max-w-xs motion-reduce:animate-none`
          }
        >
          {EVENT_ICON[activeEvent.id]}

          {variant === 'mobile' ? (
            <div className="min-w-0 flex-1 flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-[#f4f1ea]">
                {activeEvent.title}
              </span>
              <span className="shrink-0 flex items-center gap-1.5 text-xs font-mono-tabular text-[#d6d3c9]">
                <span>{clock}</span>
                <span className={`font-sans font-medium ${phaseTextClass}`}>Ir</span>
                <ArrowRight className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              </span>
            </div>
          ) : (
            <div className="min-w-0 flex-1">
              <div className={`text-[11px] font-medium leading-tight ${phaseTextClass}`}>
                {PHASE_LABEL[activeEvent.phase]} · {biomeSummary}
              </div>
              <div className="flex items-center justify-between gap-3 mt-0.5">
                <span className="text-xs font-semibold text-[#f4f1ea] truncate">
                  {activeEvent.title}
                </span>
                <span className="shrink-0 flex items-center gap-1 text-xs font-mono-tabular text-[#f4f1ea]">
                  <span>{clock}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                </span>
              </div>
            </div>
          )}
        </button>
      </>
    );
  },
);
