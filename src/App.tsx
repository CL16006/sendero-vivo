import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Crosshair,
  Eye,
  EyeOff,
  ScanLine,
  Volume2,
  Wind,
  X,
} from 'lucide-react';
import { BottomDock } from './components/BottomDock';
import { EventBannerChip } from './components/EventBannerChip';
import { SpeciesIllustration } from './components/SpeciesIllustration';
import { TopCompass } from './components/TopCompass';
import { TouchJoystick } from './components/TouchJoystick';
import { soundEngine } from './game/audio';
import { createInitialBiomeHealthMap } from './game/engine/biomeHealth';
import {
  extractSavedProgress,
  hasSavedProgressChanged,
  SavedProgress,
} from './game/engine/saveProgress';
import {
  BiomeId,
  EquipmentId,
  SpeciesDefinition,
  TimeOfDay,
  WeatherType,
  WorldSnapshot,
} from './game/types';
import { WorldEngine } from './game/WorldEngine';
import {
  BIOME_LABELS,
  CANYON_CENTER_X,
  CANYON_CENTER_Z,
  COAST_CENTER_X,
  COAST_CENTER_Z,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  MISSION_INTERACTABLES,
  MISSIONS_CATALOG,
  SAMPLE_NODES,
  SPECIES_CATALOG,
  TROPHIC_LINKS,
  VOLCANO_CENTER_X,
  VOLCANO_CENTER_Z,
} from './game/worldData';

const FieldGuideModal = lazy(() =>
  import('./components/FieldGuideModal').then((m) => ({ default: m.FieldGuideModal })),
);
const LabModal = lazy(() =>
  import('./components/LabModal').then((m) => ({ default: m.LabModal })),
);
const FoodWebModal = lazy(() =>
  import('./components/FoodWebModal').then((m) => ({ default: m.FoodWebModal })),
);
const MissionsModal = lazy(() =>
  import('./components/MissionsModal').then((m) => ({ default: m.MissionsModal })),
);
const MapRadarModal = lazy(() =>
  import('./components/MapRadarModal').then((m) => ({ default: m.MapRadarModal })),
);
const VolcanoInfoModal = lazy(() =>
  import('./components/VolcanoInfoModal').then((m) => ({ default: m.VolcanoInfoModal })),
);

const STORAGE_KEY = 'sendero_vivo_save_v1';
const VOLCANO_STATIONS_TOTAL = MISSION_INTERACTABLES.filter((i) => i.kind === 'volcano_info');

const BIOME_CENTERS: Record<BiomeId, [number, number]> = {
  bosque: [0, -12],
  humedal: [LAKE_CENTER_X, LAKE_CENTER_Z],
  pradera: [54, -8],
  claro: [-48, -48],
  canon: [CANYON_CENTER_X, CANYON_CENTER_Z],
  costa: [COAST_CENTER_X, COAST_CENTER_Z],
  volcan: [VOLCANO_CENTER_X, VOLCANO_CENTER_Z + 12],
};

function loadSavedProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        discoveredSpecies: Array.isArray(parsed.discoveredSpecies) ? parsed.discoveredSpecies : [],
        completedInteractables: Array.isArray(parsed.completedInteractables)
          ? parsed.completedInteractables
          : [],
        completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
        discoveredClues: Array.isArray(parsed.discoveredClues) ? parsed.discoveredClues : [],
        collectedSamples: Array.isArray(parsed.collectedSamples) ? parsed.collectedSamples : [],
        analyzedSamples: Array.isArray(parsed.analyzedSamples) ? parsed.analyzedSamples : [],
        craftedRemedies: Array.isArray(parsed.craftedRemedies) ? parsed.craftedRemedies : [],
        healedAnimals: Array.isArray(parsed.healedAnimals) ? parsed.healedAnimals : [],
        solvedTrophicLinks: Array.isArray(parsed.solvedTrophicLinks)
          ? parsed.solvedTrophicLinks
          : [],
        cameraTraps: Array.isArray(parsed.cameraTraps) ? parsed.cameraTraps : [],
        timeOfDay: parsed.timeOfDay || 'mediodia',
        weather: parsed.weather || 'despejado',
        autoCycle: Boolean(parsed.autoCycle),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    discoveredSpecies: [],
    completedInteractables: [],
    completedMissions: [],
    discoveredClues: [],
    collectedSamples: [],
    analyzedSamples: [],
    craftedRemedies: [],
    healedAnimals: [],
    solvedTrophicLinks: [],
    cameraTraps: [],
    timeOfDay: 'mediodia',
    weather: 'despejado',
    autoCycle: false,
  };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<WorldEngine | null>(null);

  const [snapshot, setSnapshot] = useState<WorldSnapshot>(() => {
    const saved = loadSavedProgress();
    return {
      playerX: 0,
      playerZ: 6,
      playerAltitude: 100,
      playerYaw: Math.PI,
      cameraYaw: 0.25,
      biome: 'bosque',
      discoveredSpecies: saved.discoveredSpecies,
      completedInteractables: saved.completedInteractables,
      completedMissions: saved.completedMissions,
      discoveredClues: saved.discoveredClues,
      collectedSamples: saved.collectedSamples,
      analyzedSamples: saved.analyzedSamples,
      craftedRemedies: saved.craftedRemedies,
      healedAnimals: saved.healedAnimals,
      solvedTrophicLinks: saved.solvedTrophicLinks,
      cameraTraps: saved.cameraTraps,
      equippedTool: 'scanner',
      unlockedTools: ['scanner', 'sampler'],
      binocularsActive: false,
      droneActive: false,
      dronePos: null,
      isCrouching: false,
      noiseLevel: 0,
      windAngleRad: 0.6,
      windStrength: 0.6,
      scentExposed: false,
      alertedSpeciesName: null,
      ecosystemHealth: 0,
      biomeHealth: createInitialBiomeHealthMap(),
      biomeDisturbance: {
        bosque: 0,
        humedal: 0,
        pradera: 0,
        claro: 0,
        canon: 0,
        costa: 0,
        volcan: 0,
      },
      nearbyTarget: null,
      scanProgress: 0,
      isScanning: false,
      trackedTarget: null,
      timeOfDay: saved.timeOfDay,
      weather: saved.weather,
      autoCycle: saved.autoCycle,
      postRainActive: false,
      activeEvent: null,
    };
  });

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [muted, setMuted] = useState(false);
  const [fieldGuideOpen, setFieldGuideOpen] = useState(false);
  const [selectedGuideSpeciesId, setSelectedGuideSpeciesId] = useState<string | null>(null);
  const [labOpen, setLabOpen] = useState(false);
  const [foodWebOpen, setFoodWebOpen] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [volcanoModalOpen, setVolcanoModalOpen] = useState(false);
  const [selectedVolcanoStationId, setSelectedVolcanoStationId] = useState<string | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [discoveryToast, setDiscoveryToast] = useState<SpeciesDefinition | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number>(0);
  const bannerTimerRef = useRef<number>(0);
  const lastSavedRef = useRef<SavedProgress | null>(null);

  const closeAllModals = useCallback(() => {
    setFieldGuideOpen(false);
    setLabOpen(false);
    setFoodWebOpen(false);
    setMissionsOpen(false);
    setMapOpen(false);
    setVolcanoModalOpen(false);
  }, []);

  const showBanner = useCallback((msg: string) => {
    setBannerMessage(msg);
    clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBannerMessage(null), 4400);
  }, []);

  useEffect(() => {
    setIsTouchDevice('ontouchstart' in window || navigator.maxTouchPoints > 0);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSave = loadSavedProgress();
    lastSavedRef.current = initialSave;

    const engine = new WorldEngine(
      mount,
      {
        onSnapshot: (next) => {
          setSnapshot(next);
          if (hasSavedProgressChanged(lastSavedRef.current, next)) {
            const toSave = extractSavedProgress(next);
            lastSavedRef.current = toSave;
            try {
              localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
            } catch {
              // Ignore storage write errors
            }
          }
        },
        onSpeciesDiscovered: (species) => {
          setDiscoveryToast(species);
          clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setDiscoveryToast(null), 5200);
        },
        onMissionCompleted: (missionTitle) => {
          showBanner(`Misión completada: ${missionTitle}`);
        },
        onVolcanoInfoOpened: (interactable) => {
          closeAllModals();
          setSelectedVolcanoStationId(interactable.id);
          setVolcanoModalOpen(true);
        },
        onActionFeedback: (msg) => {
          showBanner(msg);
        },
        onContextLost: (lost) => {
          setContextLost(lost);
        },
      },
      initialSave,
    );

    engineRef.current = engine;

    return () => {
      clearTimeout(toastTimerRef.current);
      clearTimeout(bannerTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [closeAllModals, showBanner]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.code === 'KeyH') {
        setDockCollapsed((prev) => !prev);
      } else if (e.code === 'Escape') {
        closeAllModals();
      } else if (e.code === 'KeyM') {
        setMapOpen((prev) => {
          const next = !prev;
          if (next) {
            setFieldGuideOpen(false);
            setLabOpen(false);
            setFoodWebOpen(false);
            setMissionsOpen(false);
            setVolcanoModalOpen(false);
          }
          return next;
        });
      } else if (e.code === 'KeyC') {
        setFieldGuideOpen((prev) => {
          const next = !prev;
          if (next) {
            setLabOpen(false);
            setFoodWebOpen(false);
            setMapOpen(false);
            setMissionsOpen(false);
            setVolcanoModalOpen(false);
          }
          return next;
        });
      } else if (e.code === 'KeyL') {
        setLabOpen((prev) => {
          const next = !prev;
          if (next) {
            setFieldGuideOpen(false);
            setFoodWebOpen(false);
            setMapOpen(false);
            setMissionsOpen(false);
            setVolcanoModalOpen(false);
          }
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAllModals]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleChangeTimeOfDay = useCallback((tod: TimeOfDay) => {
    engineRef.current?.setTimeOfDay(tod);
  }, []);

  const handleChangeWeather = useCallback((weather: WeatherType) => {
    engineRef.current?.setWeather(weather);
  }, []);

  const handleToggleAutoCycle = useCallback(() => {
    engineRef.current?.setAutoCycle(!snapshot.autoCycle);
  }, [snapshot.autoCycle]);

  const handleSelectTool = useCallback((tool: EquipmentId) => {
    engineRef.current?.setEquippedTool(tool);
  }, []);

  const handleTrackSpecies = useCallback(
    (sp: SpeciesDefinition) => {
      engineRef.current?.setTrackedTarget(sp.name, sp.position[0], sp.position[1]);
      showBanner(`Brújula fijada hacia: ${sp.name}`);
    },
    [showBanner],
  );

  const handleTrackTarget = useCallback(
    (label: string, x: number, z: number) => {
      engineRef.current?.setTrackedTarget(label, x, z);
      showBanner(`Brújula fijada hacia: ${label}`);
    },
    [showBanner],
  );

  const handleToggleDockCollapse = useCallback(() => setDockCollapsed((p) => !p), []);
  const handleUseTool = useCallback(() => engineRef.current?.useEquippedTool(), []);
  const handleToggleCrouch = useCallback(() => engineRef.current?.toggleCrouch(), []);
  const handleResetCamp = useCallback(() => engineRef.current?.resetPlayerToCamp(), []);
  const handleOpenFieldGuide = useCallback(() => {
    closeAllModals();
    setSelectedGuideSpeciesId(null);
    setFieldGuideOpen(true);
  }, [closeAllModals]);
  const handleOpenLab = useCallback(() => {
    closeAllModals();
    setLabOpen(true);
  }, [closeAllModals]);
  const handleOpenFoodWeb = useCallback(() => {
    closeAllModals();
    setFoodWebOpen(true);
  }, [closeAllModals]);
  const handleOpenMissions = useCallback(() => {
    closeAllModals();
    setMissionsOpen(true);
  }, [closeAllModals]);
  const handleOpenMap = useCallback(() => {
    closeAllModals();
    setMapOpen(true);
  }, [closeAllModals]);
  const handleOpenVolcanoGuide = useCallback(() => {
    closeAllModals();
    setSelectedVolcanoStationId(null);
    setVolcanoModalOpen(true);
  }, [closeAllModals]);

  const handleCloseFieldGuide = useCallback(() => setFieldGuideOpen(false), []);
  const handleCloseLab = useCallback(() => setLabOpen(false), []);
  const handleCloseFoodWeb = useCallback(() => setFoodWebOpen(false), []);
  const handleCloseMissions = useCallback(() => setMissionsOpen(false), []);
  const handleCloseMap = useCallback(() => setMapOpen(false), []);
  const handleCloseVolcanoModal = useCallback(() => setVolcanoModalOpen(false), []);
  const handleSampleAnalyzed = useCallback(
    (sampleId: string) => engineRef.current?.markSampleAnalyzed(sampleId),
    [],
  );
  const handleRemedyCrafted = useCallback(
    (remedyId: string) => engineRef.current?.markRemedyCrafted(remedyId),
    [],
  );
  const handleTrophicLinkSolved = useCallback(
    (linkId: string) => engineRef.current?.markTrophicLinkSolved(linkId),
    [],
  );

  const biomeMeta = BIOME_LABELS[snapshot.biome];
  const nextActiveMission = useMemo(
    () => MISSIONS_CATALOG.find((m) => !snapshot.completedMissions.includes(m.id)),
    [snapshot.completedMissions],
  );

  const getActiveMissionRatio = () => {
    if (!nextActiveMission) return { cur: 1, req: 1 };
    if (
      nextActiveMission.targetType === 'scan_count' ||
      nextActiveMission.targetType === 'biome_diversity'
    ) {
      return {
        cur: Math.min(nextActiveMission.requiredCount, snapshot.discoveredSpecies.length),
        req: nextActiveMission.requiredCount,
      };
    }
    if (nextActiveMission.targetType === 'biome_species' && nextActiveMission.targetBiome) {
      const cur = SPECIES_CATALOG.filter(
        (sp) =>
          sp.biome === nextActiveMission.targetBiome &&
          snapshot.discoveredSpecies.includes(sp.id),
      ).length;
      return { cur, req: nextActiveMission.requiredCount };
    }
    if (nextActiveMission.targetType === 'interact_kind' && nextActiveMission.interactKind) {
      const cur = MISSION_INTERACTABLES.filter(
        (i) =>
          i.kind === nextActiveMission.interactKind &&
          snapshot.completedInteractables.includes(i.id),
      ).length;
      return { cur, req: nextActiveMission.requiredCount };
    }
    if (nextActiveMission.targetType === 'clues_count') {
      return {
        cur: Math.min(nextActiveMission.requiredCount, snapshot.discoveredClues.length),
        req: nextActiveMission.requiredCount,
      };
    }
    if (nextActiveMission.targetType === 'samples_analyzed') {
      return {
        cur: Math.min(nextActiveMission.requiredCount, snapshot.analyzedSamples.length),
        req: nextActiveMission.requiredCount,
      };
    }
    if (nextActiveMission.targetType === 'rescues_count') {
      return {
        cur: Math.min(nextActiveMission.requiredCount, snapshot.healedAnimals.length),
        req: nextActiveMission.requiredCount,
      };
    }
    if (nextActiveMission.targetType === 'trophic_links') {
      return {
        cur: Math.min(nextActiveMission.requiredCount, snapshot.solvedTrophicLinks.length),
        req: nextActiveMission.requiredCount,
      };
    }
    return { cur: 0, req: 1 };
  };

  const missionRatio = getActiveMissionRatio();
  const volcanoStationsUnlocked = useMemo(
    () =>
      VOLCANO_STATIONS_TOTAL.filter((i) => snapshot.completedInteractables.includes(i.id)).length,
    [snapshot.completedInteractables],
  );
  const anyModalOpen =
    fieldGuideOpen || labOpen || foodWebOpen || missionsOpen || mapOpen || volcanoModalOpen;
  const currentDisturbance = Math.round(snapshot.biomeDisturbance[snapshot.biome] || 0);
  const windDeg = Math.round((snapshot.windAngleRad * 180) / Math.PI);

  const handleEventChipClick = useCallback(() => {
    const activeEvent = snapshot.activeEvent;
    if (!activeEvent) return;
    if (activeEvent.affectedBiomes.includes(snapshot.biome)) {
      closeAllModals();
      setMapOpen(true);
      return;
    }
    let nearestBiome = activeEvent.affectedBiomes[0];
    let bestDist = Infinity;
    for (const biomeId of activeEvent.affectedBiomes) {
      const [bx, bz] = BIOME_CENTERS[biomeId];
      const d = Math.hypot(bx - snapshot.playerX, bz - snapshot.playerZ);
      if (d < bestDist) {
        bestDist = d;
        nearestBiome = biomeId;
      }
    }
    const [tx, tz] = BIOME_CENTERS[nearestBiome];
    engineRef.current?.setTrackedTarget(BIOME_LABELS[nearestBiome].name, tx, tz);
  }, [closeAllModals, snapshot.activeEvent, snapshot.biome, snapshot.playerX, snapshot.playerZ]);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0d1511]">
      {/* Isolated WebGL mount container */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#0d1511]/95 p-6 text-center">
          <h2 className="font-display text-2xl font-bold text-[#f4f1ea]">
            Contexto gráfico pausado
          </h2>
          <p className="text-sm text-[#a5a399] mt-2 max-w-md">
            El navegador suspendió temporalmente el renderizador 3D. Tu progreso de especies y misiones está guardado.
          </p>
        </div>
      )}

      {/* Binoculars Optical Reticle Overlay */}
      {snapshot.binocularsActive && !anyModalOpen && (
        <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
          <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full border-2 border-cyan-400/55 shadow-[0_0_0_9999px_rgba(4,9,8,0.46)] flex items-center justify-center">
            <div className="w-8 h-px bg-cyan-300/60" />
            <div className="h-8 w-px bg-cyan-300/60 absolute" />
            <div className="absolute -bottom-7 text-[11px] font-mono-tabular text-cyan-200 bg-[#0d1511]/90 px-2.5 py-0.5 rounded border border-cyan-500/35">
              BINOCULARES · ALCANCE 24 m · [E] ESCANEAR · [F] CERRAR
            </div>
          </div>
        </div>
      )}

      {/* Eco-Drone Flight Status Strip */}
      {snapshot.droneActive && !anyModalOpen && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className="px-3.5 py-1.5 rounded-lg bg-[#0d1511]/92 border border-cyan-400/40 text-xs font-mono-tabular text-cyan-200">
            Dron Ecológico activo · WASD volar · Espacio subir · Z bajar · [E] escanear · [F] aterrizar
          </div>
        </div>
      )}

      {/* Top-Left Modern Field Command Strip */}
      <div className="fixed top-4 left-4 z-10 pointer-events-auto flex flex-col gap-2 max-w-[88vw] sm:max-w-xs">
        <div className="px-4 py-3 rounded-2xl bg-[#0e1511]/92 border border-white/15 shadow-xl">
          <div className="flex items-center justify-between gap-4">
            <h1 className="font-display text-lg font-bold tracking-tight text-[#f4f1ea]">
              Sendero Vivo
            </h1>
            <span className="font-mono-tabular text-xs font-semibold text-emerald-300">
              {snapshot.ecosystemHealth}% Salud
            </span>
          </div>

          <div className="mt-1.5 h-1 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${snapshot.ecosystemHealth}%` }}
            />
          </div>

          <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#a5a399]">
            <span className="font-medium truncate" style={{ color: biomeMeta.color }}>
              {biomeMeta.name} ·{' '}
              <span className="font-mono-tabular text-[#d6d3c9]">{snapshot.playerAltitude} m</span>
            </span>
            <span className="font-mono-tabular shrink-0">
              {snapshot.discoveredSpecies.length}/{SPECIES_CATALOG.length} esp.
            </span>
          </div>

          {/* Field Telemetry: Stealth, Noise, Wind, Biome Equilibrium */}
          <div className="mt-2 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] font-mono-tabular text-[#b6b4aa]">
            <span className="flex items-center gap-1">
              <Volume2 className="w-3 h-3 text-emerald-400" />
              <span
                className={
                  snapshot.noiseLevel > 65
                    ? 'text-rose-300'
                    : snapshot.isCrouching
                    ? 'text-emerald-300'
                    : 'text-[#d6d3c9]'
                }
              >
                {snapshot.isCrouching ? 'Sigilo' : `${snapshot.noiseLevel}% ruido`}
              </span>
            </span>
            <span className="flex items-center gap-1" title="Dirección del viento">
              <Wind
                className="w-3 h-3 text-sky-300"
                style={{ transform: `rotate(${windDeg}deg)` }}
              />
              <span className={snapshot.scentExposed ? 'text-amber-300' : 'text-[#b6b4aa]'}>
                {snapshot.scentExposed ? 'Viento en contra' : 'Viento'}
              </span>
            </span>
            {currentDisturbance > 5 && (
              <span
                className={currentDisturbance >= 70 ? 'text-rose-300' : 'text-amber-300'}
                title="Alteración del bioma por ruido o invasoras"
              >
                Alt: {currentDisturbance}%
              </span>
            )}
          </div>

          {snapshot.alertedSpeciesName && (
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-amber-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Alerta cercana: {snapshot.alertedSpeciesName}</span>
            </div>
          )}

          {/* Active Mission Inline Line */}
          <button
            type="button"
            onClick={() => {
              closeAllModals();
              setMissionsOpen(true);
            }}
            className="mt-2 pt-2 border-t border-white/10 w-full flex items-center justify-between gap-2 text-left text-xs hover:text-white transition-colors cursor-pointer"
          >
            <span className="truncate text-[#d6d3c9]">
              {nextActiveMission
                ? `Misión: ${nextActiveMission.title}`
                : 'Reserva 100% restaurada'}
            </span>
            <span className="font-mono-tabular text-amber-300 shrink-0">
              {nextActiveMission
                ? `${missionRatio.cur}/${missionRatio.req}`
                : `${MISSIONS_CATALOG.length}/${MISSIONS_CATALOG.length}`}
            </span>
          </button>

          {/* Active Compass Waypoint */}
          {snapshot.trackedTarget && (
            <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0 text-amber-200">
                <span
                  className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 shrink-0"
                  style={{
                    transform: `rotate(${snapshot.trackedTarget.bearingRad}rad)`,
                  }}
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </span>
                <span className="truncate font-medium">{snapshot.trackedTarget.label}</span>
                <span className="font-mono-tabular text-amber-300/90 shrink-0">
                  {Math.round(snapshot.trackedTarget.distance)} m
                </span>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.clearTrackedTarget()}
                className="text-[#9c9a90] hover:text-white transition-colors shrink-0 cursor-pointer"
                aria-label="Quitar marcador de brújula"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <EventBannerChip
          activeEvent={snapshot.activeEvent}
          hidden={anyModalOpen}
          variant="mobile"
          onClick={handleEventChipClick}
        />
      </div>

      {/* Top-Right Global Event Chip (Desktop >= md) */}
      <EventBannerChip
        activeEvent={snapshot.activeEvent}
        hidden={anyModalOpen}
        variant="desktop"
        onClick={handleEventChipClick}
      />

      {/* Top-Center Directional Compass Strip */}
      <TopCompass cameraYaw={snapshot.cameraYaw} trackedTarget={snapshot.trackedTarget} />

      {/* Discovery Toast */}
      {discoveryToast && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-20 pointer-events-auto w-[min(430px,92vw)]">
          <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#0e1511]/95 border border-emerald-400/35 shadow-2xl">
            <SpeciesIllustration
              speciesId={discoveryToast.id}
              discovered
              className="w-12 h-12 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-emerald-400">
                Nueva especie catalogada · {BIOME_LABELS[discoveryToast.biome].name}
              </div>
              <div className="font-display text-base font-bold text-[#f4f1ea] truncate">
                {discoveryToast.name}
              </div>
              <div className="text-xs italic text-[#a5a399] truncate">
                {discoveryToast.scientificName}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                closeAllModals();
                setSelectedGuideSpeciesId(discoveryToast.id);
                setFieldGuideOpen(true);
                setDiscoveryToast(null);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/30 transition-colors shrink-0 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Ver ficha</span>
            </button>
          </div>
        </div>
      )}

      {/* Action Banner */}
      {!discoveryToast && bannerMessage && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-20 pointer-events-none max-w-[90vw]">
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0e1511]/95 border border-white/15 shadow-xl text-xs sm:text-sm font-medium text-[#f4f1ea]">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{bannerMessage}</span>
          </div>
        </div>
      )}

      {/* Contextual Proximity Interact / Scan Prompt */}
      {snapshot.nearbyTarget && !anyModalOpen && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-20 pointer-events-auto"
          style={{ bottom: dockCollapsed ? '56px' : isTouchDevice ? '236px' : '96px' }}
        >
          <button
            type="button"
            onClick={() => engineRef.current?.triggerInteract()}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-[#0e1511]/95 border shadow-2xl hover:bg-[#16231c] transition-colors cursor-pointer ${
              snapshot.nearbyTarget.blockedReason
                ? 'border-amber-400/45'
                : 'border-emerald-400/40'
            }`}
          >
            <ScanLine
              className={`w-4 h-4 shrink-0 ${
                snapshot.nearbyTarget.blockedReason ? 'text-amber-300' : 'text-emerald-400'
              }`}
            />
            <div className="text-left">
              <div
                className={`text-xs font-medium ${
                  snapshot.nearbyTarget.blockedReason ? 'text-amber-300' : 'text-emerald-300'
                }`}
              >
                {snapshot.nearbyTarget.blockedReason
                  ? snapshot.nearbyTarget.subtitle
                  : `[E] ${snapshot.nearbyTarget.actionLabel}`}
              </div>
              <div className="text-sm font-semibold text-[#f4f1ea] leading-tight">
                {snapshot.nearbyTarget.blockedReason
                  ? snapshot.nearbyTarget.blockedReason
                  : snapshot.nearbyTarget.name}
              </div>
            </div>
            {snapshot.isScanning && (
              <div className="w-16 h-1.5 rounded-full bg-white/15 overflow-hidden ml-1">
                <div
                  className="h-full bg-emerald-400"
                  style={{ width: `${Math.round(snapshot.scanProgress * 100)}%` }}
                />
              </div>
            )}
          </button>
        </div>
      )}

      {/* Subtle Keyboard Controls Hint */}
      {!dockCollapsed && !isTouchDevice && (
        <div className="hidden xl:flex fixed bottom-3 left-4 z-10 pointer-events-none text-[11px] font-mono-tabular text-[#a5a399] bg-[#0e1511]/92 border border-white/12 px-3 py-1.5 rounded-xl shadow-lg">
          WASD · Shift · Z sigilo · 1-6 · E · F
        </div>
      )}

      {/* Touch / Mobile analog joystick + Jump/Scan/Stealth Controls */}
      {isTouchDevice && !dockCollapsed && (
        <div className="fixed bottom-24 inset-x-4 z-20 flex items-end justify-between pointer-events-none">
          <div className="pointer-events-auto">
            <TouchJoystick onMove={(x, z) => engineRef.current?.setVirtualMove(x, z)} />
          </div>

          <div className="pointer-events-auto grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => engineRef.current?.toggleCrouch()}
              aria-pressed={snapshot.isCrouching}
              className={`min-h-[44px] min-w-[96px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold shadow-xl select-none touch-manipulation transition-all active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                snapshot.isCrouching
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-[#0e1511]/92 border-white/15 text-[#f4f1ea] hover:bg-[#152019]'
              }`}
            >
              {snapshot.isCrouching ? (
                <EyeOff className="w-3.5 h-3.5 text-amber-300 shrink-0" aria-hidden="true" />
              ) : (
                <Eye className="w-3.5 h-3.5 text-[#a5a399] shrink-0" aria-hidden="true" />
              )}
              <span>Sigilo</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.useEquippedTool()}
              aria-pressed={snapshot.binocularsActive || snapshot.droneActive}
              className={`min-h-[44px] min-w-[96px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold shadow-xl select-none touch-manipulation transition-all active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                snapshot.binocularsActive || snapshot.droneActive
                  ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                  : 'bg-[#0e1511]/92 border-white/15 text-[#f4f1ea] hover:bg-[#152019]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5 text-sky-300 shrink-0" aria-hidden="true" />
              <span>Equipo</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerJump()}
              className="min-h-[44px] min-w-[96px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0e1511]/92 border border-white/15 text-xs font-semibold text-[#f4f1ea] shadow-xl select-none touch-manipulation transition-all hover:bg-[#152019] active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <ArrowUp className="w-3.5 h-3.5 text-[#d6d3c9] shrink-0" aria-hidden="true" />
              <span>Saltar</span>
            </button>
            <button
              type="button"
              onClick={() => engineRef.current?.triggerInteract()}
              className="min-h-[44px] min-w-[96px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#152019]/95 border border-emerald-400/50 text-xs font-semibold text-[#f4f1ea] shadow-xl select-none touch-manipulation transition-all hover:bg-emerald-950/60 active:scale-95 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <ScanLine className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>Escanear</span>
            </button>
          </div>
        </div>
      )}

      <BottomDock
        collapsed={dockCollapsed}
        onToggleCollapse={handleToggleDockCollapse}
        discoveredCount={snapshot.discoveredSpecies.length}
        totalSpecies={SPECIES_CATALOG.length}
        completedMissionsCount={snapshot.completedMissions.length}
        totalMissions={MISSIONS_CATALOG.length}
        volcanoStationsCount={volcanoStationsUnlocked}
        totalVolcanoStations={VOLCANO_STATIONS_TOTAL.length}
        collectedSamplesCount={snapshot.collectedSamples.length}
        totalSamples={SAMPLE_NODES.length}
        solvedTrophicCount={snapshot.solvedTrophicLinks.length}
        totalTrophic={TROPHIC_LINKS.length}
        timeOfDay={snapshot.timeOfDay}
        weather={snapshot.weather}
        autoCycle={snapshot.autoCycle}
        equippedTool={snapshot.equippedTool}
        unlockedTools={snapshot.unlockedTools}
        isCrouching={snapshot.isCrouching}
        binocularsActive={snapshot.binocularsActive}
        droneActive={snapshot.droneActive}
        muted={muted}
        onChangeTimeOfDay={handleChangeTimeOfDay}
        onChangeWeather={handleChangeWeather}
        onToggleAutoCycle={handleToggleAutoCycle}
        onSelectTool={handleSelectTool}
        onUseTool={handleUseTool}
        onToggleCrouch={handleToggleCrouch}
        onToggleMute={handleToggleMute}
        onOpenFieldGuide={handleOpenFieldGuide}
        onOpenLab={handleOpenLab}
        onOpenFoodWeb={handleOpenFoodWeb}
        onOpenMissions={handleOpenMissions}
        onOpenMap={handleOpenMap}
        onOpenVolcanoGuide={handleOpenVolcanoGuide}
        onResetCamp={handleResetCamp}
      />

      <Suspense fallback={null}>
        {fieldGuideOpen && (
          <FieldGuideModal
            open={fieldGuideOpen}
            discoveredIds={snapshot.discoveredSpecies}
            discoveredClues={snapshot.discoveredClues}
            analyzedSamples={snapshot.analyzedSamples}
            solvedTrophicLinks={snapshot.solvedTrophicLinks}
            initialSelectedId={selectedGuideSpeciesId}
            onClose={handleCloseFieldGuide}
            onTrackSpecies={handleTrackSpecies}
          />
        )}

        {labOpen && (
          <LabModal
            open={labOpen}
            collectedSamples={snapshot.collectedSamples}
            analyzedSamples={snapshot.analyzedSamples}
            discoveredSpecies={snapshot.discoveredSpecies}
            craftedRemedies={snapshot.craftedRemedies}
            healedAnimals={snapshot.healedAnimals}
            onClose={handleCloseLab}
            onSampleAnalyzed={handleSampleAnalyzed}
            onRemedyCrafted={handleRemedyCrafted}
            onTrackTarget={handleTrackTarget}
          />
        )}

        {foodWebOpen && (
          <FoodWebModal
            open={foodWebOpen}
            discoveredSpecies={snapshot.discoveredSpecies}
            solvedTrophicLinks={snapshot.solvedTrophicLinks}
            onClose={handleCloseFoodWeb}
            onTrophicLinkSolved={handleTrophicLinkSolved}
          />
        )}

        {missionsOpen && (
          <MissionsModal
            open={missionsOpen}
            discoveredSpecies={snapshot.discoveredSpecies}
            completedInteractables={snapshot.completedInteractables}
            completedMissions={snapshot.completedMissions}
            discoveredClues={snapshot.discoveredClues}
            analyzedSamples={snapshot.analyzedSamples}
            healedAnimals={snapshot.healedAnimals}
            solvedTrophicLinks={snapshot.solvedTrophicLinks}
            unlockedTools={snapshot.unlockedTools}
            onClose={handleCloseMissions}
            onTrackTarget={handleTrackTarget}
          />
        )}

        {mapOpen && (
          <MapRadarModal
            open={mapOpen}
            playerX={snapshot.playerX}
            playerZ={snapshot.playerZ}
            discoveredSpecies={snapshot.discoveredSpecies}
            completedInteractables={snapshot.completedInteractables}
            discoveredClues={snapshot.discoveredClues}
            collectedSamples={snapshot.collectedSamples}
            healedAnimals={snapshot.healedAnimals}
            cameraTraps={snapshot.cameraTraps}
            windAngleRad={snapshot.windAngleRad}
            windStrength={snapshot.windStrength}
            activeEvent={snapshot.activeEvent}
            onClose={handleCloseMap}
            onTrackTarget={handleTrackTarget}
          />
        )}

        {volcanoModalOpen && (
          <VolcanoInfoModal
            open={volcanoModalOpen}
            initialStationId={selectedVolcanoStationId}
            completedInteractables={snapshot.completedInteractables}
            onClose={handleCloseVolcanoModal}
            onTrackStation={handleTrackTarget}
          />
        )}
      </Suspense>
    </div>
  );
}
