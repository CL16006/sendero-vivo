import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Compass,
  Eye,
  EyeOff,
  Flame,
  FlaskConical,
  GitBranch,
  Home,
  LayoutGrid,
  ListChecks,
  Lock,
  Moon,
  Plane,
  ScanLine,
  Sun,
  Sunrise,
  Sunset,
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
  scanner: <ScanLine className="w-3.5 h-3.5" aria-hidden="true" />,
  sampler: <TestTube2 className="w-3.5 h-3.5" aria-hidden="true" />,
  binoculars: <Eye className="w-3.5 h-3.5" aria-hidden="true" />,
  camera_trap: <Camera className="w-3.5 h-3.5" aria-hidden="true" />,
  diving_suit: <Waves className="w-3.5 h-3.5" aria-hidden="true" />,
  drone: <Plane className="w-3.5 h-3.5" aria-hidden="true" />,
};

function renderTimeIcon(timeOfDay: TimeOfDay) {
  switch (timeOfDay) {
    case 'amanecer':
      return <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />;
    case 'mediodia':
      return <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />;
    case 'atardecer':
      return <Sunset className="w-3.5 h-3.5 text-orange-300 shrink-0" aria-hidden="true" />;
    case 'crepusculo':
      return <Moon className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />;
  }
}

function renderWeatherIcon(weather: WeatherType) {
  switch (weather) {
    case 'despejado':
      return null;
    case 'lluvia':
      return <CloudRain className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />;
    case 'niebla':
      return <CloudFog className="w-3.5 h-3.5 text-[#a5a399] shrink-0" aria-hidden="true" />;
  }
}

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
  const [atmosphereOpen, setAtmosphereOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const atmosphereRef = useRef<HTMLDivElement | null>(null);
  const mobileDrawerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (collapsed) {
      setAtmosphereOpen(false);
      setMobileMenuOpen(false);
    }
  }, [collapsed]);

  useEffect(() => {
    if (!atmosphereOpen && !mobileMenuOpen) return;

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        atmosphereOpen &&
        atmosphereRef.current &&
        !atmosphereRef.current.contains(target)
      ) {
        setAtmosphereOpen(false);
      }
      if (
        mobileMenuOpen &&
        mobileDrawerRef.current &&
        !mobileDrawerRef.current.contains(target)
      ) {
        setMobileMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAtmosphereOpen(false);
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [atmosphereOpen, mobileMenuOpen]);

  const currentTimeLabel =
    TIME_OPTIONS.find((opt) => opt.id === timeOfDay)?.label ?? 'Amanecer';
  const currentWeatherLabel =
    WEATHER_OPTIONS.find((opt) => opt.id === weather)?.label ?? 'Claro';

  const journalItems = [
    {
      id: 'guide',
      label: 'Diario',
      count: `${discoveredCount}/${totalSpecies}`,
      icon: <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />,
      title: 'Guía de Campo (Tecla C)',
      onClick: onOpenFieldGuide,
    },
    {
      id: 'lab',
      label: 'Laboratorio',
      count: `${collectedSamplesCount}/${totalSamples}`,
      icon: <FlaskConical className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />,
      title: 'Laboratorio Ecológico (Tecla L)',
      onClick: onOpenLab,
    },
    {
      id: 'foodweb',
      label: 'Red Trófica',
      count: `${solvedTrophicCount}/${totalTrophic}`,
      icon: <GitBranch className="w-3.5 h-3.5 text-teal-400 shrink-0" aria-hidden="true" />,
      title: 'Red Trófica del Ecosistema',
      onClick: onOpenFoodWeb,
    },
    {
      id: 'missions',
      label: 'Misiones',
      count: `${completedMissionsCount}/${totalMissions}`,
      icon: <ListChecks className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />,
      title: 'Bitácora de Misiones',
      onClick: onOpenMissions,
    },
    {
      id: 'map',
      label: 'Mapa',
      count: 'M',
      icon: <Compass className="w-3.5 h-3.5 text-[#d6d3c9] shrink-0" aria-hidden="true" />,
      title: 'Mapa y Radar Táctico (Tecla M)',
      onClick: onOpenMap,
    },
    {
      id: 'volcano',
      label: 'Volcán',
      count: `${volcanoStationsCount}/${totalVolcanoStations}`,
      icon: <Flame className="w-3.5 h-3.5 text-orange-400 shrink-0" aria-hidden="true" />,
      title: 'Guía de vulcanología y estaciones del volcán',
      onClick: onOpenVolcanoGuide,
    },
  ];

  const renderAtmosphereControls = () => (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#a5a399]">
            Hora del día
          </span>
          <button
            type="button"
            onClick={onToggleAutoCycle}
            className={`px-2 py-0.5 rounded-md text-[11px] font-mono-tabular border transition-colors cursor-pointer ${
              autoCycle
                ? 'bg-emerald-500/18 text-emerald-200 border-emerald-400/35'
                : 'bg-white/4 text-[#8b8980] border-white/10 hover:text-[#f4f1ea]'
            }`}
            title="Activar o pausar ciclo dinámico día/noche y clima"
          >
            Auto {autoCycle ? 'ON' : 'OFF'}
          </button>
        </div>
        <div className="grid grid-cols-4 gap-1" role="group" aria-label="Hora del día">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChangeTimeOfDay(opt.id)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                timeOfDay === opt.id
                  ? 'bg-white/14 text-[#f4f1ea] border-white/25'
                  : 'bg-white/4 text-[#a5a399] border-transparent hover:text-[#f4f1ea] hover:bg-white/8'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#a5a399] mb-1.5">
          Clima
        </div>
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="Clima">
          {WEATHER_OPTIONS.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => onChangeWeather(w.id)}
              className={`px-2 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                weather === w.id
                  ? 'bg-sky-500/18 text-sky-200 border-sky-400/35'
                  : 'bg-white/4 text-[#a5a399] border-transparent hover:text-[#f4f1ea] hover:bg-white/8'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* 1. RIGHT PERIMETER RAIL (Desktop md+): Bitácora & Investigación */}
      <aside
        aria-label="Módulos de bitácora"
        aria-hidden={collapsed || undefined}
        inert={collapsed}
        className={`hidden md:flex fixed right-4 top-1/2 -translate-y-1/2 z-20 flex-col gap-1 p-1.5 rounded-2xl bg-[#0e1511]/92 border border-white/15 shadow-2xl transition-all duration-200 ${
          collapsed
            ? 'opacity-0 translate-x-6 pointer-events-none'
            : 'opacity-100 translate-x-0 pointer-events-auto'
        }`}
      >
        <div className="px-2 pt-1 pb-0.5 text-[10px] font-mono-tabular uppercase tracking-widest text-[#8b8980]">
          Bitácora
        </div>
        {journalItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            title={item.title}
            className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#f4f1ea] border border-transparent hover:bg-[#152019] hover:border-white/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {item.icon}
              <span>{item.label}</span>
            </span>
            <span className="font-mono-tabular text-[11px] text-[#a5a399]">{item.count}</span>
          </button>
        ))}
      </aside>

      {/* 2. BOTTOM-RIGHT PERIMETER CHIP (Desktop md+): Clima/Hora + Base + Audio */}
      <div
        ref={atmosphereRef}
        aria-hidden={collapsed || undefined}
        inert={collapsed}
        className={`hidden md:flex fixed bottom-3 right-4 z-20 flex-col items-end transition-all duration-200 ${
          collapsed
            ? 'opacity-0 translate-y-4 pointer-events-none'
            : 'opacity-100 translate-y-0 pointer-events-auto'
        }`}
      >
        {atmosphereOpen && (
          <div className="mb-2 w-64 p-3 rounded-2xl bg-[#0e1511]/95 border border-white/15 shadow-2xl">
            {renderAtmosphereControls()}
          </div>
        )}

        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#0e1511]/92 border border-white/15 shadow-xl">
          <button
            type="button"
            onClick={() => setAtmosphereOpen((prev) => !prev)}
            aria-expanded={atmosphereOpen}
            title="Ajustar hora del día y clima"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              atmosphereOpen
                ? 'bg-[#152019] border-white/25 text-[#f4f1ea]'
                : 'border-transparent text-[#d6d3c9] hover:bg-[#152019] hover:text-[#f4f1ea]'
            }`}
          >
            {renderTimeIcon(timeOfDay)}
            <span>{currentTimeLabel}</span>
            <span className="text-[#8b8980]">·</span>
            {renderWeatherIcon(weather)}
            <span>{currentWeatherLabel}</span>
            {autoCycle && (
              <span className="ml-0.5 text-[10px] font-mono-tabular text-emerald-300">
                Auto
              </span>
            )}
          </button>

          <div className="h-4 w-px bg-white/12 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onResetCamp}
            title="Regresar a la Estación Base"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium text-[#d6d3c9] border border-transparent hover:bg-[#152019] hover:text-[#f4f1ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Base</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
            title={muted ? 'Activar sonido' : 'Silenciar sonido'}
            className="flex items-center justify-center w-8 h-8 rounded-xl text-[#d6d3c9] border border-transparent hover:bg-[#152019] hover:text-[#f4f1ea] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors shrink-0 cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" aria-hidden="true" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* 3. BOTTOM-CENTER PERIMETER BELT: Equipo 1-6 + Sigilo (1 línea) */}
      <div
        className="fixed bottom-3 left-1/2 md:left-[calc(50%-120px)] lg:left-[calc(50%-160px)] xl:left-[calc(50%-20px)] 2xl:left-1/2 z-20 flex flex-col items-center pointer-events-none max-w-[96vw]"
        style={{
          transform: `translate(-50%, ${collapsed ? 'calc(100% - 34px)' : '0px'})`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
        {/* Mobile drawer (< md) + tab row. The ref boundary keeps clicks on the
            dock belt outside the popover and closes the drawer. */}
        <div ref={mobileDrawerRef} className="flex w-full flex-col items-center pointer-events-none">
          {/* Mobile drawer (< md) for Bitácora + Clima + Base */}
          {mobileMenuOpen && !collapsed && (
            <div
              id="mobile-journal-drawer"
              className="md:hidden pointer-events-auto mb-2 w-[min(358px,92vw)] p-3 rounded-2xl bg-[#0e1511]/95 border border-white/15 shadow-2xl space-y-3"
            >
              <div className="grid grid-cols-2 gap-1.5">
                {journalItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      item.onClick();
                    }}
                    className="min-h-[44px] flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/4 border border-white/10 text-xs font-medium text-[#f4f1ea] hover:bg-[#152019] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#a5a399] shrink-0">
                      {item.count}
                    </span>
                  </button>
                ))}
              </div>
  
              <div className="pt-2 border-t border-white/10">
                {renderAtmosphereControls()}
              </div>
  
              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onResetCamp();
                  }}
                  className="min-h-[44px] flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 border border-white/12 text-xs font-medium text-[#f4f1ea]"
                >
                  <Home className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Estación Base</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Activar sonido' : 'Silenciar sonido'}
                  className="min-h-[44px] px-4 rounded-xl bg-white/6 border border-white/12 flex items-center justify-center text-[#f4f1ea]"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-rose-400" aria-hidden="true" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}
  
          <div className="pointer-events-auto flex items-end gap-1">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-[11px] font-medium text-[#d6d3c9] bg-[#0e1511]/92 border border-b-0 border-white/15 hover:bg-[#152019] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Mostrar u ocultar barra de herramientas (Tecla H)"
            >
              {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>{collapsed ? 'Mostrar controles (H)' : 'Modo libre (H)'}</span>
            </button>
  
            {!collapsed && (
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-journal-drawer"
                className={`md:hidden flex items-center gap-1.5 px-2.5 py-1 rounded-t-lg text-[11px] font-medium border border-b-0 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                  mobileMenuOpen
                    ? 'bg-[#152019] text-[#f4f1ea] border-white/25'
                    : 'bg-[#0e1511]/92 text-[#d6d3c9] border-white/15 hover:bg-[#152019] hover:text-[#f4f1ea]'
                }`}
                title="Abrir Bitácora, Clima y Estación Base"
              >
                <LayoutGrid className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                <span>Bitácora</span>
              </button>
            )}
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-2xl bg-[#0e1511]/92 border border-white/15 shadow-2xl max-w-full">
          {/* Equipment Slots 1-6 */}
          <div className="flex items-center gap-1">
            {EQUIPMENT_CATALOG.map((tool) => {
              const unlocked = unlockedTools.includes(tool.id);
              const selected = equippedTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  title={`${tool.name} [${tool.hotkey}] — ${unlocked ? tool.summary : tool.unlockRequirementLabel}`}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-xl text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    selected
                      ? 'bg-emerald-500/20 text-[#f4f1ea] border border-emerald-400/45'
                      : unlocked
                      ? 'text-[#d6d3c9] hover:text-[#f4f1ea] hover:bg-[#152019] border border-transparent'
                      : 'text-[#6e6d65] border border-transparent'
                  }`}
                >
                  <span className="hidden sm:inline font-mono-tabular opacity-75">{tool.hotkey}</span>
                  {unlocked ? TOOL_ICON[tool.id] : <Lock className="w-3 h-3" aria-hidden="true" />}
                  <span className="hidden lg:inline">{tool.name.split(' ')[0]}</span>
                </button>
              );
            })}

            {(equippedTool === 'binoculars' ||
              equippedTool === 'camera_trap' ||
              equippedTool === 'drone') && (
              <button
                type="button"
                onClick={onUseTool}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-mono-tabular font-semibold bg-sky-500/20 text-sky-200 border border-sky-400/40 hover:bg-sky-500/30 whitespace-nowrap shrink-0 cursor-pointer"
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

          <div className="h-4 w-px bg-white/12 shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={onToggleCrouch}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
              isCrouching
                ? 'bg-amber-500/20 text-amber-200 border-amber-400/45'
                : 'border-transparent text-[#d6d3c9] hover:bg-[#152019] hover:text-[#f4f1ea]'
            }`}
            title="Agacharse para avanzar en sigilo (Tecla Z)"
          >
            {isCrouching ? (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">Sigilo</span>
            <span className="hidden sm:inline font-mono-tabular text-[11px] text-[#a5a399]">[Z]</span>
          </button>
        </div>
      </div>
    </>
  );
});
