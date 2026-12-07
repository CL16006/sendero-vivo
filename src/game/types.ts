export type BiomeId =
  | 'bosque'
  | 'humedal'
  | 'pradera'
  | 'claro'
  | 'canon'
  | 'costa'
  | 'volcan';

export type SpeciesCategory = 'Fauna' | 'Flora' | 'Hongo' | 'Mineral';

export type TimeOfDay = 'amanecer' | 'mediodia' | 'atardecer' | 'crepusculo';

export type WeatherType = 'despejado' | 'lluvia' | 'niebla';

export type GlobalEventId =
  | 'marea'
  | 'tormenta_bioluminiscente'
  | 'pulso_volcanico';

export type GlobalEventPhase =
  | 'inactivo'
  | 'aviso'
  | 'activo'
  | 'post_evento';

export type BiomeStage = 'degradado' | 'recuperacion' | 'floreciente';

export interface BiomeHealthEntry {
  progress: number; // 0 to 1
  stage: BiomeStage;
}

export interface ActiveEventSnapshot {
  id: GlobalEventId;
  title: string;
  phase: Exclude<GlobalEventPhase, 'inactivo'>;
  remainingSec: number;
  affectedBiomes: BiomeId[];
  hint: string;
}

export type EquipmentId =
  | 'scanner'
  | 'binoculars'
  | 'camera_trap'
  | 'sampler'
  | 'diving_suit'
  | 'drone';

export type SpeciesBehavior =
  | 'docil'
  | 'esquiva'
  | 'nocturna'
  | 'post_lluvia'
  | 'creida_extinta';

export type TrophicRole =
  | 'productor'
  | 'polinizador'
  | 'herbivoro'
  | 'depredador'
  | 'descomponedor';

export type ConservationStatus =
  | 'Preocupación menor'
  | 'Sensible'
  | 'Vulnerable'
  | 'Bioindicador clave'
  | 'Patrimonio natural'
  | 'Endémica volcánica'
  | 'Creída extinta';

export interface SpeciesDefinition {
  id: string;
  name: string;
  scientificName: string;
  category: SpeciesCategory;
  biome: BiomeId;
  status: ConservationStatus;
  position: [number, number]; // [x, z]
  yOffset?: number;
  patrolRadius?: number;
  patrolSpeed?: number;
  description: string;
  ecologicalRole: string;
  funFact: string;
  accentColor: string;
  behavior: SpeciesBehavior;
  activeTimes?: TimeOfDay[];
  requiresPostRain?: boolean;
  requiresRestorationBiome?: BiomeId;
  trophicRole: TrophicRole;
  diet: string;
  threats: string;
  callFrequencyHz?: number;
}

export type InteractableKind =
  | 'debris'
  | 'sapling_plot'
  | 'sensor'
  | 'ghost_net'
  | 'geothermal_vent'
  | 'volcano_info'
  | 'invasive_weed';

export interface VolcanoFactInfo {
  chapter: string;
  altitudeLabel: string;
  title: string;
  summary: string;
  scienceDetail: string;
  keyTakeaway: string;
}

export interface MissionInteractable {
  id: string;
  kind: InteractableKind;
  missionId: string;
  label: string;
  actionVerb: string;
  biome: BiomeId;
  position: [number, number];
  volcanoInfo?: VolcanoFactInfo;
}

export type ClueType = 'huellas' | 'plumas' | 'nido' | 'canto';

export interface FieldClueDefinition {
  id: string;
  clueType: ClueType;
  speciesId: string;
  biome: BiomeId;
  label: string;
  hintText: string;
  position: [number, number];
}

export type SampleType = 'agua' | 'suelo' | 'adn' | 'esporas';
export type LabPuzzleKind = 'microscope' | 'dna' | 'taxonomy' | 'acoustics';

export interface SampleNodeDefinition {
  id: string;
  sampleType: SampleType;
  puzzleKind: LabPuzzleKind;
  biome: BiomeId;
  label: string;
  linkedSpeciesId: string;
  position: [number, number];
  findingTitle: string;
  findingSummary: string;
  mysteryFragment: string;
  dnaSequence?: string;
  correctTaxon?: string;
  taxonOptions?: string[];
  microscopeTargetFocus?: number;
  microscopeStain?: 'azul' | 'fluorescente';
  acousticSpeciesId?: string;
}

export interface RescueAnimalDefinition {
  id: string;
  name: string;
  speciesId: string;
  biome: BiomeId;
  position: [number, number];
  ailment: string;
  symptomSummary: string;
  remedyId: string;
  remedyName: string;
  requiredFloraIds: string[];
}

export interface TrophicLinkDefinition {
  id: string;
  fromId: string;
  toId: string;
  relation: 'alimenta' | 'poliniza' | 'recicla';
  explanation: string;
}

export interface EquipmentDefinition {
  id: EquipmentId;
  name: string;
  hotkey: string;
  summary: string;
  unlockRequirementLabel: string;
}

export interface MissionDefinition {
  id: string;
  order: number;
  title: string;
  biome: BiomeId | 'reserva';
  summary: string;
  rewardImpact: string;
  targetType:
    | 'scan_count'
    | 'interact_kind'
    | 'biome_diversity'
    | 'biome_species'
    | 'clues_count'
    | 'samples_analyzed'
    | 'rescues_count'
    | 'trophic_links';
  interactKind?: InteractableKind;
  targetBiome?: BiomeId;
  requiredCount: number;
  requiredBiomes?: number;
}

export interface CameraTrapState {
  id: string;
  x: number;
  z: number;
  biome: BiomeId;
  capturedSpeciesIds: string[];
}

export interface NearbyTargetInfo {
  type: 'species' | 'interactable' | 'clue' | 'sample' | 'rescue';
  id: string;
  name: string;
  subtitle: string;
  actionLabel: string;
  alreadyDone: boolean;
  distance: number;
  blockedReason?: string;
}

export interface WorldSnapshot {
  playerX: number;
  playerZ: number;
  playerYaw: number;
  cameraYaw: number;
  playerAltitude: number;
  biome: BiomeId;
  discoveredSpecies: string[];
  completedInteractables: string[];
  completedMissions: string[];
  discoveredClues: string[];
  collectedSamples: string[];
  analyzedSamples: string[];
  craftedRemedies: string[];
  healedAnimals: string[];
  solvedTrophicLinks: string[];
  cameraTraps: CameraTrapState[];
  equippedTool: EquipmentId;
  unlockedTools: EquipmentId[];
  binocularsActive: boolean;
  droneActive: boolean;
  dronePos: { x: number; y: number; z: number } | null;
  isCrouching: boolean;
  noiseLevel: number; // 0 to 100
  windAngleRad: number;
  windStrength: number; // 0 to 1
  scentExposed: boolean;
  alertedSpeciesName: string | null;
  ecosystemHealth: number; // 0 to 100
  biomeHealth: Record<BiomeId, BiomeHealthEntry>;
  biomeDisturbance: Record<BiomeId, number>; // 0 to 100
  nearbyTarget: NearbyTargetInfo | null;
  scanProgress: number; // 0 to 1
  isScanning: boolean;
  trackedTarget: {
    label: string;
    x: number;
    z: number;
    distance: number;
    bearingRad: number;
  } | null;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  autoCycle: boolean;
  postRainActive: boolean;
  activeEvent: ActiveEventSnapshot | null;
}
