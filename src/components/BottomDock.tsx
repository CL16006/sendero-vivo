import React from 'react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Flame,
  FlaskConical,
  GitBranch,
  Home,
  ListChecks,
  Lock,
  Plane,
  ScanLine,
  Sun,
  TestTube2,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { EquipmentId, TimeOfDay, WeatherType } from '../game/types';
import { EQUIPMENT_CATALOG } from '../game/worldData';

interface BottomDockProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  discoveredCount: number;
  totalSpecies: number;
  completedMissionsCount: number;
  totalMissions: number;
  volcanoStationsCount: number;
  totalVolcanoStations: number;
  collectedSamplesCount: number;
  totalSamples: number;
  solvedTrophicCount: number;
  totalTrophic: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  autoCycle: boolean;
  equippedTool: EquipmentId;
  unlockedTools: EquipmentId[];
  isCrouching: boolean;
  binocularsActive: boolean;
  droneActive: boolean;
  muted: boolean;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  onChangeWeather: (weather: WeatherType) => void;
  onToggleAutoCycle: () => void;
  onSelectTool: (tool: EquipmentId) => void;
  onUseTool: () => void;
  onToggleCrouch: () => void;
  onToggleMute: () => void;
  onOpenFieldGuide: () => void;
  onOpenLab: () => void;
  onOpenFoodWeb: () => void;
  onOpenMissions: () => void;
  onOpenMap: () => void;
  onOpenVolcanoGuide: () => void;
  onResetCamp: () => void;
}

const TIME_OPTIONS: Array<{ id: TimeOfDay; label: string }> = [
  { id: 'amanecer', label: 'Amanecer' },
  { id: 'mediodia', label: 'Día' },
  { id: 'atardecer', label: 'Tarde' },
  { id: 'crepusculo', label: 'Noche' },
];

const WEATHER_OPTIONS: Array<{ id: WeatherType; label: string }> = [
  { id: 'despejado', label: 'Claro' },
  { id: 'lluvia', label: 'Lluvia' },
  { id: 'niebla', label: 'Niebla' },
];

const TOOL_ICON: Record<EquipmentId, React.ReactNode> = {
  scanner: <ScanLine className="w-3.5 h-3.5" />,
  sampler: <TestTube2 className="w-3.5 h-3.5" />,
  binoculars: <Eye className="w-3.5 h-3.5" />,
  camera_trap: <Camera className="w-3.5 h-3.5" />,
  diving_suit: <Waves className="w-3.5 h-3.5" />,
  drone: <Plane className="w-3.5 h-3.5" />,
};

export const BottomDock: React.FC<BottomDockProps> = React.memo(({
  collapsed,
  onToggleCollapse,
  discoveredCount,
  totalSpecies,
  completedMissionsCount,
  totalMissions,
  volcanoStationsCount,
  totalVolcanoStations,
  collectedSamplesCount,
  totalSamples,
  solvedTrophicCount,
  totalTrophic,
  timeOfDay,
  weather,
  autoCycle,
  equippedTool,
  unlockedTools,
  isCrouching,
  binocularsActive,
  droneActive,
  muted,
  onChangeTimeOfDay,
  onChangeWeather,
  onToggleAutoCycle,
  onSelectTool,
  onUseTool,
  onToggleCrouch,
  onToggleMute,
  onOpenFieldGuide,
  onOpenLab,
  onOpenFoodWeb,
  onOpenMissions,
  onOpenMap,
  onOpenVolcanoGuide,
  onResetCamp,
}) => {
  return (
    <div
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center pointer-events-none max-w-[96vw]"
      style={{
        transform: `translate(-50%, ${collapsed ? 'calc(100% - 34px)' : '0px'})`,
        transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <button
        type="button"
        onClick={onToggleCollapse}
        className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-[11px] font-medium text-[#d6d3c9] bg-[#0e1511]/95 border border-b-0 border-white/15 hover:bg-[#18241d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title="Mostrar u ocultar barra de herramientas (Tecla H)"
      >
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        <span>{collapsed ? 'Mostrar controles (H)' : 'Modo libre (H)'}</span>
      </button>

      <div className="pointer-events-auto flex flex-col items-center gap-1.5 px-3 py-2 rounded-2xl bg-[#0e1511]/95 border border-white/15 shadow-2xl">
        {/* Top Row: Equipment Slots 1-6 + Stealth + Atmosphere */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {/* Tools Strip */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10">
            {EQUIPMENT_CATALOG.map((tool) => {
              const unlocked = unlockedTools.includes(tool.id);
              const selected = equippedTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  title={`${tool.name} [${tool.hotkey}] — ${unlocked ? tool.summary : tool.unlockRequirementLabel}`}
                  className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selected
                      ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/40'
                      : unlocked
                      ? 'text-[#c7c4b8] hover:text-white hover:bg-white/8 border border-transparent'
                      : 'text-[#6e6d65] border border-transparent'
                  }`}
                >
                  <span className="font-mono-tabular opacity-75">{tool.hotkey}</span>
                  {unlocked ? TOOL_ICON[tool.id] : <Lock className="w-3 h-3" />}
                  <span className="hidden md:inline">{tool.name.split(' ')[0]}</span>
                </button>
              );
            })}
            {(equippedTool === 'binoculars' ||
              equippedTool === 'camera_trap' ||
              equippedTool === 'drone') && (
              <button
                type="button"
                onClick={onUseTool}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-cyan-500/25 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/35 whitespace-nowrap shrink-0 cursor-pointer"
                title="Usar herramienta equipada (Tecla F)"
              >
                {equippedTool === 'binoculars'
                  ? binocularsActive
                    ? '[F] Cerrar'
                    : '[F] Zoom'
                  : equippedTool === 'drone'
                  ? droneActive
                    ? '[F] Aterrizar'
                    : '[F] Volar'
                  : '[F] Colocar'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCrouch}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isCrouching
                ? 'bg-amber-500/25 text-amber-200 border-amber-400/40'
                : 'bg-black/35 text-[#c7c4b8] border-white/10 hover:text-white'
            }`}
            title="Agacharse para avanzar en sigilo (Tecla Z)"
          >
            {isCrouching ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            <span>Sigilo [Z]</span>
          </button>

          {/* Time of day + Auto Cycle */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10"
            role="group"
            aria-label="Hora del día"
          >
            <Sun className="w-3.5 h-3.5 text-amber-300/80 ml-1 shrink-0" aria-hidden="true" />
            {TIME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTimeOfDay(opt.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  timeOfDay === opt.id
                    ? 'bg-white/18 text-white'
                    : 'text-[#b6b4aa] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onToggleAutoCycle}
              title="Activar o pausar ciclo dinámico día/noche y clima"
              className={`px-2 py-1 rounded-lg text-[11px] font-mono-tabular transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                autoCycle
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'text-[#8b8980] hover:text-white'
              }`}
            >
              Auto
            </button>
          </div>

          {/* Weather Selector */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10"
            role="group"
            aria-label="Clima"
          >
            <CloudRain className="w-3.5 h-3.5 text-sky-300/80 ml-1 shrink-0" aria-hidden="true" />
            {WEATHER_OPTIONS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => onChangeWeather(w.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  weather === w.id
                    ? 'bg-sky-500/22 text-sky-200'
                    : 'text-[#b6b4aa] hover:text-white'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Row: Primary Expedition Panels */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={onOpenFieldGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/16 text-emerald-200 border border-emerald-400/25 hover:bg-emerald-500/26 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
            <span>Diario</span>
            <span className="font-mono-tabular text-[11px] text-emerald-300/90">
              {discoveredCount}/{totalSpecies}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenLab}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-cyan-500/16 text-cyan-200 border border-cyan-400/25 hover:bg-cyan-500/26 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />
            <span>Laboratorio</span>
            <span className="font-mono-tabular text-[11px] text-cyan-300/90">
              {collectedSamplesCount}/{totalSamples}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenFoodWeb}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-teal-500/16 text-teal-200 border border-teal-400/25 hover:bg-teal-500/26 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-teal-400" />
            <span>Red Trófica</span>
            <span className="font-mono-tabular text-[11px] text-teal-300/90">
              {solvedTrophicCount}/{totalTrophic}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-amber-500/14 text-amber-200 border border-amber-400/25 hover:bg-amber-500/24 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListChecks className="w-3.5 h-3.5 text-amber-400" />
            <span>Misiones</span>
            <span className="font-mono-tabular text-[11px] text-amber-300/90">
              {completedMissionsCount}/{totalMissions}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/8 text-[#f4f1ea] border border-white/12 hover:bg-white/14 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-sky-400" />
            <span>Mapa</span>
          </button>

          <button
            type="button"
            onClick={onOpenVolcanoGuide}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-orange-500/14 text-orange-200 border border-orange-400/25 hover:bg-orange-500/24 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Guía de vulcanología y estaciones del volcán"
          >
            <Flame className="w-3.5 h-3.5 text-orange-400" />
            <span>Volcán</span>
            <span className="font-mono-tabular text-[11px] text-orange-300/90">
              {volcanoStationsCount}/{totalVolcanoStations}
            </span>
          </button>

          <button
            type="button"
            onClick={onResetCamp}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium bg-white/6 text-[#d6d3c9] border border-white/10 hover:bg-white/12 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Regresar a la Estación Base"
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Base</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex items-center justify-center w-8 h-8 rounded-xl bg-white/6 text-[#d6d3c9] border border-white/10 hover:bg-white/12 hover:text-white transition-colors shrink-0 cursor-pointer"
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
});
