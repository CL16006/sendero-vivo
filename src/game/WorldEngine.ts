import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  AnimalLocomotionRig,
  createAlpineWatchtower,
  createAncientRuins,
  createBasaltColumnCluster,
  createCameraTrapModel,
  createClueModel,
  createCoastalBeaconPier,
  createEcoDroneModel,
  createExplorerCharacter,
  createLagoonFishSchool,
  createMissionPropModel,
  createRescueAnimalModel,
  createResearchCamp,
  createSampleNodeModel,
  createSpeciesModel,
  createVolcanoFumarole,
  createVolcanoPioneerFerns,
  createWetlandDock,
  ExplorerRig,
} from './models';
import { soundEngine } from './audio';
import {
  BIOME_ORDER,
  computeBiomeHealthMap,
  computeBiomeRestorationFlags,
  createInitialBiomeHealthMap,
} from './engine/biomeHealth';
import { EnvironmentDirector } from './engine/EnvironmentDirector';
import { GLOBAL_EVENT_META, GlobalEventScheduler } from './engine/eventScheduler';
import { evaluateSpeciesBlockedReason } from './engine/speciesGating';
import {
  getCoastalObjectY,
  getWaterInfoAt,
  getWaterLevelAt,
} from './engine/worldWater';
import { createProceduralTextures, ProceduralTextures } from './textures';
import {
  ActiveEventSnapshot,
  BiomeHealthEntry,
  BiomeId,
  CameraTrapState,
  EquipmentId,
  FieldClueDefinition,
  MissionInteractable,
  NearbyTargetInfo,
  RescueAnimalDefinition,
  SampleNodeDefinition,
  SpeciesDefinition,
  TimeOfDay,
  WeatherType,
  WorldSnapshot,
} from './types';
import {
  BIOME_LABELS,
  CANYON_CENTER_X,
  CANYON_CENTER_Z,
  FIELD_CLUES,
  getBiomeAt,
  groundHeightAt,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  MISSION_INTERACTABLES,
  MISSIONS_CATALOG,
  PLAYABLE_RADIUS,
  RESCUE_ANIMALS,
  SAMPLE_NODES,
  SPECIES_CATALOG,
  VOLCANO_CENTER_X,
  VOLCANO_CENTER_Z,
  volcanoSpiralTrailHeight,
  WATER_LEVEL,
  WORLD_RADIUS,
} from './worldData';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _targetColorA = new THREE.Color();
const _targetColorB = new THREE.Color();
const _rainSkyColor = new THREE.Color(0x526370);
const _fogSkyColor = new THREE.Color(0xc4d0d6);
const _rainFogColor = new THREE.Color(0x475569);
const _fogFogColor = new THREE.Color(0xcbd5e1);

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

interface TimePreset {
  zenithColor: number;
  horizonColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fireflyOpacity: number;
  starIntensity: number;
}

const TIME_PRESETS: Record<TimeOfDay, TimePreset> = {
  amanecer: {
    zenithColor: 0x3b6fa0,
    horizonColor: 0xe6b89c,
    fogColor: 0xdab29d,
    fogDensity: 0.0052,
    sunColor: 0xffb37a,
    sunIntensity: 2.0,
    sunPos: [72, 26, 34],
    hemiSky: 0x9ec5e6,
    hemiGround: 0x3b4d36,
    hemiIntensity: 0.82,
    fireflyOpacity: 0.5,
    starIntensity: 0.15,
  },
  mediodia: {
    zenithColor: 0x2b74b8,
    horizonColor: 0xaad8ec,
    fogColor: 0xa5d5ea,
    fogDensity: 0.0042,
    sunColor: 0xfff5dc,
    sunIntensity: 2.4,
    sunPos: [48, 86, 36],
    hemiSky: 0x87ceeb,
    hemiGround: 0x3f5d38,
    hemiIntensity: 0.88,
    fireflyOpacity: 0.14,
    starIntensity: 0.0,
  },
  atardecer: {
    zenithColor: 0x2a3b6e,
    horizonColor: 0xd97954,
    fogColor: 0xc4775f,
    fogDensity: 0.0056,
    sunColor: 0xff8c42,
    sunIntensity: 2.05,
    sunPos: [-78, 22, 32],
    hemiSky: 0x7c8cc4,
    hemiGround: 0x352e28,
    hemiIntensity: 0.76,
    fireflyOpacity: 0.82,
    starIntensity: 0.35,
  },
  crepusculo: {
    zenithColor: 0x09111e,
    horizonColor: 0x1b2e42,
    fogColor: 0x152230,
    fogDensity: 0.0068,
    sunColor: 0x9bb8ff,
    sunIntensity: 1.0,
    sunPos: [-42, 54, -44],
    hemiSky: 0x3b5278,
    hemiGround: 0x16241d,
    hemiIntensity: 0.68,
    fireflyOpacity: 1.0,
    starIntensity: 1.0,
  },
};

interface SpeciesNode {
  def: SpeciesDefinition;
  group: THREE.Group;
  ring: THREE.Mesh;
  basePos: THREE.Vector3;
  phase: number;
  locomotion?: AnimalLocomotionRig;
  patrolAngle: number;
  walkPhase: number;
  heading: number;
  pitch: number;
  roll: number;
  hopCycle: number;
  hopStartX: number;
  hopStartZ: number;
  hopEndX: number;
  hopEndZ: number;
  hopLandedSplash: boolean;
  rippleTimer: number;
  alertLevel: number;
  fleeOffsetX: number;
  fleeOffsetZ: number;
  lastCallTime: number;
  animatedPart: THREE.Object3D | null;
}

interface InteractableNode {
  def: MissionInteractable;
  group: THREE.Group;
  ring: THREE.Mesh;
  saplingScale: number;
  baseY: number;
  grownSapling: THREE.Object3D | null;
  ventSteam: THREE.Object3D | null;
}

interface ClueNode {
  def: FieldClueDefinition;
  group: THREE.Group;
  ring: THREE.Mesh;
  clueWave: THREE.Object3D | null;
}

interface SampleNode {
  def: SampleNodeDefinition;
  group: THREE.Group;
  ring: THREE.Mesh;
  sampleOrb: THREE.Object3D | null;
}

interface RescueNode {
  def: RescueAnimalDefinition;
  group: THREE.Group;
  ring: THREE.Mesh;
}

interface CameraTrapNode {
  state: CameraTrapState;
  group: THREE.Group;
}

export interface WorldCallbacks {
  onSnapshot: (snapshot: WorldSnapshot) => void;
  onSpeciesDiscovered: (species: SpeciesDefinition) => void;
  onMissionCompleted: (missionTitle: string) => void;
  onVolcanoInfoOpened: (interactable: MissionInteractable) => void;
  onClueInspected?: (clue: FieldClueDefinition) => void;
  onSampleCollected?: (sample: SampleNodeDefinition) => void;
  onActionFeedback: (message: string) => void;
  onContextLost: (lost: boolean) => void;
}

export class WorldEngine {
  private container: HTMLElement;
  private callbacks: WorldCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: ProceduralTextures;
  private isSoftwareGl = false;

  private skyDome!: THREE.Mesh;
  private skyMat!: THREE.ShaderMaterial;
  private cloudsGroup!: THREE.Group;
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private waterMesh!: THREE.Mesh;
  private coastWaterMesh!: THREE.Mesh;
  private lagoonWaterMat!: THREE.MeshStandardMaterial;
  private coastWaterMat!: THREE.MeshStandardMaterial;
  private springMat: THREE.MeshStandardMaterial | null = null;
  private environmentDirector!: EnvironmentDirector;
  private eventScheduler = new GlobalEventScheduler();
  private biomeHealth: Record<BiomeId, BiomeHealthEntry> = createInitialBiomeHealthMap();
  private activeEventSnapshot: ActiveEventSnapshot | null = null;
  private coastalTideOffset = 0;
  private craterLight: THREE.PointLight | null = null;
  private ancientRuinsGroup!: THREE.Group;
  private lagoonFishGroup!: THREE.Group;
  private volcanoFernsGroup!: THREE.Group;
  private stormLightningBoost = 0;
  private volcanoShakeX = 0;
  private volcanoShakeY = 0;
  private cachedEcosystemHealth = 0;
  private splashPoints: THREE.Points | null = null;
  private splashPositions: Float32Array | null = null;
  private splashVelocities: Float32Array | null = null;
  private splashAges: Float32Array | null = null;
  private splashLifetimes: Float32Array | null = null;
  private splashCursor = 0;
  private rippleRings: Array<{ mesh: THREE.Mesh; age: number; maxAge: number; active: boolean }> = [];
  private rippleTimer = 0;
  private magmaMat: THREE.MeshStandardMaterial | null = null;
  private volcanoPlume: THREE.Points | null = null;
  private volcanoPlumeVelocities: Float32Array | null = null;
  private lastCraterWarnTime = -10;
  private firefliesMat!: THREE.PointsMaterial;
  private fireflies!: THREE.Points;
  private rainPoints: THREE.Points | null = null;
  private rainMat: THREE.PointsMaterial | null = null;

  private explorer!: ExplorerRig;
  private speciesNodes: SpeciesNode[] = [];
  private interactableNodes: InteractableNode[] = [];
  private clueNodes: ClueNode[] = [];
  private sampleNodes: SampleNode[] = [];
  private rescueNodes: RescueNode[] = [];
  private cameraTrapNodes: CameraTrapNode[] = [];
  private ecoDrone: { root: THREE.Group; rotors: THREE.Group[] } | null = null;
  private obstacles: Array<{ x: number; z: number; r: number }> = [];
  private clickableTargets: THREE.Object3D[] = [];

  private discoveredSet = new Set<string>();
  private completedInteractables = new Set<string>();
  private completedMissions = new Set<string>();
  private discoveredClues = new Set<string>();
  private collectedSamples = new Set<string>();
  private analyzedSamples = new Set<string>();
  private craftedRemedies = new Set<string>();
  private healedAnimals = new Set<string>();
  private solvedTrophicLinks = new Set<string>();

  private cachedDiscoveredSpecies: string[] = [];
  private cachedCompletedInteractables: string[] = [];
  private cachedCompletedMissions: string[] = [];
  private cachedDiscoveredClues: string[] = [];
  private cachedCollectedSamples: string[] = [];
  private cachedAnalyzedSamples: string[] = [];
  private cachedCraftedRemedies: string[] = [];
  private cachedHealedAnimals: string[] = [];
  private cachedSolvedTrophicLinks: string[] = [];
  private cachedCameraTraps: CameraTrapState[] = [];
  private cachedUnlockedTools: EquipmentId[] = ['scanner', 'sampler'];
  private cameraTrapsDirty = true;
  private unlockedToolsDirty = true;
  private cachedPraderaRestored = false;
  private cachedCanonRestored = false;
  private lastEmittedState: {
    playerX: number;
    playerZ: number;
    playerAltitude: number;
    cameraYaw: number;
    biome: BiomeId;
    noiseLevel: number;
    windDeg: number;
    scentExposed: boolean;
    alertedSpeciesName: string | null;
    disturbance: number;
    nearbyKey: string;
    scanProgress: number;
    isScanning: boolean;
    trackedDist: number;
    trackedBearing: number;
    progressVersion: number;
    equippedTool: EquipmentId;
    binocularsActive: boolean;
    droneActive: boolean;
    isCrouching: boolean;
    timeOfDay: TimeOfDay;
    weather: WeatherType;
    autoCycle: boolean;
    postRainActive: boolean;
    activeEventKey: string;
  } | null = null;
  private progressVersion = 0;

  private timeOfDay: TimeOfDay = 'mediodia';
  private weather: WeatherType = 'despejado';
  private autoCycle = false;
  private cycleTimer = 0;
  private weatherTimer = 0;
  private postRainTimer = 0;

  private equippedTool: EquipmentId = 'scanner';
  private binocularsActive = false;
  private droneActive = false;
  private dronePos = new THREE.Vector3(0, 4, 6);
  private droneYaw = Math.PI;
  private trapCheckTimer = 0;

  private isCrouching = false;
  private crouchBlend = 0;
  private noiseLevel = 0;
  private windAngleRad = 0.6;
  private windStrength = 0.6;
  private scentExposed = false;
  private alertedSpeciesName: string | null = null;
  private biomeDisturbance: Record<BiomeId, number> = {
    bosque: 0,
    humedal: 0,
    pradera: 0,
    claro: 0,
    canon: 0,
    costa: 0,
    volcan: 0,
  };

  private trackedTarget: { label: string; x: number; z: number } | null = null;
  private campRoofMaterials: THREE.Material[] = [];
  private campRoofMeshes: THREE.Mesh[] = [];

  private playerPos = new THREE.Vector3(0, 0, 6);
  private playerVelY = 0;
  private isGrounded = true;
  private isInWater = false;
  private isSwimming = false;
  private playerYaw = Math.PI;
  private walkCycle = 0;
  private swimPhase = 0;
  private moveBlend = 0;
  private sprintBlend = 0;
  private wadeBlend = 0;
  private swimBlend = 0;
  private swimStrokeBlend = 0;
  private splashWaveRadius = 0;
  private wakeEmitTimer = 0;

  private camYaw = 0.25;
  private camPitch = 0.4;
  private camDistance = 9.8;
  private targetCamDistance = 9.8;
  private currentCamPos = new THREE.Vector3(0, 6, 15);
  private currentLookAt = new THREE.Vector3(0, 1.5, 6);
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private pointerDownPos = { x: 0, y: 0 };

  private keys: Record<string, boolean> = {};
  private virtualMove = { x: 0, z: 0 };
  private virtualSprint = false;

  private activeScanId: string | null = null;
  private scanProgress = 0;
  private lastScanTickStep = 0;

  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;
  private lastSnapshotTime = 0;
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();

  private handleResizeBound: () => void;
  private handleKeyDownBound: (e: KeyboardEvent) => void;
  private handleKeyUpBound: (e: KeyboardEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerUpBound: (e: PointerEvent) => void;
  private handleWheelBound: (e: WheelEvent) => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: (e: Event) => void;
  private handleFirstGestureBound: () => void;

  constructor(
    container: HTMLElement,
    callbacks: WorldCallbacks,
    initialSave?: {
      discoveredSpecies?: string[];
      completedInteractables?: string[];
      completedMissions?: string[];
      discoveredClues?: string[];
      collectedSamples?: string[];
      analyzedSamples?: string[];
      craftedRemedies?: string[];
      healedAnimals?: string[];
      solvedTrophicLinks?: string[];
      cameraTraps?: CameraTrapState[];
      timeOfDay?: TimeOfDay;
      weather?: WeatherType;
      autoCycle?: boolean;
    },
  ) {
    this.container = container;
    this.callbacks = callbacks;

    if (initialSave?.discoveredSpecies) {
      initialSave.discoveredSpecies.forEach((id) => this.discoveredSet.add(id));
    }
    if (initialSave?.completedInteractables) {
      initialSave.completedInteractables.forEach((id) => this.completedInteractables.add(id));
    }
    if (initialSave?.completedMissions) {
      initialSave.completedMissions.forEach((id) => this.completedMissions.add(id));
    }
    if (initialSave?.discoveredClues) {
      initialSave.discoveredClues.forEach((id) => this.discoveredClues.add(id));
    }
    if (initialSave?.collectedSamples) {
      initialSave.collectedSamples.forEach((id) => this.collectedSamples.add(id));
    }
    if (initialSave?.analyzedSamples) {
      initialSave.analyzedSamples.forEach((id) => this.analyzedSamples.add(id));
    }
    if (initialSave?.craftedRemedies) {
      initialSave.craftedRemedies.forEach((id) => this.craftedRemedies.add(id));
    }
    if (initialSave?.healedAnimals) {
      initialSave.healedAnimals.forEach((id) => this.healedAnimals.add(id));
    }
    if (initialSave?.solvedTrophicLinks) {
      initialSave.solvedTrophicLinks.forEach((id) => this.solvedTrophicLinks.add(id));
    }
    if (initialSave?.timeOfDay) {
      this.timeOfDay = initialSave.timeOfDay;
    }
    if (initialSave?.weather) {
      this.weather = initialSave.weather;
    }
    if (typeof initialSave?.autoCycle === 'boolean') {
      this.autoCycle = initialSave.autoCycle;
    }

    this.handleResizeBound = this.onResize.bind(this);
    this.handleKeyDownBound = this.onKeyDown.bind(this);
    this.handleKeyUpBound = this.onKeyUp.bind(this);
    this.handlePointerDownBound = this.onPointerDown.bind(this);
    this.handlePointerMoveBound = this.onPointerMove.bind(this);
    this.handlePointerUpBound = this.onPointerUp.bind(this);
    this.handleWheelBound = this.onWheel.bind(this);
    this.handleContextLostBound = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    };
    this.handleContextRestoredBound = () => {
      this.callbacks.onContextLost(false);
    };
    this.handleFirstGestureBound = () => {
      soundEngine.initAmbience();
      window.removeEventListener('pointerdown', this.handleFirstGestureBound);
      window.removeEventListener('keydown', this.handleFirstGestureBound);
    };

    this.initRenderer();
    this.environmentDirector = new EnvironmentDirector(this.isSoftwareGl);
    this.initScene();
    this.buildWorld();
    this.refreshBiomeRestorationCache(true);
    if (initialSave?.cameraTraps) {
      initialSave.cameraTraps.forEach((trap) => this.spawnCameraTrapMesh(trap));
    }
    if (this.weather === 'lluvia') {
      soundEngine.setRainAmbience(true);
    }
    this.initPostProcessing();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.playerPos.y = groundHeightAt(this.playerPos.x, this.playerPos.z);
    this.explorer.root.position.copy(this.playerPos);
    this.currentLookAt.set(this.playerPos.x, this.playerPos.y + 1.4, this.playerPos.z);

    this.evaluateMissions(true);
    this.emitSnapshot(true);

    this.clock.start();
    this.tick();
  }

  private initRenderer() {
    this.isSoftwareGl = (() => {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    this.container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
  }

  private initScene() {
    const preset = TIME_PRESETS[this.timeOfDay];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(preset.horizonColor);
    this.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(54, width / height, 0.2, 420);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = this.timeOfDay === 'crepusculo' ? 0.18 : 1.0;
    pmremGenerator.dispose();

    this.hemiLight = new THREE.HemisphereLight(
      preset.hemiSky,
      preset.hemiGround,
      preset.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    this.sunLight.position.set(...preset.sunPos);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 180;
    const d = 34;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.36);
    this.rimLight.position.set(-40, 24, -45);
    this.scene.add(this.rimLight);
  }

  private initPostProcessing() {
    if (this.isSoftwareGl) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.composer = new EffectComposer(this.renderer);
    this.composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
      0.24, // subtle strength
      0.45, // radius
      0.92, // high threshold so only emissive beacons, sun & bioluminescence glow
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  private buildWorld() {
    this.buildSkyAndClouds();
    this.buildTerrain();
    this.buildWater();
    this.buildInstancedNature();
    this.buildLandmarks();
    this.buildVolcanoFeatures();
    if (this.craterLight && this.ancientRuinsGroup) {
      this.environmentDirector.attachSceneObjects(this.scene, this.textures, {
        ruins: this.ancientRuinsGroup,
        lagoonFishGroup: this.lagoonFishGroup,
        volcanoFernsGroup: this.volcanoFernsGroup,
        craterLight: this.craterLight,
      });
    }
    this.buildExplorer();
    this.buildSpecies();
    this.buildInteractables();
    this.buildClues();
    this.buildSamples();
    this.buildRescues();
    this.buildEcoDrone();
    this.buildFireflies();
    this.buildRain();
  }

  private buildSkyAndClouds() {
    const preset = TIME_PRESETS[this.timeOfDay];
    const skyGeo = new THREE.SphereGeometry(320, 32, 20);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uZenithColor: { value: new THREE.Color(preset.zenithColor) },
        uHorizonColor: { value: new THREE.Color(preset.horizonColor) },
        uSunDir: { value: new THREE.Vector3(...preset.sunPos).normalize() },
        uSunColor: { value: new THREE.Color(preset.sunColor) },
        uSunDiscIntensity: { value: this.timeOfDay === 'crepusculo' ? 0.0 : 1.0 },
        uStarIntensity: { value: preset.starIntensity },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uSunDiscIntensity;
        uniform float uStarIntensity;
        uniform float uTime;
        varying vec3 vWorldDir;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 sky = mix(uHorizonColor, uZenithColor, pow(h, 0.55));

          // Solar disc & warm atmospheric halo (hidden at night)
          if (uSunDiscIntensity > 0.001) {
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            sky += uSunColor * pow(sunDot, 10.0) * 0.35 * uSunDiscIntensity;
            sky += uSunColor * smoothstep(0.9965, 0.9992, sunDot) * 1.1 * uSunDiscIntensity;
          }

          // Subtle twilight starfield
          if (uStarIntensity > 0.01 && h > 0.08) {
            vec3 grid = floor(dir * 165.0);
            float n = hash(grid);
            if (n > 0.994) {
              float twinkle = 0.65 + 0.35 * sin(uTime * 2.5 + n * 100.0);
              sky += vec3(0.9, 0.95, 1.0) * uStarIntensity * twinkle * smoothstep(0.08, 0.35, h);
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });
    this.skyDome = new THREE.Mesh(skyGeo, this.skyMat);
    this.scene.add(this.skyDome);

    // High-altitude soft stylized clouds drifting overhead (single instanced draw call)
    this.cloudsGroup = new THREE.Group();
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.78,
    });
    const puffGeo = new THREE.DodecahedronGeometry(1, 1);
    const puffMesh = new THREE.InstancedMesh(puffGeo, cloudMat, 16 * 3);
    const puffDummy = new THREE.Object3D();
    let puffIdx = 0;
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const rad = 45 + (i % 4) * 28;
      const cx = Math.cos(angle) * rad;
      const cy = 46 + (i % 3) * 6;
      const cz = Math.sin(angle) * rad;
      for (let p = 0; p < 3; p++) {
        const baseR = 4.5 + (p === 1 ? 2.2 : 0);
        puffDummy.position.set(cx + (p - 1) * 4.8, cy + (p === 1 ? 0.9 : 0), cz + (p % 2) * 1.8);
        puffDummy.scale.set(1.6 * baseR, 0.52 * baseR, 1.15 * baseR);
        puffDummy.updateMatrix();
        puffMesh.setMatrixAt(puffIdx++, puffDummy.matrix);
      }
    }
    puffMesh.instanceMatrix.needsUpdate = true;
    puffMesh.computeBoundingSphere();
    this.cloudsGroup.add(puffMesh);
    this.scene.add(this.cloudsGroup);
  }

  private buildTerrain() {
    const size = WORLD_RADIUS * 2.25;
    const segs = 210;
    const geo = new THREE.PlaneGeometry(size, size, segs, segs);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const biomeIndices = new Float32Array(pos.count);
    const c = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = groundHeightAt(x, z);
      pos.setY(i, y);

      const biome = getBiomeAt(x, z);
      biomeIndices[i] = Math.max(0, BIOME_ORDER.indexOf(biome));
      const dist = Math.hypot(x, z);
      const vDist = Math.hypot(x - VOLCANO_CENTER_X, z - VOLCANO_CENTER_Z);

      // Subtle winding trail path check from center toward main biomes
      const onTrail =
        (Math.abs(z - Math.sin(x * 0.06) * 8) < 2.2 && x > -72 && x < 72) ||
        (Math.abs(x - Math.sin(z * 0.05) * 8) < 2.2 && z > -60 && z < 60);

      if (y < WATER_LEVEL + 0.34) {
        c.setHex(biome === 'costa' ? 0xc2b280 : 0x8a795d);
      } else if (biome === 'volcan' || vDist < 50) {
        const { dist: vd, pathDist } = volcanoSpiralTrailHeight(x, z);
        const onVolcanoTrail = vd >= 9.4 && vd <= 44 && pathDist < 2.4;
        const nearSulfur = Math.hypot(x - 92, z + 88) < 5.5;
        if (vd < 9.5) {
          c.setHex(y < 21.5 ? 0x5c2214 : 0x261d1c);
        } else if (onVolcanoTrail) {
          c.setHex(0x826854);
        } else if (nearSulfur) {
          c.setHex(0x7c6f34);
        } else if (y > 16) {
          c.setHex(0x463f40);
        } else {
          c.setHex(0x3a3234);
        }
      } else if (dist > PLAYABLE_RADIUS + 2 || y > 7.8) {
        c.setHex(0x575d59);
      } else if (onTrail && biome !== 'canon') {
        c.setHex(0x8a7757);
      } else if (biome === 'humedal') {
        c.setHex(0x3a6e4d);
      } else if (biome === 'pradera') {
        c.setHex(0x7ca242);
      } else if (biome === 'claro') {
        c.setHex(0x2c5e44);
      } else if (biome === 'canon') {
        c.setHex(y > 3.2 ? 0x6b5349 : 0x564642);
      } else if (biome === 'costa') {
        c.setHex(y < 1.2 ? 0xb4a478 : 0x5c7d4d);
      } else {
        c.setHex(0x467945);
      }

      const jitter = Math.sin(x * 0.31 + z * 0.27) * 0.032;
      c.offsetHSL(0, 0, jitter);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aBiomeIndex', new THREE.BufferAttribute(biomeIndices, 1));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      map: this.textures.groundDetail,
      bumpMap: this.textures.groundBump,
      bumpScale: 0.08,
      roughness: 0.9,
      metalness: 0.02,
    });
    this.environmentDirector.patchTerrainMaterial(terrainMat);

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    this.scene.add(terrainMesh);
  }

  private buildWater() {
    const isCleaned = this.isWetlandCleaned();
    const initialSunReflection = this.timeOfDay === 'crepusculo' ? 0.0 : 1.0;
    const attachWaterShader = (mat: THREE.MeshStandardMaterial, waveScale: number) => {
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = { value: 0 };
        shader.uniforms.uPlayerWater = { value: new THREE.Vector4(0, 0, 0, 0) };
        shader.uniforms.uSunReflection = { value: initialSunReflection };
        mat.userData.shader = shader;

        shader.vertexShader =
          'uniform float uTime;\nvarying vec2 vWaterWorldXZ;\nvarying float vWaveCrest;\n' +
          shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          vec4 wPosWater = modelMatrix * vec4(transformed, 1.0);
          float wA = sin(wPosWater.x * 0.42 + uTime * 1.9) * 0.035;
          float wB = cos(wPosWater.z * 0.48 + uTime * 1.5) * 0.035;
          float wC = sin((wPosWater.x - wPosWater.z) * 0.65 + uTime * 2.3) * 0.015;
          float wSum = (wA + wB + wC) * ${waveScale.toFixed(2)};
          transformed.y += wSum;
          vWaterWorldXZ = wPosWater.xz;
          vWaveCrest = clamp((wA + wB + wC) * 5.8 + 0.45, 0.0, 1.0);
          `,
        );

        shader.fragmentShader =
          'uniform float uTime;\nuniform vec4 uPlayerWater;\nuniform float uSunReflection;\nvarying vec2 vWaterWorldXZ;\nvarying float vWaveCrest;\n' +
          shader.fragmentShader;
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <color_fragment>',
          `
          #include <color_fragment>
          float dPlayer = length(vWaterWorldXZ - uPlayerWater.xy);
          float rippleWave = sin(dPlayer * 7.5 - uTime * 7.2) * 0.5 + 0.5;
          float rippleMask = smoothstep(5.2, 0.35, dPlayer) * pow(rippleWave, 3.0) * uPlayerWater.z;
          float splashRing = exp(-abs(dPlayer - uPlayerWater.w) * 3.0) * step(0.05, uPlayerWater.w) * smoothstep(4.2, 0.2, uPlayerWater.w);
          float foam = clamp(rippleMask * 0.72 + splashRing * 0.85, 0.0, 1.0);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.24 + vec3(0.06, 0.12, 0.14), vWaveCrest * 0.42);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.97, 1.0), foam * 0.68);
          `,
        );
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `
          #include <lights_fragment_end>
          reflectedLight.directSpecular *= uSunReflection;
          reflectedLight.indirectSpecular *= mix(0.04, 1.0, uSunReflection);
          `,
        );
      };
    };

    this.lagoonWaterMat = new THREE.MeshStandardMaterial({
      color: isCleaned ? 0x168a94 : 0x38665c,
      roughness: 0.12,
      metalness: 0.08,
      envMapIntensity: initialSunReflection * 1.25,
      transparent: true,
      opacity: isCleaned ? 0.74 : 0.85,
      depthWrite: false,
    });
    attachWaterShader(this.lagoonWaterMat, 1.0);

    this.coastWaterMat = new THREE.MeshStandardMaterial({
      color: 0x2a6669,
      roughness: 0.12,
      metalness: 0.08,
      envMapIntensity: initialSunReflection * 1.25,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });
    attachWaterShader(this.coastWaterMat, 1.0);

    // Wetland Lagoon water (trimmed at x = -67 to avoid overlapping coastWaterMesh)
    const lagoonGeo = new THREE.PlaneGeometry(81, 92, 48, 52);
    lagoonGeo.rotateX(-Math.PI / 2);
    this.waterMesh = new THREE.Mesh(lagoonGeo, this.lagoonWaterMat);
    this.waterMesh.position.set(LAKE_CENTER_X + 11.5, WATER_LEVEL, LAKE_CENTER_Z - 6);
    this.waterMesh.receiveShadow = true;
    this.scene.add(this.waterMesh);

    this.lagoonFishGroup = createLagoonFishSchool();
    this.scene.add(this.lagoonFishGroup);

    // Coastal Western Ocean water (x in [-209, -67], extends seamlessly to shoreline)
    const coastGeo = new THREE.PlaneGeometry(142, 260, 36, 48);
    coastGeo.rotateX(-Math.PI / 2);
    this.coastWaterMesh = new THREE.Mesh(coastGeo, this.coastWaterMat);
    this.coastWaterMesh.position.set(-138, WATER_LEVEL, 0);
    this.coastWaterMesh.receiveShadow = false;
    this.scene.add(this.coastWaterMesh);

    // Canyon Hot Spring Pool
    const springGeo = new THREE.CircleGeometry(10.5, 28);
    springGeo.rotateX(-Math.PI / 2);
    this.springMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.22,
      roughness: 0.1,
      metalness: 0.08,
      envMapIntensity: initialSunReflection * 1.2,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    attachWaterShader(this.springMat, 0.35);
    const springPool = new THREE.Mesh(springGeo, this.springMat);
    springPool.position.set(CANYON_CENTER_X, 0.35, CANYON_CENTER_Z);
    this.scene.add(springPool);

    // Pooled 3D Water Splash & Foam Droplets
    const splashCount = 60;
    this.splashPositions = new Float32Array(splashCount * 3);
    this.splashVelocities = new Float32Array(splashCount * 3);
    this.splashAges = new Float32Array(splashCount);
    this.splashLifetimes = new Float32Array(splashCount);
    for (let i = 0; i < splashCount; i++) {
      this.splashPositions[i * 3 + 1] = -999;
      this.splashAges[i] = 1;
      this.splashLifetimes[i] = 1;
    }
    const splashGeo = new THREE.BufferGeometry();
    splashGeo.setAttribute('position', new THREE.BufferAttribute(this.splashPositions, 3));
    const splashMat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.textures.softGlow,
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    this.splashPoints = new THREE.Points(splashGeo, splashMat);
    this.splashPoints.frustumCulled = false;
    this.scene.add(this.splashPoints);

    // Pooled expanding surface ripple rings around explorer
    const ringGeo = new THREE.RingGeometry(0.24, 0.36, 28);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xdff6ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rMesh = new THREE.Mesh(ringGeo, rMat);
      rMesh.visible = false;
      this.scene.add(rMesh);
      this.rippleRings.push({ mesh: rMesh, age: 0, maxAge: 1.25, active: false });
    }
  }

  private isWetlandCleaned(): boolean {
    const debrisIds = MISSION_INTERACTABLES.filter((i) => i.kind === 'debris').map((i) => i.id);
    return debrisIds.every((id) => this.completedInteractables.has(id));
  }

  private buildInstancedNature() {
    let seed = 2026;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();

    // 1. Pine Trees (220 across Bosque, Claro, and Perimeter)
    const pineCoords: Array<{ x: number; z: number; scale: number }> = [];
    for (let i = 0; i < 480 && pineCoords.length < 220; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 12 + rand() * (WORLD_RADIUS - 14);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = groundHeightAt(x, z);
      if (y < WATER_LEVEL + 0.55) continue;
      if (Math.hypot(x, z) < 11) continue;
      if (this.isNearInteractivePoint(x, z, 3.4)) continue;
      const biome = getBiomeAt(x, z);
      if (biome === 'volcan') continue;
      if ((biome === 'pradera' || biome === 'canon' || biome === 'costa') && radius < PLAYABLE_RADIUS - 6 && rand() < 0.85) {
        continue;
      }

      pineCoords.push({ x, z, scale: 0.85 + rand() * 0.42 });
      if (radius < PLAYABLE_RADIUS) {
        this.obstacles.push({ x, z, r: 0.58 });
      }
    }

    if (pineCoords.length > 0) {
      const trunkGeo = new THREE.CylinderGeometry(0.18, 0.32, 2.5, 8);
      trunkGeo.translate(0, 1.25, 0);
      const trunkMat = new THREE.MeshStandardMaterial({ map: this.textures.bark, color: 0x6b4b35, roughness: 0.92 });

      const coneLowGeo = new THREE.ConeGeometry(1.7, 3.2, 9);
      coneLowGeo.translate(0, 3.15, 0);
      const coneHighGeo = new THREE.ConeGeometry(1.2, 2.6, 9);
      coneHighGeo.translate(0, 4.85, 0);

      const foliageMat = this.environmentDirector.createFoliageMaterial({
        baseColor: 0xffffff,
        roughness: 0.82,
      });
      const canopyDepthMat = this.environmentDirector.createFoliageDepthMaterial(false);

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCoords.length);
      const conesLow = new THREE.InstancedMesh(coneLowGeo, foliageMat, pineCoords.length);
      const conesHigh = new THREE.InstancedMesh(coneHighGeo, foliageMat, pineCoords.length);

      trunks.castShadow = true;
      conesLow.castShadow = true;
      conesHigh.castShadow = true;
      conesLow.customDepthMaterial = canopyDepthMat;
      conesHigh.customDepthMaterial = canopyDepthMat;
      conesLow.receiveShadow = true;

      const pineBiomeIdx = new Float32Array(pineCoords.length);
      const pinePhase = new Float32Array(pineCoords.length);

      pineCoords.forEach((p, idx) => {
        const y = groundHeightAt(p.x, p.z);
        dummy.position.set(p.x, y - 0.12, p.z);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();

        trunks.setMatrixAt(idx, dummy.matrix);
        conesLow.setMatrixAt(idx, dummy.matrix);
        conesHigh.setMatrixAt(idx, dummy.matrix);

        pineBiomeIdx[idx] = Math.max(0, BIOME_ORDER.indexOf(getBiomeAt(p.x, p.z)));
        pinePhase[idx] = idx * 0.43;

        tint.setHex(0x285e3d).offsetHSL((rand() - 0.5) * 0.05, 0, (rand() - 0.5) * 0.08);
        conesLow.setColorAt(idx, tint);
        conesHigh.setColorAt(idx, tint.clone().offsetHSL(0, 0, 0.04));
      });

      const pineBiomeAttr = new THREE.InstancedBufferAttribute(pineBiomeIdx, 1);
      const pinePhaseAttr = new THREE.InstancedBufferAttribute(pinePhase, 1);
      coneLowGeo.setAttribute('aBiomeIndex', pineBiomeAttr);
      coneLowGeo.setAttribute('aPhase', pinePhaseAttr);
      coneHighGeo.setAttribute('aBiomeIndex', pineBiomeAttr);
      coneHighGeo.setAttribute('aPhase', pinePhaseAttr);

      trunks.instanceMatrix.needsUpdate = true;
      conesLow.instanceMatrix.needsUpdate = true;
      conesHigh.instanceMatrix.needsUpdate = true;
      if (conesLow.instanceColor) conesLow.instanceColor.needsUpdate = true;
      if (conesHigh.instanceColor) conesHigh.instanceColor.needsUpdate = true;
      trunks.computeBoundingSphere();
      conesLow.geometry.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, 0, 0),
        WORLD_RADIUS + 40,
      );
      conesHigh.geometry.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, 0, 0),
        WORLD_RADIUS + 40,
      );
      this.scene.add(trunks, conesLow, conesHigh);
    }

    // 2. Broadleaf Oaks & Coastal Mangroves (110 trees)
    const oakCoords: Array<{ x: number; z: number; scale: number; biome: BiomeId }> = [];
    for (let i = 0; i < 280 && oakCoords.length < 110; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 12 + rand() * (PLAYABLE_RADIUS - 15);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = groundHeightAt(x, z);
      if (y < WATER_LEVEL + 0.3) continue;
      if (this.isNearInteractivePoint(x, z, 3.8)) continue;
      const biome = getBiomeAt(x, z);
      if (biome === 'pradera' || biome === 'canon' || biome === 'volcan') continue;

      oakCoords.push({ x, z, scale: 0.85 + rand() * 0.4, biome });
      this.obstacles.push({ x, z, r: 0.62 });
    }

    if (oakCoords.length > 0) {
      const oakTrunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 2.6, 8);
      oakTrunkGeo.translate(0, 1.3, 0);
      const oakTrunkMat = new THREE.MeshStandardMaterial({ map: this.textures.bark, color: 0x7a5b44, roughness: 0.9 });

      const canopyGeo = new THREE.DodecahedronGeometry(1.85, 1);
      canopyGeo.translate(0, 3.65, 0);
      const canopyMat = this.environmentDirector.createFoliageMaterial({
        baseColor: 0xffffff,
        roughness: 0.78,
      });
      const oakDepthMat = this.environmentDirector.createFoliageDepthMaterial(false);

      const oakTrunks = new THREE.InstancedMesh(oakTrunkGeo, oakTrunkMat, oakCoords.length);
      const oakCanopies = new THREE.InstancedMesh(canopyGeo, canopyMat, oakCoords.length);
      oakTrunks.castShadow = true;
      oakCanopies.castShadow = true;
      oakCanopies.customDepthMaterial = oakDepthMat;
      oakCanopies.receiveShadow = true;

      const oakBiomeIdx = new Float32Array(oakCoords.length);
      const oakPhase = new Float32Array(oakCoords.length);

      oakCoords.forEach((p, idx) => {
        const y = groundHeightAt(p.x, p.z);
        dummy.position.set(p.x, y - 0.12, p.z);
        dummy.rotation.set(0, rand() * Math.PI * 2, 0);
        dummy.scale.setScalar(p.scale);
        dummy.updateMatrix();
        oakTrunks.setMatrixAt(idx, dummy.matrix);
        oakCanopies.setMatrixAt(idx, dummy.matrix);

        oakBiomeIdx[idx] = Math.max(0, BIOME_ORDER.indexOf(p.biome));
        oakPhase[idx] = idx * 0.61;

        const baseHex = p.biome === 'claro' ? 0x2c6e50 : p.biome === 'costa' ? 0x3b8a5a : 0x4b8a42;
        tint.setHex(baseHex).offsetHSL((rand() - 0.5) * 0.06, 0, (rand() - 0.5) * 0.08);
        oakCanopies.setColorAt(idx, tint);
      });

      canopyGeo.setAttribute('aBiomeIndex', new THREE.InstancedBufferAttribute(oakBiomeIdx, 1));
      canopyGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(oakPhase, 1));

      oakTrunks.instanceMatrix.needsUpdate = true;
      oakCanopies.instanceMatrix.needsUpdate = true;
      if (oakCanopies.instanceColor) oakCanopies.instanceColor.needsUpdate = true;
      oakTrunks.computeBoundingSphere();
      oakCanopies.geometry.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, 0, 0),
        WORLD_RADIUS + 40,
      );
      this.scene.add(oakTrunks, oakCanopies);
    }

    // 3. Boulders & Basalt Outcrops (140 rocks)
    const rockCount = 140;
    const rockGeo = new THREE.DodecahedronGeometry(0.95, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0.06 });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    let rPlaced = 0;
    for (let i = 0; i < 320 && rPlaced < rockCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 10 + rand() * (WORLD_RADIUS - 12);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      if (this.isNearInteractivePoint(x, z, 3.0)) continue;
      const { dist: vd, pathDist } = volcanoSpiralTrailHeight(x, z);
      if (vd < 45 && (pathDist < 3.4 || vd < 10.5)) continue;
      const y = groundHeightAt(x, z);
      const s = 0.72 + rand() * 1.25;

      dummy.position.set(x, y + s * 0.2, z);
      dummy.rotation.set(rand() * 2, rand() * 3, rand() * 2);
      dummy.scale.set(s * 1.25, s * 0.75, s);
      dummy.updateMatrix();
      rocks.setMatrixAt(rPlaced, dummy.matrix);

      const biome = getBiomeAt(x, z);
      tint
        .setHex(biome === 'volcan' ? 0x292524 : biome === 'canon' ? 0x423d42 : 0x6b726e)
        .offsetHSL(0, 0, (rand() - 0.5) * 0.14);
      rocks.setColorAt(rPlaced, tint);

      if (radius < PLAYABLE_RADIUS && s > 0.98) {
        this.obstacles.push({ x, z, r: s * 0.72 });
      }
      rPlaced++;
    }
    rocks.count = rPlaced;
    rocks.instanceMatrix.needsUpdate = true;
    if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);

    // 4. Wind-Swaying Meadow Wildflowers & Reeds (480 instances)
    const flowerCount = 480;
    const flowerGeo = new THREE.ConeGeometry(0.2, 0.42, 5);
    flowerGeo.rotateX(Math.PI);
    flowerGeo.translate(0, 0.28, 0);
    const flowerMat = this.environmentDirector.createFoliageMaterial({
      baseColor: 0xffffff,
      roughness: 0.65,
      isFlowers: true,
    });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

    const flowerBiomeIdx = new Float32Array(flowerCount);
    const flowerPhase = new Float32Array(flowerCount);
    const palette = [0xfacc15, 0xfb923c, 0xa78bfa, 0xf472b6, 0xe2e8f0];
    let fPlaced = 0;
    for (let i = 0; i < 820 && fPlaced < flowerCount; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 6 + rand() * (PLAYABLE_RADIUS - 10);
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;
      const y = groundHeightAt(x, z);
      if (y < WATER_LEVEL + 0.15) continue;
      const biome = getBiomeAt(x, z);
      if (biome === 'volcan') continue;
      if (biome === 'canon' && rand() < 0.75) continue;

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.setScalar(0.75 + rand() * 0.6);
      dummy.updateMatrix();
      flowers.setMatrixAt(fPlaced, dummy.matrix);

      flowerBiomeIdx[fPlaced] = Math.max(0, BIOME_ORDER.indexOf(biome));
      flowerPhase[fPlaced] = fPlaced * 0.51;

      tint.setHex(palette[Math.floor(rand() * palette.length)]);
      flowers.setColorAt(fPlaced, tint);
      fPlaced++;
    }
    flowerGeo.setAttribute('aBiomeIndex', new THREE.InstancedBufferAttribute(flowerBiomeIdx, 1));
    flowerGeo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(flowerPhase, 1));
    flowers.count = fPlaced;
    flowers.instanceMatrix.needsUpdate = true;
    if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
    flowers.geometry.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(0, 0, 0),
      WORLD_RADIUS + 40,
    );
    this.scene.add(flowers);
  }

  private isNearInteractivePoint(x: number, z: number, minRadius: number): boolean {
    for (const sp of SPECIES_CATALOG) {
      if (Math.hypot(x - sp.position[0], z - sp.position[1]) < minRadius) return true;
    }
    for (const item of MISSION_INTERACTABLES) {
      if (Math.hypot(x - item.position[0], z - item.position[1]) < minRadius) return true;
    }
    return false;
  }

  private buildLandmarks() {
    // 1. Ecological Research Camp (0, -2) — open-sided walkable deck with solid posts & furniture
    const camp = createResearchCamp(this.textures);
    camp.position.set(0, groundHeightAt(0, -2), -2);
    this.scene.add(camp);
    if (Array.isArray(camp.userData.roofMaterials)) {
      this.campRoofMaterials = camp.userData.roofMaterials as THREE.Material[];
    }
    if (Array.isArray(camp.userData.roofMeshes)) {
      this.campRoofMeshes = camp.userData.roofMeshes as THREE.Mesh[];
    }
    for (const [px, pz] of [
      [-3.0, -4.3],
      [3.0, -4.3],
      [-3.0, 0.3],
      [3.0, 0.3],
    ]) {
      this.obstacles.push({ x: px, z: pz, r: 0.16 });
    }
    for (const tx of [-1.35, -0.6, 0.15]) {
      this.obstacles.push({ x: tx, z: -2.6, r: 0.25 });
    }
    this.obstacles.push({ x: 1.8, z: -3.2, r: 0.38 });
    this.obstacles.push({ x: 3.6, z: 0.7, r: 0.12 });

    // 2. Wetland Boardwalk Dock (-20, 26)
    const dock = createWetlandDock(this.textures);
    dock.position.set(-20, WATER_LEVEL + 0.15, 26);
    dock.rotation.y = 0.68;
    this.scene.add(dock);

    // 3. Ancient Ruins in Claro Ancestral (-48, -48)
    const ruins = createAncientRuins(this.textures);
    ruins.position.set(-48, groundHeightAt(-48, -48), -48);
    ruins.rotation.y = 0.52;
    this.scene.add(ruins);
    this.ancientRuinsGroup = ruins;
    this.obstacles.push({ x: -50, z: -47, r: 1.0 });
    this.obstacles.push({ x: -46, z: -49, r: 1.0 });

    // 4. Alpine Lookout Watchtower (66, -10)
    const tower = createAlpineWatchtower(this.textures);
    tower.position.set(66, groundHeightAt(66, -10), -10);
    this.scene.add(tower);
    this.obstacles.push({ x: 66, z: -10, r: 2.1 });

    // 5. Coastal Beacon Lighthouse Pier (-96, 8)
    const pier = createCoastalBeaconPier(this.textures);
    pier.position.set(-96, WATER_LEVEL + 0.1, 8);
    this.scene.add(pier);
    this.obstacles.push({ x: -96, z: 8, r: 2.2 });

    // 6. Hexagonal Basalt Column Clusters in Cañón de Basalto
    for (const [bx, bz] of [
      [54, 68],
      [78, 60],
      [64, 78],
    ]) {
      const cluster = createBasaltColumnCluster(this.textures);
      cluster.position.set(bx, groundHeightAt(bx, bz) - 0.2, bz);
      this.scene.add(cluster);
      this.obstacles.push({ x: bx, z: bz, r: 2.1 });
    }
  }

  private buildVolcanoFeatures() {
    // 1. Molten Magma Caldera Pool inside the summit crater
    const magmaGeo = new THREE.CircleGeometry(6.3, 36);
    magmaGeo.rotateX(-Math.PI / 2);
    this.magmaMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff3d00,
      emissiveIntensity: 2.0,
      roughness: 0.35,
      metalness: 0.05,
    });
    this.magmaMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      if (this.magmaMat) {
        this.magmaMat.userData.shader = shader;
      }
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float distC = length(position.xz);
        transformed.y += sin(distC * 1.4 - uTime * 2.2) * 0.12 + cos(position.x * 0.9 + uTime * 1.6) * 0.06;
        `,
      );
    };
    const magmaMesh = new THREE.Mesh(magmaGeo, this.magmaMat);
    magmaMesh.position.set(VOLCANO_CENTER_X, 20.5, VOLCANO_CENTER_Z);
    this.scene.add(magmaMesh);

    const craterLight = new THREE.PointLight(0xff5a1f, 4.2, 34, 1.8);
    craterLight.position.set(VOLCANO_CENTER_X, 23.4, VOLCANO_CENTER_Z);
    this.scene.add(craterLight);
    this.craterLight = craterLight;

    this.volcanoFernsGroup = createVolcanoPioneerFerns(groundHeightAt);
    this.scene.add(this.volcanoFernsGroup);

    // 2. Rising Volcanic Smoke & Glowing Ember Plume above the Crater
    const plumeCount = 96;
    const plumePos = new Float32Array(plumeCount * 3);
    const plumeVel = new Float32Array(plumeCount);
    for (let i = 0; i < plumeCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = Math.random() * 4.5;
      plumePos[i * 3] = VOLCANO_CENTER_X + Math.cos(ang) * rad;
      plumePos[i * 3 + 1] = 21.0 + Math.random() * 24.0;
      plumePos[i * 3 + 2] = VOLCANO_CENTER_Z + Math.sin(ang) * rad;
      plumeVel[i] = 1.6 + Math.random() * 1.8;
    }
    this.volcanoPlumeVelocities = plumeVel;
    const plumeGeo = new THREE.BufferGeometry();
    plumeGeo.setAttribute('position', new THREE.BufferAttribute(plumePos, 3));
    const plumeMat = new THREE.PointsMaterial({
      size: 1.4,
      map: this.textures.softGlow,
      color: 0xff8c42,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.volcanoPlume = new THREE.Points(plumeGeo, plumeMat);
    this.scene.add(this.volcanoPlume);

    // 3. Active Volcanic Fumaroles on upper slopes
    for (const [fx, fz] of [
      [85, -85],
      [70, -83],
      [86, -71],
    ]) {
      const fum = createVolcanoFumarole(this.textures);
      fum.position.set(fx, groundHeightAt(fx, fz) - 0.1, fz);
      this.scene.add(fum);
      this.obstacles.push({ x: fx, z: fz, r: 0.95 });
    }

    // 4. Spiral Trail Marker Cairns guiding players all the way up to the crater (instanced)
    const stoneMat = new THREE.MeshStandardMaterial({ map: this.textures.basaltStone, roughness: 0.88 });
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf97316,
      emissiveIntensity: 1.3,
      roughness: 0.25,
    });
    const cairnBaseGeo = new THREE.DodecahedronGeometry(0.45, 0);
    const cairnBeaconGeo = new THREE.OctahedronGeometry(0.22, 0);
    const cairnBases = new THREE.InstancedMesh(cairnBaseGeo, stoneMat, 8);
    const cairnBeacons = new THREE.InstancedMesh(cairnBeaconGeo, lanternMat, 8);
    cairnBases.castShadow = true;
    const cairnDummy = new THREE.Object3D();
    for (let step = 0; step < 8; step++) {
      const t = 0.08 + step * 0.115;
      const r = 42 - t * (42 - 9.5);
      const ang = 1.95 + Math.pow(t, 1.75) * 5.9 + 0.08;
      const cx = VOLCANO_CENTER_X + Math.cos(ang) * (r + 1.8);
      const cz = VOLCANO_CENTER_Z + Math.sin(ang) * (r + 1.8);
      const cy = groundHeightAt(cx, cz);

      cairnDummy.position.set(cx, cy + 0.28, cz);
      cairnDummy.updateMatrix();
      cairnBases.setMatrixAt(step, cairnDummy.matrix);

      cairnDummy.position.set(cx, cy + 0.82, cz);
      cairnDummy.updateMatrix();
      cairnBeacons.setMatrixAt(step, cairnDummy.matrix);
    }
    cairnBases.instanceMatrix.needsUpdate = true;
    cairnBeacons.instanceMatrix.needsUpdate = true;
    cairnBases.computeBoundingSphere();
    cairnBeacons.computeBoundingSphere();
    this.scene.add(cairnBases, cairnBeacons);
  }

  private buildExplorer() {
    this.explorer = createExplorerCharacter(this.textures);
    this.scene.add(this.explorer.root);
  }

  private buildSpecies() {
    const sharedRingGeo = new THREE.RingGeometry(0.88, 1.06, 28);
    sharedRingGeo.rotateX(-Math.PI / 2);
    const sharedHitGeo = new THREE.SphereGeometry(1.45, 8, 8);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (let i = 0; i < SPECIES_CATALOG.length; i++) {
      const def = SPECIES_CATALOG[i];
      const group = createSpeciesModel(def.id, this.textures);
      const terrainY = groundHeightAt(def.position[0], def.position[1]);
      let floorY = Math.max(terrainY, WATER_LEVEL);
      if (def.id === 'garza_real') {
        floorY = Math.max(terrainY, WATER_LEVEL - 0.34);
      } else if (def.id === 'rana_esmeralda') {
        floorY = Math.max(terrainY, WATER_LEVEL - 0.12);
      } else if (def.id === 'estrella_mar' || def.id === 'cangrejo_violinista') {
        floorY = terrainY;
      }
      const y = floorY + (def.yOffset ?? 0);
      group.position.set(def.position[0], y, def.position[1]);
      group.userData.targetType = 'species';
      group.userData.targetId = def.id;

      const isDiscovered = this.discoveredSet.has(def.id);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isDiscovered ? 0x34d399 : 0xfbbf24,
        transparent: true,
        opacity: isDiscovered ? 0.25 : 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.position.set(0, -(def.yOffset ?? 0) + 0.08, 0);
      group.add(ring);

      const hitProxy = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitProxy.position.y = 0.75;
      hitProxy.userData.targetType = 'species';
      hitProxy.userData.targetId = def.id;
      group.add(hitProxy);
      this.clickableTargets.push(hitProxy);

      this.scene.add(group);
      const phase = i * 1.15;
      const startAng = phase * (def.patrolSpeed ?? 0);
      const startX =
        def.patrolRadius && def.patrolSpeed
          ? def.position[0] + Math.cos(startAng) * def.patrolRadius
          : def.position[0];
      const startZ =
        def.patrolRadius && def.patrolSpeed
          ? def.position[1] + Math.sin(startAng * 0.8) * def.patrolRadius * 0.7
          : def.position[1];

      this.speciesNodes.push({
        def,
        group,
        ring,
        basePos: new THREE.Vector3(def.position[0], y, def.position[1]),
        phase,
        locomotion: group.userData.locomotion as AnimalLocomotionRig | undefined,
        patrolAngle: startAng,
        walkPhase: i * 0.9,
        heading: 0,
        pitch: 0,
        roll: 0,
        hopCycle: (i * 0.37) % 1,
        hopStartX: startX,
        hopStartZ: startZ,
        hopEndX: startX,
        hopEndZ: startZ,
        hopLandedSplash: true,
        rippleTimer: 0.3 + (i % 3) * 0.15,
        alertLevel: 0,
        fleeOffsetX: 0,
        fleeOffsetZ: 0,
        lastCallTime: -10,
        animatedPart: group.getObjectByName('animatedPart') ?? null,
      });
    }
  }

  private buildInteractables() {
    const sharedRingGeo = new THREE.RingGeometry(0.95, 1.14, 28);
    sharedRingGeo.rotateX(-Math.PI / 2);
    const sharedHitGeo = new THREE.SphereGeometry(1.45, 8, 8);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (const def of MISSION_INTERACTABLES) {
      const done = this.completedInteractables.has(def.id);
      const group = createMissionPropModel(def.kind, this.textures);
      const y = Math.max(groundHeightAt(def.position[0], def.position[1]), WATER_LEVEL - 0.05);
      group.position.set(def.position[0], y, def.position[1]);

      if ((def.kind === 'debris' || def.kind === 'ghost_net') && done) {
        group.visible = false;
      }

      const grownSapling = def.kind === 'sapling_plot' ? group.getObjectByName('grownSapling') ?? null : null;
      if (grownSapling && done) {
        grownSapling.visible = true;
        grownSapling.scale.setScalar(1);
      }

      const ventSteam = def.kind === 'geothermal_vent' ? group.getObjectByName('ventSteam') ?? null : null;
      if (def.kind === 'geothermal_vent' && done) {
        const plug = group.getObjectByName('ventPlug');
        if (plug) plug.visible = false;
        if (ventSteam) ventSteam.visible = true;
      }

      if (def.kind === 'sensor' && done) {
        const orb = group.getObjectByName('beaconOrb') as THREE.Mesh | undefined;
        if (orb && orb.material instanceof THREE.MeshStandardMaterial) {
          orb.material.color.setHex(0x34d399);
          orb.material.emissive.setHex(0x10b981);
        }
      }

      if (def.kind === 'volcano_info' && done) {
        const screen = group.getObjectByName('volcanoScreen') as THREE.Mesh | undefined;
        if (screen && screen.material instanceof THREE.MeshStandardMaterial) {
          screen.material.color.setHex(0x34d399);
          screen.material.emissive.setHex(0x10b981);
        }
      }

      const ringMat = new THREE.MeshBasicMaterial({
        color: done ? 0x34d399 : 0x38bdf8,
        transparent: true,
        opacity: done ? 0.22 : 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.position.y = 0.09;
      if ((def.kind === 'debris' || def.kind === 'ghost_net') && done) ring.visible = false;
      group.add(ring);

      const hitProxy = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitProxy.position.y = 0.8;
      hitProxy.userData.targetType = 'interactable';
      hitProxy.userData.targetId = def.id;
      group.add(hitProxy);
      this.clickableTargets.push(hitProxy);

      this.scene.add(group);
      this.interactableNodes.push({
        def,
        group,
        ring,
        saplingScale: done ? 1 : 0.001,
        baseY: y,
        grownSapling,
        ventSteam,
      });
    }
  }

  private buildFireflies() {
    const count = 280;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * (PLAYABLE_RADIUS - 8);
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const y = Math.max(groundHeightAt(x, z), WATER_LEVEL) + 0.8 + Math.random() * 3.0;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const preset = TIME_PRESETS[this.timeOfDay];
    this.firefliesMat = new THREE.PointsMaterial({
      size: 0.48,
      map: this.textures.softGlow,
      color: 0xd9f99d,
      transparent: true,
      opacity: preset.fireflyOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.fireflies = new THREE.Points(geo, this.firefliesMat);
    this.scene.add(this.fireflies);
  }

  private buildClues() {
    const sharedRingGeo = new THREE.RingGeometry(0.62, 0.78, 22);
    sharedRingGeo.rotateX(-Math.PI / 2);
    const sharedHitGeo = new THREE.SphereGeometry(1.2, 8, 8);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (const def of FIELD_CLUES) {
      const done = this.discoveredClues.has(def.id);
      const group = createClueModel(def.clueType, this.textures);
      const y = Math.max(groundHeightAt(def.position[0], def.position[1]), WATER_LEVEL + 0.02);
      group.position.set(def.position[0], y, def.position[1]);

      const ringMat = new THREE.MeshBasicMaterial({
        color: done ? 0x34d399 : 0xf59e0b,
        transparent: true,
        opacity: done ? 0.2 : 0.65,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.position.y = 0.07;
      group.add(ring);

      const hitProxy = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitProxy.position.y = 0.4;
      hitProxy.userData.targetType = 'clue';
      hitProxy.userData.targetId = def.id;
      group.add(hitProxy);
      this.clickableTargets.push(hitProxy);

      this.scene.add(group);
      this.clueNodes.push({
        def,
        group,
        ring,
        clueWave: group.getObjectByName('clueWave') ?? null,
      });
    }
  }

  private buildSamples() {
    const sharedRingGeo = new THREE.RingGeometry(0.68, 0.86, 22);
    sharedRingGeo.rotateX(-Math.PI / 2);
    const sharedHitGeo = new THREE.SphereGeometry(1.25, 8, 8);
    const sharedHitMat = new THREE.MeshBasicMaterial({ visible: false });

    for (const def of SAMPLE_NODES) {
      const collected = this.collectedSamples.has(def.id);
      const group = createSampleNodeModel(def.sampleType, this.textures);
      const y = Math.max(groundHeightAt(def.position[0], def.position[1]), WATER_LEVEL + 0.02);
      group.position.set(def.position[0], y, def.position[1]);
      if (collected) group.visible = false;

      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(sharedRingGeo, ringMat);
      ring.position.y = 0.07;
      group.add(ring);

      const hitProxy = new THREE.Mesh(sharedHitGeo, sharedHitMat);
      hitProxy.position.y = 0.5;
      hitProxy.userData.targetType = 'sample';
      hitProxy.userData.targetId = def.id;
      group.add(hitProxy);
      this.clickableTargets.push(hitProxy);

      this.scene.add(group);
      this.sampleNodes.push({
        def,
        group,
        ring,
        sampleOrb: group.getObjectByName('sampleOrb') ?? null,
      });
    }
  }

  private buildRescues() {
    for (const def of RESCUE_ANIMALS) {
      const healed = this.healedAnimals.has(def.id);
      const group = createRescueAnimalModel(def.speciesId, this.textures);
      const y = Math.max(groundHeightAt(def.position[0], def.position[1]), WATER_LEVEL + 0.02);
      group.position.set(def.position[0], y, def.position[1]);

      const body = group.getObjectByName('rescueBody');
      const aura = group.getObjectByName('rescueAura') as THREE.Mesh | undefined;
      if (healed && body) {
        body.rotation.z = 0;
        body.position.y = 0;
      }
      if (aura && aura.material instanceof THREE.MeshBasicMaterial) {
        aura.material.color.setHex(healed ? 0x34d399 : 0xf43f5e);
        aura.material.opacity = healed ? 0.2 : 0.58;
      }

      const hitProxy = new THREE.Mesh(
        new THREE.SphereGeometry(1.35, 8, 8),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitProxy.position.y = 0.6;
      hitProxy.userData.targetType = 'rescue';
      hitProxy.userData.targetId = def.id;
      group.add(hitProxy);
      this.clickableTargets.push(hitProxy);

      this.scene.add(group);
      this.rescueNodes.push({ def, group, ring: aura! });
    }
  }

  private buildEcoDrone() {
    this.ecoDrone = createEcoDroneModel(this.textures);
    this.ecoDrone.root.visible = false;
    this.scene.add(this.ecoDrone.root);
  }

  private buildRain() {
    const count = 480;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 48;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 48;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.PointsMaterial({
      size: 0.22,
      color: 0xcbe7ff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.rainPoints = new THREE.Points(geo, this.rainMat);
    this.rainPoints.visible = this.weather === 'lluvia';
    this.rainPoints.frustumCulled = false;
    this.scene.add(this.rainPoints);
  }

  private spawnCameraTrapMesh(trap: CameraTrapState) {
    const group = createCameraTrapModel(this.textures);
    const y = Math.max(groundHeightAt(trap.x, trap.z), WATER_LEVEL + 0.02);
    group.position.set(trap.x, y, trap.z);
    group.rotation.y = this.playerYaw;
    this.scene.add(group);
    this.cameraTrapNodes.push({ state: trap, group });
    this.cameraTrapsDirty = true;
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResizeBound);
    window.addEventListener('keydown', this.handleKeyDownBound);
    window.addEventListener('keyup', this.handleKeyUpBound);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDownBound);
    window.addEventListener('pointermove', this.handlePointerMoveBound);
    window.addEventListener('pointerup', this.handlePointerUpBound);
    canvas.addEventListener('wheel', this.handleWheelBound, { passive: true });
    canvas.addEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
    window.addEventListener('pointerdown', this.handleFirstGestureBound, { passive: true });
    window.addEventListener('keydown', this.handleFirstGestureBound, { passive: true });
  }

  private onResize() {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(
        Math.max(1, Math.floor(width / 2)),
        Math.max(1, Math.floor(height / 2)),
      );
    }
  }

  private onKeyDown(e: KeyboardEvent) {
    if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
    this.keys[e.code] = true;

    if (e.code === 'Space' && !this.droneActive) {
      this.triggerJump();
    }

    if (e.code === 'KeyE') {
      this.triggerInteract();
    }

    if (e.code === 'KeyZ' || e.code === 'ControlLeft') {
      if (!this.droneActive) {
        this.toggleCrouch();
      }
    }

    if (e.code === 'KeyF') {
      this.useEquippedTool();
    }

    if (e.code >= 'Digit1' && e.code <= 'Digit6') {
      const tools: EquipmentId[] = [
        'scanner',
        'sampler',
        'binoculars',
        'camera_trap',
        'diving_suit',
        'drone',
      ];
      const idx = Number(e.code.replace('Digit', '')) - 1;
      const chosen = tools[idx];
      if (chosen) this.setEquippedTool(chosen);
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    this.keys[e.code] = false;
  }

  private onPointerDown(e: PointerEvent) {
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  }

  private onPointerMove(e: PointerEvent) {
    if (!this.isDragging) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.camYaw -= dx * 0.0065;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0055, 0.14, 1.15);
  }

  private onPointerUp(e: PointerEvent) {
    if (!this.isDragging) return;
    this.isDragging = false;

    const moveDist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moveDist < 6) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const hits = this.raycaster.intersectObjects(this.clickableTargets, false);
      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const { targetType, targetId } = hitObj.userData;
        const refPos = this.droneActive ? this.dronePos : this.playerPos;
        const maxScanRange = this.binocularsActive ? 25.0 : this.hasUnlockedTool('diving_suit') && this.isSwimming ? 10.0 : 6.8;

        if (targetType === 'species') {
          const node = this.speciesNodes.find((n) => n.def.id === targetId);
          if (node) {
            const dist = Math.hypot(node.group.position.x - refPos.x, node.group.position.z - refPos.z);
            if (dist <= maxScanRange) {
              const reason = this.getSpeciesBlockedReason(node);
              if (reason) {
                this.callbacks.onActionFeedback(reason);
              } else {
                this.startSpeciesScan(node.def.id);
              }
            } else {
              this.setTrackedTarget(node.def.name, node.def.position[0], node.def.position[1]);
              this.callbacks.onActionFeedback(`Acércate a ${node.def.name} (${Math.round(dist)} m) o usa Binoculares.`);
            }
          }
        } else if (targetType === 'interactable') {
          const node = this.interactableNodes.find((n) => n.def.id === targetId);
          if (node) {
            const dist = node.group.position.distanceTo(this.playerPos);
            if (dist <= 5.8) {
              if (node.def.kind === 'volcano_info') {
                if (!this.completedInteractables.has(node.def.id)) {
                  this.completeInteractable(node);
                }
                this.callbacks.onVolcanoInfoOpened(node.def);
              } else {
                this.completeInteractable(node);
              }
            } else {
              this.setTrackedTarget(node.def.label, node.def.position[0], node.def.position[1]);
              this.callbacks.onActionFeedback(`Acércate a ${node.def.label} (${Math.round(dist)} m).`);
            }
          }
        } else if (targetType === 'clue') {
          const node = this.clueNodes.find((n) => n.def.id === targetId);
          if (node) {
            const dist = Math.hypot(node.group.position.x - refPos.x, node.group.position.z - refPos.z);
            if (dist <= 6.2) {
              this.inspectClue(node);
            } else {
              this.setTrackedTarget(node.def.label, node.def.position[0], node.def.position[1]);
              this.callbacks.onActionFeedback(`Acércate al rastro (${Math.round(dist)} m).`);
            }
          }
        } else if (targetType === 'sample') {
          const node = this.sampleNodes.find((n) => n.def.id === targetId);
          if (node) {
            const dist = node.group.position.distanceTo(this.playerPos);
            if (dist <= 5.8) {
              this.collectSample(node);
            } else {
              this.setTrackedTarget(node.def.label, node.def.position[0], node.def.position[1]);
              this.callbacks.onActionFeedback(`Acércate a la muestra (${Math.round(dist)} m).`);
            }
          }
        } else if (targetType === 'rescue') {
          const node = this.rescueNodes.find((n) => n.def.id === targetId);
          if (node) {
            const dist = node.group.position.distanceTo(this.playerPos);
            if (dist <= 5.8) {
              this.treatRescueAnimal(node);
            } else {
              this.setTrackedTarget(node.def.name, node.def.position[0], node.def.position[1]);
              this.callbacks.onActionFeedback(`Acércate para atender a ${node.def.name} (${Math.round(dist)} m).`);
            }
          }
        }
      }
    }
  }

  private onWheel(e: WheelEvent) {
    this.targetCamDistance = THREE.MathUtils.clamp(
      this.targetCamDistance + e.deltaY * 0.008,
      5.2,
      18.0,
    );
  }

  public getUnlockedTools(): EquipmentId[] {
    if (
      this.unlockedToolsDirty ||
      this.cachedDiscoveredSpecies.length !== this.discoveredSet.size ||
      this.cachedCompletedMissions.length !== this.completedMissions.size
    ) {
      const unlocked: EquipmentId[] = ['scanner', 'sampler'];
      if (this.discoveredSet.size >= 2) unlocked.push('binoculars');
      if (this.discoveredSet.size >= 4 || this.completedMissions.has('m1_primeros_pasos')) {
        unlocked.push('camera_trap');
      }
      if (this.discoveredSet.size >= 7 || this.completedMissions.has('m2_humedal')) {
        unlocked.push('diving_suit');
      }
      if (this.discoveredSet.size >= 10 || this.completedMissions.size >= 3) {
        unlocked.push('drone');
      }
      this.cachedUnlockedTools = unlocked;
      this.unlockedToolsDirty = false;
    }
    return this.cachedUnlockedTools;
  }

  private hasUnlockedTool(tool: EquipmentId): boolean {
    return this.getUnlockedTools().includes(tool);
  }

  public setTimeOfDay(tod: TimeOfDay) {
    this.timeOfDay = tod;
    this.cycleTimer = 0;
    this.emitSnapshot(true);
  }

  private applyWeather(weather: WeatherType, postRainOverride?: number) {
    if (postRainOverride !== undefined) {
      this.postRainTimer = postRainOverride;
    } else if (this.weather === 'lluvia' && weather !== 'lluvia') {
      this.postRainTimer = 95;
    }
    this.weather = weather;
    this.weatherTimer = 0;
    if (this.rainPoints) {
      this.rainPoints.visible = weather === 'lluvia';
    }
    soundEngine.setRainAmbience(weather === 'lluvia');
  }

  public setWeather(weather: WeatherType) {
    const decision = this.eventScheduler.handleManualWeather(weather);
    this.activeEventSnapshot = decision.snapshot;
    if (decision.applyWeatherImmediately) {
      this.applyWeather(weather, decision.postRainTimerSec);
    }
    this.emitSnapshot(true);
  }

  public setAutoCycle(enabled: boolean) {
    this.autoCycle = enabled;
    this.emitSnapshot(true);
  }

  public setEquippedTool(tool: EquipmentId) {
    if (!this.hasUnlockedTool(tool)) {
      this.callbacks.onActionFeedback('Herramienta aún bloqueada. Explora más especies o misiones.');
      return;
    }
    this.equippedTool = tool;
    if (tool !== 'binoculars') this.binocularsActive = false;
    if (tool !== 'drone' && this.droneActive) this.toggleDrone(false);
    this.emitSnapshot(true);
  }

  public toggleCrouch() {
    this.isCrouching = !this.isCrouching;
    this.emitSnapshot(true);
  }

  public useEquippedTool() {
    if (this.equippedTool === 'binoculars') {
      this.binocularsActive = !this.binocularsActive;
      this.callbacks.onActionFeedback(
        this.binocularsActive
          ? 'Binoculares activos: escanea fauna esquiva hasta a 24 m con [E].'
          : 'Binoculares guardados.',
      );
      this.emitSnapshot(true);
    } else if (this.equippedTool === 'camera_trap') {
      this.deployCameraTrap();
    } else if (this.equippedTool === 'drone') {
      this.toggleDrone(!this.droneActive);
    } else {
      this.triggerInteract();
    }
  }

  private deployCameraTrap() {
    const trap: CameraTrapState = {
      id: `trap_${Date.now()}`,
      x: Number(this.playerPos.x.toFixed(1)),
      z: Number(this.playerPos.z.toFixed(1)),
      biome: getBiomeAt(this.playerPos.x, this.playerPos.z),
      capturedSpeciesIds: [],
    };
    if (this.cameraTrapNodes.length >= 3) {
      const oldest = this.cameraTrapNodes.shift();
      if (oldest) {
        this.scene.remove(oldest.group);
      }
      this.cameraTrapsDirty = true;
    }
    this.spawnCameraTrapMesh(trap);
    soundEngine.playCameraShutter();
    this.callbacks.onActionFeedback('Cámara trampa instalada. Registrará fauna nocturna o esquiva cercana.');
    this.emitSnapshot(true);
  }

  public removeCameraTrap(id: string) {
    const idx = this.cameraTrapNodes.findIndex((t) => t.state.id === id);
    if (idx >= 0) {
      this.scene.remove(this.cameraTrapNodes[idx].group);
      this.cameraTrapNodes.splice(idx, 1);
      this.cameraTrapsDirty = true;
      this.emitSnapshot(true);
    }
  }

  private toggleDrone(active: boolean) {
    if (!this.ecoDrone) return;
    this.droneActive = active;
    if (active) {
      this.binocularsActive = false;
      this.dronePos.set(this.playerPos.x, this.playerPos.y + 3.2, this.playerPos.z);
      this.droneYaw = this.playerYaw;
      this.ecoDrone.root.position.copy(this.dronePos);
      this.ecoDrone.root.visible = true;
      this.callbacks.onActionFeedback('Dron ecológico en vuelo: WASD mueve · Espacio sube · Z baja · F aterriza.');
    } else {
      this.ecoDrone.root.visible = false;
      this.callbacks.onActionFeedback('Dron regresó al explorador.');
    }
    this.emitSnapshot(true);
  }

  public markSampleAnalyzed(sampleId: string) {
    if (this.analyzedSamples.has(sampleId)) return;
    this.analyzedSamples.add(sampleId);
    soundEngine.playActionSuccess();
    this.evaluateMissions(false);
    this.emitSnapshot(true);
  }

  public markRemedyCrafted(remedyId: string) {
    if (this.craftedRemedies.has(remedyId)) return;
    this.craftedRemedies.add(remedyId);
    soundEngine.playActionSuccess();
    this.emitSnapshot(true);
  }

  public markTrophicLinkSolved(linkId: string) {
    if (this.solvedTrophicLinks.has(linkId)) return;
    this.solvedTrophicLinks.add(linkId);
    soundEngine.playActionSuccess();
    this.evaluateMissions(false);
    this.emitSnapshot(true);
  }

  public setTrackedTarget(label: string, x: number, z: number) {
    this.trackedTarget = { label, x, z };
    this.emitSnapshot(true);
  }

  public clearTrackedTarget() {
    this.trackedTarget = null;
    this.emitSnapshot(true);
  }

  public setVirtualMove(dx: number, dz: number, sprint = false) {
    this.virtualMove.x = dx;
    this.virtualMove.z = dz;
    this.virtualSprint = sprint;
  }

  public triggerJump() {
    const waterInfo = getWaterInfoAt(
      this.playerPos.x,
      this.playerPos.z,
      this.clock.getElapsedTime(),
      this.playerPos.y,
      this.coastalTideOffset,
    );
    if (this.isSwimming) {
      if (this.playerVelY < 1.2) {
        this.playerVelY = 4.3;
        this.isGrounded = false;
        soundEngine.playSplash(0.45);
        this.spawnSplashParticles(this.playerPos.x, waterInfo.waterSurfaceY + 0.05, this.playerPos.z, 10, 0.85);
      }
      return;
    }
    if (this.isGrounded) {
      this.isCrouching = false;
      this.playerVelY = 6.6;
      this.isGrounded = false;
      if (this.isInWater) {
        soundEngine.playSplash(0.5);
        this.spawnSplashParticles(this.playerPos.x, waterInfo.waterSurfaceY + 0.02, this.playerPos.z, 10, 0.8);
      }
    }
  }

  public triggerInteract() {
    const nearby = this.findNearbyTarget();
    if (!nearby) return;

    if (nearby.type === 'species') {
      if (nearby.blockedReason) {
        this.callbacks.onActionFeedback(nearby.blockedReason);
        return;
      }
      if (!nearby.alreadyDone) {
        this.startSpeciesScan(nearby.id);
      } else {
        const sp = SPECIES_CATALOG.find((s) => s.id === nearby.id);
        if (sp) this.callbacks.onSpeciesDiscovered(sp);
      }
    } else if (nearby.type === 'clue') {
      const node = this.clueNodes.find((n) => n.def.id === nearby.id);
      if (node) this.inspectClue(node);
    } else if (nearby.type === 'sample') {
      const node = this.sampleNodes.find((n) => n.def.id === nearby.id);
      if (node) this.collectSample(node);
    } else if (nearby.type === 'rescue') {
      const node = this.rescueNodes.find((n) => n.def.id === nearby.id);
      if (node) this.treatRescueAnimal(node);
    } else {
      const node = this.interactableNodes.find((n) => n.def.id === nearby.id);
      if (node) {
        if (node.def.kind === 'volcano_info') {
          if (!this.completedInteractables.has(node.def.id)) {
            this.completeInteractable(node);
          }
          this.callbacks.onVolcanoInfoOpened(node.def);
        } else if (!nearby.alreadyDone) {
          this.completeInteractable(node);
        }
      }
    }
  }

  private inspectClue(node: ClueNode) {
    const firstTime = !this.discoveredClues.has(node.def.id);
    if (firstTime) {
      this.discoveredClues.add(node.def.id);
      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
        node.ring.material.opacity = 0.2;
      }
      soundEngine.playActionSuccess();
      this.evaluateMissions(false);
    }
    const targetSp = SPECIES_CATALOG.find((s) => s.id === node.def.speciesId);
    if (targetSp) {
      this.setTrackedTarget(targetSp.name, targetSp.position[0], targetSp.position[1]);
      if (node.def.clueType === 'canto') {
        soundEngine.playAnimalCall(targetSp.id, 0.08);
      }
    }
    this.callbacks.onClueInspected?.(node.def);
    this.callbacks.onActionFeedback(`Rastro analizado: ${node.def.hintText}`);
    this.emitSnapshot(true);
  }

  private collectSample(node: SampleNode) {
    if (this.collectedSamples.has(node.def.id)) return;
    this.collectedSamples.add(node.def.id);
    node.group.visible = false;
    soundEngine.playSampleCollect();
    this.callbacks.onSampleCollected?.(node.def);
    this.callbacks.onActionFeedback(`Muestra recolectada: ${node.def.label}. Analízala en el Laboratorio.`);
    this.evaluateMissions(false);
    this.emitSnapshot(true);
  }

  private treatRescueAnimal(node: RescueNode) {
    if (this.healedAnimals.has(node.def.id)) {
      this.callbacks.onActionFeedback(`${node.def.name} ya se recuperó por completo.`);
      return;
    }
    if (!this.craftedRemedies.has(node.def.remedyId)) {
      const floraNames = node.def.requiredFloraIds
        .map((fid) => SPECIES_CATALOG.find((s) => s.id === fid)?.name || fid)
        .join(', ');
      this.callbacks.onActionFeedback(
        `Necesitas preparar "${node.def.remedyName}" en el Laboratorio (requiere escanear: ${floraNames}).`,
      );
      return;
    }

    this.healedAnimals.add(node.def.id);
    const body = node.group.getObjectByName('rescueBody');
    if (body) {
      body.rotation.z = 0;
      body.position.y = 0;
    }
    if (node.ring.material instanceof THREE.MeshBasicMaterial) {
      node.ring.material.color.setHex(0x34d399);
      node.ring.material.opacity = 0.2;
    }
    soundEngine.playHealChime();
    this.callbacks.onActionFeedback(`¡Rescate exitoso! ${node.def.name} ha sido curado con ${node.def.remedyName}.`);
    this.evaluateMissions(false);
    this.emitSnapshot(true);
  }

  public resetPlayerToCamp() {
    if (this.droneActive) this.toggleDrone(false);
    this.binocularsActive = false;
    this.playerPos.set(0, groundHeightAt(0, 6), 6);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.camYaw = 0.25;
    this.callbacks.onActionFeedback('De regreso en la Estación Base.');
  }

  private startSpeciesScan(speciesId: string) {
    if (this.discoveredSet.has(speciesId)) return;
    if (this.activeScanId === speciesId) return;
    this.activeScanId = speciesId;
    this.scanProgress = 0;
    this.lastScanTickStep = 0;
    this.explorer.scannerBeam.visible = true;
    soundEngine.playScanTick(0);
  }

  private completeInteractable(node: InteractableNode) {
    if (this.completedInteractables.has(node.def.id)) return;
    this.completedInteractables.add(node.def.id);
    soundEngine.playActionSuccess();

    if (node.def.kind === 'debris') {
      node.group.visible = false;
      this.callbacks.onActionFeedback(`Residuo retirado: ${node.def.label}`);

      if (this.isWetlandCleaned()) {
        this.callbacks.onActionFeedback('¡El agua de la laguna ha recuperado su pureza!');
      }
    } else if (node.def.kind === 'ghost_net') {
      node.group.visible = false;
      this.callbacks.onActionFeedback(`Red retirada: ${node.def.label}`);
    } else if (node.def.kind === 'geothermal_vent') {
      const plug = node.group.getObjectByName('ventPlug');
      const steam = node.group.getObjectByName('ventSteam');
      if (plug) plug.visible = false;
      if (steam) steam.visible = true;
      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
      }
      this.callbacks.onActionFeedback(`Respiradero termal despejado: ${node.def.label}`);
    } else if (node.def.kind === 'sapling_plot') {
      const sapling = node.group.getObjectByName('grownSapling');
      if (sapling) sapling.visible = true;
      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
      }
      this.callbacks.onActionFeedback(`Brote nativo plantado en ${node.def.label}`);
    } else if (node.def.kind === 'sensor') {
      const orb = node.group.getObjectByName('beaconOrb') as THREE.Mesh | undefined;
      if (orb && orb.material instanceof THREE.MeshStandardMaterial) {
        orb.material.color.setHex(0x34d399);
        orb.material.emissive.setHex(0x10b981);
      }
      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
      }
      this.callbacks.onActionFeedback(`Sensor calibrado: ${node.def.label}`);
    } else if (node.def.kind === 'invasive_weed') {
      node.group.visible = false;
      node.ring.visible = false;
      this.biomeDisturbance[node.def.biome] = Math.max(0, this.biomeDisturbance[node.def.biome] - 25);
      this.callbacks.onActionFeedback(`Especie invasora erradicada: ${node.def.label}`);
    } else if (node.def.kind === 'volcano_info') {
      const screen = node.group.getObjectByName('volcanoScreen') as THREE.Mesh | undefined;
      if (screen && screen.material instanceof THREE.MeshStandardMaterial) {
        screen.material.color.setHex(0x34d399);
        screen.material.emissive.setHex(0x10b981);
      }
      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
      }
      this.callbacks.onActionFeedback(`Estación vulcanológica registrada: ${node.def.label}`);
    }

    if (this.trackedTarget && this.trackedTarget.label === node.def.label) {
      this.trackedTarget = null;
    }

    this.evaluateMissions(false);
    this.emitSnapshot(true);
  }

  private getSpeciesBlockedReason(node: SpeciesNode): string | null {
    return evaluateSpeciesBlockedReason(node.def, {
      praderaRestored: this.cachedPraderaRestored,
      canonRestored: this.cachedCanonRestored,
      weather: this.weather,
      postRainTimer: this.postRainTimer,
      timeOfDay: this.timeOfDay,
      biomeDisturbance: this.biomeDisturbance,
      activeEvent: this.activeEventSnapshot,
    });
  }

  private evaluateMissions(silent: boolean) {
    for (const mission of MISSIONS_CATALOG) {
      if (this.completedMissions.has(mission.id)) continue;

      let done = false;
      if (mission.targetType === 'scan_count') {
        done = this.discoveredSet.size >= mission.requiredCount;
      } else if (mission.targetType === 'biome_diversity') {
        const coveredBiomes = new Set(
          SPECIES_CATALOG.filter((sp) => this.discoveredSet.has(sp.id)).map((sp) => sp.biome),
        );
        done =
          this.discoveredSet.size >= mission.requiredCount &&
          coveredBiomes.size >= (mission.requiredBiomes ?? 5);
      } else if (mission.targetType === 'biome_species' && mission.targetBiome) {
        const count = SPECIES_CATALOG.filter(
          (sp) => sp.biome === mission.targetBiome && this.discoveredSet.has(sp.id),
        ).length;
        done = count >= mission.requiredCount;
      } else if (mission.targetType === 'interact_kind' && mission.interactKind) {
        const count = MISSION_INTERACTABLES.filter(
          (i) => i.kind === mission.interactKind && this.completedInteractables.has(i.id),
        ).length;
        done = count >= mission.requiredCount;
      } else if (mission.targetType === 'clues_count') {
        done = this.discoveredClues.size >= mission.requiredCount;
      } else if (mission.targetType === 'samples_analyzed') {
        done = this.analyzedSamples.size >= mission.requiredCount;
      } else if (mission.targetType === 'rescues_count') {
        done = this.healedAnimals.size >= mission.requiredCount;
      } else if (mission.targetType === 'trophic_links') {
        done = this.solvedTrophicLinks.size >= mission.requiredCount;
      }

      if (done) {
        this.completedMissions.add(mission.id);
        if (!silent) {
          soundEngine.playMissionComplete();
          this.callbacks.onMissionCompleted(mission.title);
        }
      }
    }
  }

  private findNearbyTarget(): NearbyTargetInfo | null {
    let best: NearbyTargetInfo | null = null;
    const refPos = this.droneActive ? this.dronePos : this.playerPos;
    const hasDivingSuit = this.hasUnlockedTool('diving_suit');
    const speciesReach = this.binocularsActive ? 24.0 : this.droneActive ? 9.5 : hasDivingSuit && this.isSwimming ? 8.5 : 4.9;
    let bestDist = 4.9;

    for (const node of this.speciesNodes) {
      const dist = Math.hypot(
        node.group.position.x - refPos.x,
        node.group.position.z - refPos.z,
      );
      if (dist < speciesReach && (best === null || dist < bestDist || this.binocularsActive)) {
        if (!this.binocularsActive && dist >= bestDist) continue;
        bestDist = dist;
        const done = this.discoveredSet.has(node.def.id);
        const blockedReason = done ? null : this.getSpeciesBlockedReason(node);
        best = {
          type: 'species',
          id: node.def.id,
          name: node.def.name,
          subtitle: `${node.def.category} · ${node.def.scientificName}`,
          actionLabel: blockedReason
            ? 'Inspeccionar condiciones'
            : done
              ? 'Ver ficha ecológica'
              : this.binocularsActive
                ? 'Escanear con binoculares'
                : this.droneActive
                  ? 'Escanear con dron'
                  : 'Escanear especie',
          alreadyDone: done,
          distance: dist,
          blockedReason: blockedReason ?? undefined,
        };
      }
    }

    if (this.droneActive) return best;

    for (const node of this.clueNodes) {
      const dist = Math.hypot(
        node.group.position.x - this.playerPos.x,
        node.group.position.z - this.playerPos.z,
      );
      if (dist < bestDist) {
        bestDist = dist;
        const done = this.discoveredClues.has(node.def.id);
        best = {
          type: 'clue',
          id: node.def.id,
          name: node.def.label,
          subtitle: 'Rastro de campo',
          actionLabel: done ? 'Revisar pista' : 'Examinar pista',
          alreadyDone: done,
          distance: dist,
        };
      }
    }

    for (const node of this.sampleNodes) {
      if (this.collectedSamples.has(node.def.id)) continue;
      const dist = Math.hypot(
        node.group.position.x - this.playerPos.x,
        node.group.position.z - this.playerPos.z,
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          type: 'sample',
          id: node.def.id,
          name: node.def.label,
          subtitle: `Muestra de ${node.def.sampleType}`,
          actionLabel: 'Recolectar muestra',
          alreadyDone: false,
          distance: dist,
        };
      }
    }

    for (const node of this.rescueNodes) {
      const dist = Math.hypot(
        node.group.position.x - this.playerPos.x,
        node.group.position.z - this.playerPos.z,
      );
      if (dist < bestDist) {
        bestDist = dist;
        const done = this.healedAnimals.has(node.def.id);
        best = {
          type: 'rescue',
          id: node.def.id,
          name: node.def.name,
          subtitle: done ? 'Animal recuperado' : node.def.ailment,
          actionLabel: done ? 'Observar recuperación' : `Aplicar ${node.def.remedyName}`,
          alreadyDone: done,
          distance: dist,
        };
      }
    }

    for (const node of this.interactableNodes) {
      const done = this.completedInteractables.has(node.def.id);
      if (done && node.def.kind !== 'volcano_info') continue;
      const dist = Math.hypot(
        node.group.position.x - this.playerPos.x,
        node.group.position.z - this.playerPos.z,
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = {
          type: 'interactable',
          id: node.def.id,
          name: node.def.label,
          subtitle:
            node.def.kind === 'volcano_info'
              ? 'Guía geológica del volcán'
              : 'Misión de restauración',
          actionLabel:
            done && node.def.kind === 'volcano_info'
              ? 'Releer guía vulcanológica'
              : node.def.actionVerb,
          alreadyDone: done,
          distance: dist,
        };
      }
    }

    return best;
  }

  private tick = () => {
    if (this.disposed) return;

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    this.updatePlayer(delta, elapsed);
    this.updateSpeciesAndProps(delta, elapsed);
    this.updateAtmosphere(delta, elapsed);
    this.updateScanning(delta);
    this.updateCamera(delta);

    if (this.isSoftwareGl || !this.composer) {
      this.renderer.render(this.scene, this.camera);
    } else {
      this.composer.render();
    }

    if (elapsed - this.lastSnapshotTime > 0.09) {
      this.emitSnapshot(false);
      this.lastSnapshotTime = elapsed;
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private spawnSplashParticles(x: number, y: number, z: number, count: number, speedScale = 1.0) {
    if (
      !this.splashPoints ||
      !this.splashPositions ||
      !this.splashVelocities ||
      !this.splashAges ||
      !this.splashLifetimes
    ) {
      return;
    }
    const total = this.splashAges.length;
    for (let i = 0; i < count; i++) {
      const idx = this.splashCursor;
      this.splashCursor = (this.splashCursor + 1) % total;
      const ang = Math.random() * Math.PI * 2;
      const r = 0.12 + Math.random() * 0.42;
      const horiz = (0.7 + Math.random() * 1.4) * speedScale;
      this.splashPositions[idx * 3] = x + Math.cos(ang) * r;
      this.splashPositions[idx * 3 + 1] = y + Math.random() * 0.14;
      this.splashPositions[idx * 3 + 2] = z + Math.sin(ang) * r;

      this.splashVelocities[idx * 3] = Math.cos(ang) * horiz;
      this.splashVelocities[idx * 3 + 1] = (1.8 + Math.random() * 2.2) * speedScale;
      this.splashVelocities[idx * 3 + 2] = Math.sin(ang) * horiz;

      this.splashAges[idx] = 0;
      this.splashLifetimes[idx] = 0.42 + Math.random() * 0.34;
    }
  }

  private spawnRippleRing(x: number, y: number, z: number) {
    const slot = this.rippleRings.find((r) => !r.active) ?? this.rippleRings[0];
    if (!slot) return;
    slot.active = true;
    slot.age = 0;
    slot.mesh.visible = true;
    slot.mesh.position.set(x, y + 0.03, z);
    slot.mesh.scale.setScalar(0.8);
    if (slot.mesh.material instanceof THREE.MeshBasicMaterial) {
      slot.mesh.material.opacity = 0.55;
    }
  }

  private updateSplashAndRipples(delta: number) {
    if (
      this.splashPoints &&
      this.splashPositions &&
      this.splashVelocities &&
      this.splashAges &&
      this.splashLifetimes
    ) {
      const total = this.splashAges.length;
      let splashDirty = false;
      for (let i = 0; i < total; i++) {
        if (this.splashAges[i] < this.splashLifetimes[i]) {
          splashDirty = true;
          this.splashAges[i] += delta;
          if (this.splashAges[i] >= this.splashLifetimes[i]) {
            this.splashPositions[i * 3 + 1] = -999;
          } else {
            this.splashVelocities[i * 3 + 1] -= 11.5 * delta;
            this.splashPositions[i * 3] += this.splashVelocities[i * 3] * delta;
            this.splashPositions[i * 3 + 1] += this.splashVelocities[i * 3 + 1] * delta;
            this.splashPositions[i * 3 + 2] += this.splashVelocities[i * 3 + 2] * delta;
          }
        }
      }
      if (splashDirty) {
        const posAttr = this.splashPoints.geometry.attributes.position as THREE.BufferAttribute;
        posAttr.needsUpdate = true;
      }
    }

    for (const r of this.rippleRings) {
      if (!r.active) continue;
      r.age += delta;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        r.active = false;
        r.mesh.visible = false;
      } else {
        const s = 0.8 + t * 3.8;
        r.mesh.scale.setScalar(s);
        if (r.mesh.material instanceof THREE.MeshBasicMaterial) {
          r.mesh.material.opacity = 0.52 * (1 - t) * (1 - t);
        }
      }
    }
  }

  private updatePlayer(delta: number, elapsed: number) {
    if (this.keys['KeyQ']) this.camYaw += 1.9 * delta;
    if (this.keys['KeyR']) this.camYaw -= 1.9 * delta;

    let inputX = this.virtualMove.x;
    let inputZ = this.virtualMove.z;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX += 1;

    const inputLen = Math.hypot(inputX, inputZ);
    const moving = inputLen > 0.05;

    // If piloting Eco-Drone, steer drone smoothly instead of walking explorer
    if (this.droneActive && this.ecoDrone) {
      if (moving) {
        const nx = inputX / Math.max(1, inputLen);
        const nz = inputZ / Math.max(1, inputLen);
        const sinY = Math.sin(this.camYaw);
        const cosY = Math.cos(this.camYaw);
        const wdX = nx * cosY + nz * sinY;
        const wdZ = -nx * sinY + nz * cosY;
        const candX = this.dronePos.x + wdX * 13.5 * delta;
        const candZ = this.dronePos.z + wdZ * 13.5 * delta;
        const distFromPlayer = Math.hypot(candX - this.playerPos.x, candZ - this.playerPos.z);
        if (distFromPlayer <= 38) {
          this.dronePos.x = candX;
          this.dronePos.z = candZ;
        }
        this.droneYaw = dampAngle(this.droneYaw, Math.atan2(wdX, wdZ), 10, delta);
      }
      if (this.keys['Space']) this.dronePos.y += 6.5 * delta;
      if (this.keys['KeyZ'] || this.keys['ControlLeft']) this.dronePos.y -= 6.5 * delta;
      const minDroneY =
        Math.max(
          groundHeightAt(this.dronePos.x, this.dronePos.z),
          getWaterLevelAt(this.dronePos.x, this.dronePos.z, this.coastalTideOffset),
        ) + 1.4;
      this.dronePos.y = THREE.MathUtils.clamp(this.dronePos.y, minDroneY, minDroneY + 18);

      this.ecoDrone.root.position.set(
        this.dronePos.x,
        this.dronePos.y + Math.sin(elapsed * 4.5) * 0.08,
        this.dronePos.z,
      );
      this.ecoDrone.root.rotation.y = this.droneYaw;
      for (const rotor of this.ecoDrone.rotors) {
        rotor.rotation.y += delta * 36;
      }
      this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, 8, 8, delta);
      return;
    }

    const sprinting =
      !this.isCrouching && Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualSprint);
    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, this.isCrouching && !this.isSwimming ? 1 : 0, 10, delta);

    const preWater = getWaterInfoAt(
      this.playerPos.x,
      this.playerPos.z,
      elapsed,
      this.playerPos.y,
      this.coastalTideOffset,
    );
    const swimThreshold = this.isSwimming ? 1.04 : 1.22;
    const preDeep = preWater.waterDepth >= swimThreshold;
    const preShallow = preWater.waterDepth > 0.05 && !preDeep;
    const hasDivingSuit = this.hasUnlockedTool('diving_suit');

    let speed = this.isCrouching ? 3.8 : sprinting ? 12.2 : 7.4;
    if (preDeep) {
      const diveMult = hasDivingSuit ? 1.42 : 1.0;
      speed = (sprinting ? 7.8 : 5.1) * diveMult;
    } else if (preShallow) {
      const wadeRatio = THREE.MathUtils.clamp((preWater.waterDepth - 0.05) / 1.15, 0, 1);
      speed *= 1 - (hasDivingSuit ? 0.24 : 0.42) * wadeRatio;
    }

    const targetNoise = !moving
      ? 0
      : this.isCrouching
        ? 12
        : sprinting
          ? preDeep
            ? 62
            : 88
          : preShallow
            ? 46
            : 34;
    this.noiseLevel = THREE.MathUtils.damp(this.noiseLevel, targetNoise, 8, delta);

    const curBiome = getBiomeAt(this.playerPos.x, this.playerPos.z);
    if (moving && sprinting && !this.isCrouching) {
      this.biomeDisturbance[curBiome] = Math.min(100, this.biomeDisturbance[curBiome] + delta * 14);
    } else {
      for (const bKey of Object.keys(this.biomeDisturbance) as BiomeId[]) {
        this.biomeDisturbance[bKey] = Math.max(0, this.biomeDisturbance[bKey] - delta * (bKey === curBiome && this.isCrouching ? 10 : 5.5));
      }
    }

    if (moving) {
      inputX /= Math.max(1, inputLen);
      inputZ /= Math.max(1, inputLen);

      const sinY = Math.sin(this.camYaw);
      const cosY = Math.cos(this.camYaw);
      const worldDirX = inputX * cosY + inputZ * sinY;
      const worldDirZ = -inputX * sinY + inputZ * cosY;

      let resolvedX = this.playerPos.x + worldDirX * speed * delta;
      let resolvedZ = this.playerPos.z + worldDirZ * speed * delta;

      const distFromOrigin = Math.hypot(resolvedX, resolvedZ);
      if (distFromOrigin > PLAYABLE_RADIUS - 2) {
        const clampRatio = (PLAYABLE_RADIUS - 2) / distFromOrigin;
        resolvedX *= clampRatio;
        resolvedZ *= clampRatio;
      }

      for (const obs of this.obstacles) {
        const minD = obs.r + 0.45;
        const dx = resolvedX - obs.x;
        if (dx > minD || dx < -minD) continue;
        const dz = resolvedZ - obs.z;
        if (dz > minD || dz < -minD) continue;
        const distSq = dx * dx + dz * dz;
        if (distSq < minD * minD && distSq > 0.000001) {
          const dist = Math.sqrt(distSq);
          resolvedX = obs.x + (dx / dist) * minD;
          resolvedZ = obs.z + (dz / dist) * minD;
        }
      }

      const vdx = resolvedX - VOLCANO_CENTER_X;
      const vdz = resolvedZ - VOLCANO_CENTER_Z;
      const vDist = Math.hypot(vdx, vdz);
      if (vDist < 7.4 && vDist > 0.001) {
        resolvedX = VOLCANO_CENTER_X + (vdx / vDist) * 7.4;
        resolvedZ = VOLCANO_CENTER_Z + (vdz / vDist) * 7.4;
        if (elapsed - this.lastCraterWarnTime > 5) {
          this.lastCraterWarnTime = elapsed;
          this.callbacks.onActionFeedback('Borde del cráter: mantente sobre la roca firme frente al magma.');
        }
      }

      this.playerPos.x = resolvedX;
      this.playerPos.z = resolvedZ;

      const targetYaw = Math.atan2(worldDirX, worldDirZ);
      let angleDiff = targetYaw - this.playerYaw;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      this.playerYaw += angleDiff * Math.min(1, (preDeep ? 7.5 : 12) * delta);

      if (preDeep) {
        this.swimPhase += delta * (sprinting ? 7.4 : 5.0);
        soundEngine.playWaterStroke(sprinting);
      } else {
        this.walkCycle += delta * (this.isCrouching ? 6.8 : sprinting ? 15 : 10);
        if (this.isGrounded) {
          if (preShallow) {
            soundEngine.playWaterStroke(false);
          } else {
            soundEngine.playFootstep(sprinting, this.isCrouching);
          }
        }
      }
    }

    const targetFov = this.binocularsActive ? 24 : sprinting && moving ? (preDeep ? 57 : 59) : 54;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 9, delta);
      this.camera.updateProjectionMatrix();
    }

    const water = getWaterInfoAt(
      this.playerPos.x,
      this.playerPos.z,
      elapsed,
      this.playerPos.y,
      this.coastalTideOffset,
    );
    const swimDepthThreshold = this.isSwimming ? 1.04 : 1.22;
    const inDeepWater = water.waterDepth >= swimDepthThreshold;
    const inShallowWater = water.waterDepth > 0.05 && !inDeepWater;
    const nowInWater = inShallowWater || inDeepWater;
    const rawWade = inShallowWater
      ? THREE.MathUtils.clamp((water.waterDepth - 0.05) / 1.15, 0, 1)
      : 0;

    // Smooth wading & swimming blend values
    this.moveBlend = THREE.MathUtils.damp(this.moveBlend, moving ? 1 : 0, 10, delta);
    this.sprintBlend = THREE.MathUtils.damp(this.sprintBlend, moving && sprinting ? 1 : 0, 8, delta);
    this.wadeBlend = THREE.MathUtils.damp(this.wadeBlend, rawWade, 7.5, delta);
    this.swimBlend = THREE.MathUtils.damp(this.swimBlend, inDeepWater ? 1 : 0, 6.5, delta);
    this.swimStrokeBlend = THREE.MathUtils.damp(
      this.swimStrokeBlend,
      inDeepWater && moving ? 1 : 0,
      5.5,
      delta,
    );

    const sw = this.swimBlend;
    const st = this.swimStrokeBlend;
    const tr = sw * (1 - st);
    const wd = this.wadeBlend * (1 - sw);

    // Water entry & exit splashes
    if (!this.isInWater && nowInWater && this.playerPos.y <= water.waterSurfaceY + 0.35) {
      const fallImpact = Math.min(1.2, Math.max(0.45, Math.abs(this.playerVelY) * 0.14 + 0.45));
      soundEngine.playSplash(fallImpact);
      this.spawnSplashParticles(
        this.playerPos.x,
        water.waterSurfaceY,
        this.playerPos.z,
        inDeepWater ? 22 : 12,
        fallImpact,
      );
      this.spawnRippleRing(this.playerPos.x, water.waterSurfaceY, this.playerPos.z);
      this.splashWaveRadius = 0.2;
    } else if (this.isInWater && !nowInWater) {
      soundEngine.playSplash(0.3);
      this.spawnSplashParticles(this.playerPos.x, water.waterSurfaceY, this.playerPos.z, 8, 0.55);
    }

    this.isInWater = nowInWater;
    this.isSwimming = inDeepWater;

    // Continuous wake droplets & surface ripples while swimming or wading
    if (nowInWater && this.playerPos.y <= water.waterSurfaceY + 0.2) {
      this.rippleTimer -= delta;
      if (this.rippleTimer <= 0) {
        this.rippleTimer = moving ? (inDeepWater ? 0.28 : 0.42) : 1.05;
        this.spawnRippleRing(this.playerPos.x, water.waterSurfaceY, this.playerPos.z);
      }

      if (moving) {
        this.wakeEmitTimer -= delta;
        if (this.wakeEmitTimer <= 0) {
          this.wakeEmitTimer = inDeepWater ? 0.08 : 0.18;
          this.spawnSplashParticles(
            this.playerPos.x + (Math.random() - 0.5) * 0.45,
            water.waterSurfaceY,
            this.playerPos.z + (Math.random() - 0.5) * 0.45,
            inDeepWater ? 3 : 2,
            inDeepWater ? 0.55 : 0.35,
          );
        }
      }
    }

    if (this.splashWaveRadius > 0) {
      this.splashWaveRadius += delta * 4.5;
      if (this.splashWaveRadius > 4.4) this.splashWaveRadius = 0;
    }

    // Buoyancy & ground vertical physics (shoulders at surface when treading, torso half-submerged when swimming)
    const treadRootY = Math.max(water.floorY + 0.02, water.waterSurfaceY - 1.44);
    const crawlRootY = Math.max(water.floorY + 0.22, water.waterSurfaceY - 0.34);
    const swimSurfaceRootY = THREE.MathUtils.lerp(treadRootY, crawlRootY, st);

    if (inDeepWater) {
      if (this.playerPos.y > swimSurfaceRootY + 0.18 && !this.isGrounded) {
        // Falling/diving from dock or cliff into water
        this.playerVelY -= 18.0 * delta;
        this.playerPos.y += this.playerVelY * delta;
        if (this.playerPos.y <= swimSurfaceRootY) {
          this.playerPos.y = swimSurfaceRootY;
          this.playerVelY = -1.6;
          this.isGrounded = true;
          soundEngine.playSplash(1.0);
          this.spawnSplashParticles(this.playerPos.x, water.waterSurfaceY, this.playerPos.z, 26, 1.15);
          this.splashWaveRadius = 0.25;
        }
      } else {
        // Smooth damped buoyancy bobbing with waves
        const targetY = swimSurfaceRootY + Math.sin(elapsed * 2.4) * 0.025 * (1 - st);
        const springForce = (targetY - this.playerPos.y) * 28.0 - this.playerVelY * 7.2;
        this.playerVelY += springForce * delta;
        this.playerPos.y += this.playerVelY * delta;
        this.isGrounded = true;
      }
    } else {
      const groundY = water.floorY;
      if (!this.isGrounded || this.playerPos.y > groundY + 0.02) {
        this.playerVelY -= 18.0 * delta;
        this.playerPos.y += this.playerVelY * delta;
        if (this.playerPos.y <= groundY) {
          this.playerPos.y = groundY;
          this.playerVelY = 0;
          this.isGrounded = true;
        }
      } else {
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, groundY, 16, delta);
      }
    }

    this.updateSplashAndRipples(delta);

    this.explorer.root.position.copy(this.playerPos);
    this.explorer.root.rotation.y = this.playerYaw;

    const m = this.moveBlend;
    const sp = this.sprintBlend;
    const airborne = !this.isGrounded && !inDeepWater ? 1 : 0;
    const airFactor = THREE.MathUtils.clamp((this.playerPos.y - water.floorY) * 0.45, 0, 1);

    // Contact shadow fades smoothly underwater or mid-air
    const shadowScale = 1 - airFactor * 0.35;
    this.explorer.contactShadow.scale.set(shadowScale, shadowScale, 1);
    if (this.explorer.contactShadow.material instanceof THREE.MeshBasicMaterial) {
      this.explorer.contactShadow.material.opacity =
        0.48 * (1 - airFactor * 0.55) * (1 - sw) * (1 - wd * 0.75);
    }

    // --- Articulated Kinematics: Blend seamlessly between Land/Crouch/Wade Gait, Treading Water & Submerged Freestyle Crawl ---
    const phase = this.walkCycle;
    const landWeight = 1 - sw;
    const cr = this.crouchBlend * landWeight;
    const hipAmp = (0.52 + 0.24 * sp + 0.1 * wd - 0.12 * cr) * m * landWeight;
    const armAmp = (0.44 + 0.28 * sp) * (1 - 0.35 * wd) * (1 - 0.4 * cr) * m * landWeight;

    // 1. Hips height, pitch (upright -> crouched stealth -> horizontal 1.36 rad when swimming forward)
    const idleBreath = Math.sin(elapsed * 2.1) * 0.01 * (1 - m) * landWeight;
    const hipBob = Math.cos(phase * 2) * (0.032 + 0.025 * sp) * m * landWeight;
    const landHipsY = 0.88 - 0.23 * cr + hipBob + idleBreath;
    const swimHipsY = 0.14 + Math.sin(this.swimPhase * 2) * 0.02;
    this.explorer.hips.position.y = THREE.MathUtils.lerp(landHipsY, swimHipsY, st);
    this.explorer.hips.position.x = -Math.cos(phase) * 0.026 * m * landWeight;

    const targetHipsPitch = tr * 0.12 + st * 1.36 + cr * 0.18;
    this.explorer.hips.rotation.x = THREE.MathUtils.damp(
      this.explorer.hips.rotation.x,
      targetHipsPitch,
      8.5,
      delta,
    );
    this.explorer.hips.rotation.y =
      Math.sin(phase) * (0.12 + 0.06 * sp) * m * landWeight + Math.sin(this.swimPhase) * 0.08 * st;
    this.explorer.hips.rotation.z =
      Math.cos(phase) * 0.048 * m * landWeight + Math.cos(this.swimPhase) * 0.12 * st;

    // 2. Spine lean & freestyle shoulder roll
    const targetTorsoX = (0.07 * m + 0.13 * sp + 0.1 * wd * m + airborne * 0.08 + 0.28 * cr) * landWeight - 0.08 * st;
    this.explorer.torso.rotation.x = THREE.MathUtils.damp(this.explorer.torso.rotation.x, targetTorsoX, 10, delta);
    this.explorer.torso.rotation.y =
      -Math.sin(phase) * (0.16 + 0.08 * sp) * m * landWeight - Math.cos(this.swimPhase) * 0.18 * st;
    this.explorer.torso.rotation.z =
      -Math.cos(phase) * 0.035 * m * landWeight + Math.sin(this.swimPhase) * 0.22 * st;

    // 3. Head lifted clearly above water when swimming, stabilized on land/wading/crouching
    const targetHeadX =
      (-this.explorer.torso.rotation.x * 0.65 + Math.sin(elapsed * 2.1 - 0.5) * 0.025 * (1 - m)) * landWeight -
      1.04 * st -
      0.1 * tr;
    const targetHeadY =
      (-this.explorer.torso.rotation.y * 0.65 + Math.sin(elapsed * 0.85) * 0.09 * (1 - m)) * landWeight +
      Math.sin(this.swimPhase * 0.5) * 0.12 * st;
    this.explorer.head.rotation.x = THREE.MathUtils.damp(this.explorer.head.rotation.x, targetHeadX, 10, delta);
    this.explorer.head.rotation.y = THREE.MathUtils.damp(this.explorer.head.rotation.y, targetHeadY, 10, delta);

    // 4. Articulated Legs (Land/Crouch/High-Step Wading stride vs Treading vs Swim flutter kick)
    const lSin = Math.sin(phase);
    const lCos = Math.cos(phase);
    const rSin = Math.sin(phase + Math.PI);
    const rCos = Math.cos(phase + Math.PI);

    const flutterL = Math.sin(this.swimPhase * 2.2);
    const flutterR = -flutterL;
    const treadSin = Math.sin(elapsed * 3.1);
    const treadCos = Math.cos(elapsed * 3.1);

    const landLeftHip = airborne ? -0.32 : -lSin * hipAmp - Math.max(0, lCos) * 0.22 * wd * m - 0.52 * cr;
    const landRightHip = airborne ? 0.14 : -rSin * hipAmp - Math.max(0, rCos) * 0.22 * wd * m - 0.52 * cr;
    const targetLeftHip = landLeftHip * landWeight + (-0.24 + treadSin * 0.34) * tr + flutterL * 0.3 * st;
    const targetRightHip = landRightHip * landWeight + (-0.24 - treadSin * 0.34) * tr + flutterR * 0.3 * st;

    const landLeftKnee = airborne
      ? 0.65
      : 0.86 * cr + (0.06 + Math.max(0, lCos) * (0.76 + 0.35 * sp + 0.32 * wd) + Math.max(0, -lCos) * 0.14) * m;
    const landRightKnee = airborne
      ? 0.42
      : 0.86 * cr + (0.06 + Math.max(0, rCos) * (0.76 + 0.35 * sp + 0.32 * wd) + Math.max(0, -rCos) * 0.14) * m;
    const targetLeftKnee =
      landLeftKnee * landWeight +
      (0.55 + treadCos * 0.32) * tr +
      (0.16 + Math.max(0, -flutterL) * 0.28) * st;
    const targetRightKnee =
      landRightKnee * landWeight +
      (0.55 - treadCos * 0.32) * tr +
      (0.16 + Math.max(0, -flutterR) * 0.28) * st;

    const landLeftFoot = airborne ? 0.25 : (-0.22 * lSin - 0.14 * lCos) * m - 0.28 * cr;
    const landRightFoot = airborne ? 0.2 : (-0.22 * rSin - 0.14 * rCos) * m - 0.28 * cr;
    const targetLeftFoot = landLeftFoot * landWeight + 0.25 * tr + 0.46 * st;
    const targetRightFoot = landRightFoot * landWeight + 0.25 * tr + 0.46 * st;

    this.explorer.leftLeg.rotation.x = THREE.MathUtils.damp(this.explorer.leftLeg.rotation.x, targetLeftHip, 14, delta);
    this.explorer.rightLeg.rotation.x = THREE.MathUtils.damp(this.explorer.rightLeg.rotation.x, targetRightHip, 14, delta);
    this.explorer.leftKnee.rotation.x = THREE.MathUtils.damp(this.explorer.leftKnee.rotation.x, targetLeftKnee, 14, delta);
    this.explorer.rightKnee.rotation.x = THREE.MathUtils.damp(this.explorer.rightKnee.rotation.x, targetRightKnee, 14, delta);
    this.explorer.leftFoot.rotation.x = THREE.MathUtils.damp(this.explorer.leftFoot.rotation.x, targetLeftFoot, 14, delta);
    this.explorer.rightFoot.rotation.x = THREE.MathUtils.damp(this.explorer.rightFoot.rotation.x, targetRightFoot, 14, delta);

    // 5. Articulated Arms (Land/Wade swing vs Treading scull vs 360° Freestyle Crawl stroke)
    const crawlL = this.swimPhase;
    const crawlR = this.swimPhase + Math.PI;
    const scanning = this.activeScanId !== null;

    const landLeftArmX = airborne ? -0.35 : lSin * armAmp - 0.22 * wd + Math.sin(elapsed * 2.1) * 0.02 * (1 - m);
    const landLeftArmZ = airborne ? -0.32 : -0.07 - 0.04 * sp - 0.24 * wd;
    const landLeftElbowX = airborne
      ? -0.45
      : -0.22 - 0.35 * wd - Math.max(0, -lSin) * 0.55 * m - 0.38 * sp;

    const treadLeftArmX = -0.58 + Math.sin(elapsed * 2.9) * 0.24;
    const treadLeftArmZ = -0.58 - Math.cos(elapsed * 2.9) * 0.28;
    const treadLeftElbowX = -0.78 + Math.sin(elapsed * 2.9) * 0.18;

    const swimLeftArmZ = -0.18 - Math.max(0, Math.sin(crawlL)) * 0.28;
    const swimLeftElbowX = -0.16 - Math.max(0, Math.sin(crawlL)) * 0.68;

    const targetLeftArmX = st > 0.35 ? crawlL : landLeftArmX * landWeight + treadLeftArmX * tr;
    const targetLeftArmZ = landLeftArmZ * landWeight + treadLeftArmZ * tr + swimLeftArmZ * st;
    const targetLeftElbowX = landLeftElbowX * landWeight + treadLeftElbowX * tr + swimLeftElbowX * st;

    const landRightArmX = airborne ? -0.35 : -lSin * armAmp - 0.22 * wd - Math.sin(elapsed * 2.1) * 0.02 * (1 - m);
    const landRightArmZ = airborne ? 0.32 : 0.07 + 0.04 * sp + 0.24 * wd;
    const landRightElbowX = airborne
      ? -0.45
      : -0.26 - 0.35 * wd - Math.max(0, lSin) * 0.52 * m - 0.36 * sp;

    const treadRightArmX = -0.58 - Math.sin(elapsed * 2.9) * 0.24;
    const treadRightArmZ = 0.58 + Math.cos(elapsed * 2.9) * 0.28;
    const treadRightElbowX = -0.78 - Math.sin(elapsed * 2.9) * 0.18;

    const swimRightArmZ = 0.18 + Math.max(0, Math.sin(crawlR)) * 0.28;
    const swimRightElbowX = -0.16 - Math.max(0, Math.sin(crawlR)) * 0.68;

    const targetRightArmX = scanning
      ? -0.48 - 0.72 * st
      : st > 0.35
        ? crawlR
        : landRightArmX * landWeight + treadRightArmX * tr;
    const targetRightArmZ = scanning
      ? 0.05
      : landRightArmZ * landWeight + treadRightArmZ * tr + swimRightArmZ * st;
    const targetRightElbowX = scanning
      ? -1.08
      : landRightElbowX * landWeight + treadRightElbowX * tr + swimRightElbowX * st;

    this.explorer.leftArm.rotation.x = dampAngle(this.explorer.leftArm.rotation.x, targetLeftArmX, 14, delta);
    this.explorer.leftArm.rotation.z = THREE.MathUtils.damp(this.explorer.leftArm.rotation.z, targetLeftArmZ, 12, delta);
    this.explorer.leftElbow.rotation.x = THREE.MathUtils.damp(this.explorer.leftElbow.rotation.x, targetLeftElbowX, 14, delta);

    this.explorer.rightArm.rotation.x = dampAngle(this.explorer.rightArm.rotation.x, targetRightArmX, 14, delta);
    this.explorer.rightArm.rotation.z = THREE.MathUtils.damp(this.explorer.rightArm.rotation.z, targetRightArmZ, 12, delta);
    this.explorer.rightElbow.rotation.x = THREE.MathUtils.damp(this.explorer.rightElbow.rotation.x, targetRightElbowX, 14, delta);
  }

  private updateSpeciesAndProps(delta: number, elapsed: number) {
    // Wind shifts gently over time
    this.windAngleRad = 0.65 + Math.sin(elapsed * 0.055) * 0.85;
    this.windStrength = 0.55 + Math.sin(elapsed * 0.12) * 0.25;
    const windDirX = Math.cos(this.windAngleRad);
    const windDirZ = Math.sin(this.windAngleRad);
    let anyScentExposed = false;
    let highestAlertName: string | null = null;
    let highestAlertVal = 0.42;

    // Camera trap periodic capture check
    this.trapCheckTimer -= delta;
    if (this.trapCheckTimer <= 0) {
      this.trapCheckTimer = 1.4;
      for (const trap of this.cameraTrapNodes) {
        for (const node of this.speciesNodes) {
          if (this.discoveredSet.has(node.def.id)) continue;
          const dist = Math.hypot(node.group.position.x - trap.state.x, node.group.position.z - trap.state.z);
          if (dist < 14 && !this.getSpeciesBlockedReason(node)) {
            this.discoveredSet.add(node.def.id);
            trap.state.capturedSpeciesIds.push(node.def.id);
            this.cameraTrapsDirty = true;
            if (node.ring.material instanceof THREE.MeshBasicMaterial) {
              node.ring.material.color.setHex(0x34d399);
              node.ring.material.opacity = 0.25;
            }
            soundEngine.playCameraShutter();
            this.callbacks.onSpeciesDiscovered(node.def);
            this.callbacks.onActionFeedback(`Cámara trampa capturó: ${node.def.name}`);
            this.evaluateMissions(false);
            this.emitSnapshot(true);
            break;
          }
        }
      }
    }

    for (const node of this.speciesNodes) {
      const t = elapsed + node.phase;
      const rig = node.locomotion;
      const blockedReason = this.getSpeciesBlockedReason(node);
      const isInactive = blockedReason !== null && !this.discoveredSet.has(node.def.id);
      const targetScale = isInactive ? 0.38 : 1.0;
      const curScale = node.group.scale.x;
      if (Math.abs(curScale - targetScale) > 0.01) {
        const nextScale = THREE.MathUtils.damp(curScale, targetScale, 6, delta);
        node.group.scale.setScalar(nextScale);
      }

      // Stealth, wind-scent & skittish flee logic
      const toAnimalX = node.group.position.x - this.playerPos.x;
      const toAnimalZ = node.group.position.z - this.playerPos.z;
      const distPlayer = Math.hypot(toAnimalX, toAnimalZ);

      if (node.def.behavior === 'esquiva' && !isInactive) {
        const dotWind =
          distPlayer > 0.1
            ? (toAnimalX / distPlayer) * windDirX + (toAnimalZ / distPlayer) * windDirZ
            : 0;
        const upwindOfAnimal = dotWind > 0.35 && distPlayer < 19;
        if (upwindOfAnimal && distPlayer < 17) anyScentExposed = true;

        const detectRange =
          (this.noiseLevel > 55 ? 16 : this.isCrouching ? 4.4 : 9.6) + (upwindOfAnimal ? 4.5 : 0);
        if (distPlayer < detectRange && !this.binocularsActive && !this.droneActive) {
          const alertRate = this.noiseLevel > 55 ? 1.1 : this.isCrouching ? 0.18 : 0.45;
          node.alertLevel = Math.min(1, node.alertLevel + delta * alertRate);
        } else {
          node.alertLevel = Math.max(0, node.alertLevel - delta * 0.32);
        }

        if (node.alertLevel > highestAlertVal) {
          highestAlertVal = node.alertLevel;
          highestAlertName = node.def.name;
        }

        if (node.alertLevel > 0.72 && distPlayer > 0.1) {
          const awayX = toAnimalX / distPlayer;
          const awayZ = toAnimalZ / distPlayer;
          node.fleeOffsetX = THREE.MathUtils.clamp(node.fleeOffsetX + awayX * delta * 3.8, -8, 8);
          node.fleeOffsetZ = THREE.MathUtils.clamp(node.fleeOffsetZ + awayZ * delta * 3.8, -8, 8);
        } else {
          node.fleeOffsetX = THREE.MathUtils.damp(node.fleeOffsetX, 0, 1.2, delta);
          node.fleeOffsetZ = THREE.MathUtils.damp(node.fleeOffsetZ, 0, 1.2, delta);
        }
      } else {
        node.alertLevel = 0;
      }

      // Ambient wildlife calls when player is within hearing distance
      if (node.def.callFrequencyHz && !isInactive && distPlayer < 20 && elapsed - node.lastCallTime > 11) {
        node.lastCallTime = elapsed + (node.phase % 5);
        soundEngine.playAnimalCall(node.def.id, 0.032);
      }

      if (node.def.patrolRadius && node.def.patrolSpeed) {
        const prevX = node.group.position.x;
        const prevZ = node.group.position.z;
        let nx = prevX;
        let nz = prevZ;
        let ny = node.group.position.y;
        let moveIntensity = 0;

        if (rig?.kind === 'hop') {
          // Discrete frog hopping cycle: rest -> crouch -> parabolic leap -> landing squash
          const prevCycle = node.hopCycle;
          node.hopCycle = (node.hopCycle + delta * 0.54) % 1.0;

          if (prevCycle > node.hopCycle) {
            // Cycle wrapped -> set up next hop segment along patrol path
            node.hopStartX = prevX;
            node.hopStartZ = prevZ;
            node.patrolAngle += node.def.patrolSpeed * 1.15;
            node.hopEndX = node.basePos.x + Math.cos(node.patrolAngle) * node.def.patrolRadius;
            node.hopEndZ = node.basePos.z + Math.sin(node.patrolAngle * 0.8) * node.def.patrolRadius * 0.7;
            node.hopLandedSplash = false;
          } else if (node.hopStartX === node.hopEndX && node.hopStartZ === node.hopEndZ) {
            node.patrolAngle += node.def.patrolSpeed * 1.15;
            node.hopStartX = prevX;
            node.hopStartZ = prevZ;
            node.hopEndX = node.basePos.x + Math.cos(node.patrolAngle) * node.def.patrolRadius;
            node.hopEndZ = node.basePos.z + Math.sin(node.patrolAngle * 0.8) * node.def.patrolRadius * 0.7;
          }

          let hopArc = 0;
          let crouchOffset = 0;
          let hopPitch = 0;
          let legExtend = 0;

          if (node.hopCycle < 0.48) {
            // Resting alert on bank/shallows
            nx = node.hopStartX;
            nz = node.hopStartZ;
          } else if (node.hopCycle < 0.58) {
            // Crouch anticipation before launch
            const prep = (node.hopCycle - 0.48) / 0.1;
            nx = node.hopStartX;
            nz = node.hopStartZ;
            crouchOffset = -0.03 * Math.sin(prep * Math.PI);
            hopPitch = 0.16 * prep;
          } else if (node.hopCycle < 0.92) {
            // Parabolic mid-air frog leap
            const u = (node.hopCycle - 0.58) / 0.34;
            const smoothU = u * u * (3 - 2 * u);
            nx = THREE.MathUtils.lerp(node.hopStartX, node.hopEndX, smoothU);
            nz = THREE.MathUtils.lerp(node.hopStartZ, node.hopEndZ, smoothU);
            hopArc = 4 * 0.4 * u * (1 - u);
            hopPitch = THREE.MathUtils.lerp(-0.34, 0.32, u);
            legExtend = Math.sin(u * Math.PI);
            moveIntensity = 1;
          } else {
            // Landing squash & settle
            const land = (node.hopCycle - 0.92) / 0.08;
            nx = node.hopEndX;
            nz = node.hopEndZ;
            crouchOffset = -0.025 * Math.sin(land * Math.PI);
            hopPitch = 0.12 * (1 - land);
            if (!node.hopLandedSplash) {
              node.hopLandedSplash = true;
              const landTerrain = groundHeightAt(nx, nz);
              if (landTerrain < WATER_LEVEL + 0.05) {
                this.spawnRippleRing(nx, WATER_LEVEL, nz);
                this.spawnSplashParticles(nx, WATER_LEVEL + 0.02, nz, 5, 0.42);
              }
            }
          }

          const terrainH = groundHeightAt(nx, nz);
          ny = Math.max(terrainH, WATER_LEVEL - 0.12);

          const dirX = node.hopEndX - node.hopStartX;
          const dirZ = node.hopEndZ - node.hopStartZ;
          if (Math.hypot(dirX, dirZ) > 0.001) {
            node.heading = dampAngle(node.heading, Math.atan2(dirX, dirZ), 10, delta);
            node.group.rotation.y = node.heading;
          }

          rig.bodyRig.position.y = crouchOffset + hopArc;
          rig.bodyRig.rotation.x = THREE.MathUtils.damp(rig.bodyRig.rotation.x, hopPitch, 14, delta);

          // Folded vs extended hind/fore legs during leap
          for (const leg of rig.legs) {
            if (leg.isFront) {
              leg.hip.rotation.x = -0.68 * legExtend;
            } else {
              leg.hip.rotation.x = 1.2 * legExtend;
              if (leg.knee) {
                leg.knee.rotation.x = -1.25 * legExtend;
              }
            }
          }
          if (rig.headPivot) {
            // Throat pouch breathing while perched
            const breath = 1 + Math.sin(t * 5.2) * 0.12 * (1 - moveIntensity);
            rig.headPivot.scale.set(breath, breath, breath);
          }
          if (rig.contactShadow) {
            const submerged = terrainH < WATER_LEVEL - 0.04;
            const s = Math.max(0.45, 1 - hopArc * 0.85);
            rig.contactShadow.scale.set(s, s, 1);
            if (rig.contactShadow.material instanceof THREE.MeshBasicMaterial) {
              rig.contactShadow.material.opacity = submerged ? 0 : 0.38 * Math.max(0.2, 1 - hopArc * 1.4);
            }
          }
        } else {
          // Natural speed variation (stalking steps, brief forage/basking pauses, brisk trots)
          let pace = 1.0;
          if (rig?.kind === 'wader') {
            pace = 0.2 + 0.8 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.35), 1.6);
          } else if (rig?.kind === 'reptile') {
            pace = 0.12 + 0.88 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.15), 2.2);
          } else if (rig?.kind === 'crab') {
            pace = Math.pow(Math.max(0, Math.sin(t * 1.65)), 0.65);
          } else if (node.def.id === 'venado_cola_blanca') {
            pace = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.72), 1.4);
          } else if (node.def.id === 'zorro_rojo') {
            pace = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(t * 0.9), 1.2);
          }

          node.patrolAngle += delta * node.def.patrolSpeed * pace * (node.alertLevel > 0.72 ? 1.65 : 1.0);
          nx = node.basePos.x + Math.cos(node.patrolAngle) * node.def.patrolRadius + node.fleeOffsetX;
          nz = node.basePos.z + Math.sin(node.patrolAngle * 0.8) * node.def.patrolRadius * 0.7 + node.fleeOffsetZ;

          const terrainH = groundHeightAt(nx, nz);
          const localWaterY = getWaterLevelAt(nx, nz, this.coastalTideOffset);
          if (rig?.kind === 'wader') {
            ny = Math.max(terrainH, localWaterY - 0.34);
          } else if (node.def.id === 'ajolote_manantial') {
            ny = Math.max(terrainH, 0.08);
          } else if (node.def.id === 'cangrejo_violinista' || node.def.id === 'estrella_mar') {
            ny = terrainH;
          } else {
            ny =
              Math.max(terrainH, localWaterY) +
              (node.def.yOffset ?? 0) +
              (node.def.id === 'mariposa_monarca' || node.def.id === 'colibri_esmeralda'
                ? Math.sin(t * 2.8) * 0.42
                : 0);
          }

          const dx = nx - prevX;
          const dz = nz - prevZ;
          const distMoved = Math.hypot(dx, dz);
          const actualSpeed = delta > 0.0001 ? distMoved / delta : 0;
          moveIntensity = THREE.MathUtils.clamp(actualSpeed / (node.def.patrolRadius * node.def.patrolSpeed * 0.85), 0, 1);

          if (distMoved > 0.0005) {
            const travelYaw = Math.atan2(dx, dz);
            const desiredHeading = rig?.kind === 'crab' ? travelYaw + Math.PI * 0.46 : travelYaw;
            node.heading = dampAngle(node.heading, desiredHeading, 10, delta);
            node.group.rotation.y = node.heading;
          }

          // Animate articulated rig synced strictly to distance moved so feet never skate (skip fine joints when far)
          if (rig && distPlayer < 52) {
            if (rig.kind === 'quadruped') {
              const isDeer = node.def.id === 'venado_cola_blanca';
              node.walkPhase += distMoved * (isDeer ? 3.9 : 5.6);
              const hipAmp = isDeer ? 0.46 : 0.56;
              const kneeAmp = isDeer ? 0.68 : 0.76;

              for (const leg of rig.legs) {
                const diagOffset = (leg.isFront ?? true) === (leg.side === -1) ? 0 : Math.PI;
                const legPhase = node.walkPhase + diagOffset;
                const targetHipX = -Math.sin(legPhase) * hipAmp * moveIntensity;
                const targetKneeX = Math.max(0, Math.cos(legPhase)) * kneeAmp * moveIntensity;
                leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, targetHipX, 16, delta);
                if (leg.knee) {
                  leg.knee.rotation.x = THREE.MathUtils.damp(leg.knee.rotation.x, targetKneeX, 16, delta);
                }
              }

              // Subtle stride bounce & spine sway
              rig.bodyRig.position.y = Math.abs(Math.sin(node.walkPhase)) * (isDeer ? 0.032 : 0.028) * moveIntensity;
              rig.bodyRig.rotation.y = Math.cos(node.walkPhase) * 0.035 * moveIntensity;

              if (rig.headPivot) {
                const grazeDip = isDeer ? (1 - moveIntensity) * 0.24 * Math.max(0, Math.sin(t * 1.1)) : 0;
                const walkBob = -Math.abs(Math.sin(node.walkPhase)) * 0.08 * moveIntensity;
                rig.headPivot.rotation.x = THREE.MathUtils.damp(rig.headPivot.rotation.x, walkBob + grazeDip, 8, delta);
                rig.headPivot.rotation.y = Math.sin(t * 1.15) * 0.12 * (1 - moveIntensity * 0.6);
              }
              if (rig.tailPivot) {
                rig.tailPivot.rotation.y =
                  Math.sin(node.walkPhase) * 0.24 * moveIntensity + Math.sin(t * 4.0) * 0.14;
              }
            } else if (rig.kind === 'wader') {
              node.walkPhase += distMoved * 4.4;
              for (const leg of rig.legs) {
                const legPhase = node.walkPhase + (leg.side === -1 ? 0 : Math.PI);
                const targetHipX = -Math.sin(legPhase) * 0.42 * moveIntensity;
                // Heron ankle bends sharply backward as leg lifts forward through shallow water
                const targetKneeX = Math.max(0, Math.cos(legPhase)) * 0.72 * moveIntensity;
                leg.hip.rotation.x = THREE.MathUtils.damp(leg.hip.rotation.x, targetHipX, 14, delta);
                if (leg.knee) {
                  leg.knee.rotation.x = THREE.MathUtils.damp(leg.knee.rotation.x, targetKneeX, 14, delta);
                }
              }
              rig.bodyRig.position.y = Math.sin(node.walkPhase * 2) * 0.02 * moveIntensity;
              if (rig.headPivot) {
                // Classic heron stalking neck thrust + scan look
                rig.headPivot.rotation.x = Math.sin(node.walkPhase * 2) * 0.18 * moveIntensity;
                rig.headPivot.rotation.y = Math.sin(t * 0.95) * 0.36;
              }
              // Gentle water ripples when heron wades in the lagoon
              const localWaderWater = getWaterLevelAt(nx, nz, this.coastalTideOffset);
              const submerged = terrainH < localWaderWater - 0.04;
              if (rig.contactShadow && rig.contactShadow.material instanceof THREE.MeshBasicMaterial) {
                rig.contactShadow.material.opacity = submerged ? 0 : 0.36;
              }
              if (submerged) {
                node.rippleTimer -= delta * (0.4 + moveIntensity * 1.4);
                if (node.rippleTimer <= 0) {
                  node.rippleTimer = 0.85;
                  this.spawnRippleRing(nx, localWaderWater, nz);
                }
              }
            } else if (rig.kind === 'reptile') {
              node.walkPhase += distMoved * 8.6;
              for (const leg of rig.legs) {
                const diagOffset = (leg.isFront ?? true) === (leg.side === -1) ? 0 : Math.PI;
                const legPhase = node.walkPhase + diagOffset;
                const targetYaw = leg.side * Math.sin(legPhase) * 0.46 * moveIntensity;
                const targetLift = leg.side * Math.max(0, Math.cos(legPhase)) * 0.36 * moveIntensity;
                leg.hip.rotation.y = THREE.MathUtils.damp(leg.hip.rotation.y, targetYaw, 18, delta);
                leg.hip.rotation.z = THREE.MathUtils.damp(leg.hip.rotation.z, targetLift, 18, delta);
              }
              // S-wave lateral spine & tail undulation
              rig.bodyRig.rotation.y = Math.sin(node.walkPhase) * 0.09 * moveIntensity;
              rig.bodyRig.position.y = Math.abs(Math.sin(node.walkPhase)) * 0.012 * moveIntensity;
              if (rig.headPivot) {
                rig.headPivot.rotation.y = -Math.sin(node.walkPhase) * 0.1 * moveIntensity + Math.sin(t * 1.3) * 0.12;
              }
              if (rig.tailPivot) {
                rig.tailPivot.rotation.y =
                  -Math.sin(node.walkPhase - 0.7) * 0.32 * moveIntensity + Math.sin(t * 2.5) * 0.08;
              }
            } else if (rig.kind === 'crab') {
              node.walkPhase += distMoved * 14.5;
              for (let idx = 0; idx < rig.legs.length; idx++) {
                const leg = rig.legs[idx];
                const legPhase = node.walkPhase + idx * 1.55;
                const targetLift = leg.side * Math.max(0, Math.sin(legPhase)) * 0.28 * moveIntensity;
                const targetSweep = (leg.baseRotY ?? 0) + Math.cos(legPhase) * 0.22 * moveIntensity;
                leg.hip.rotation.z = THREE.MathUtils.damp(leg.hip.rotation.z, targetLift, 20, delta);
                leg.hip.rotation.y = THREE.MathUtils.damp(leg.hip.rotation.y, targetSweep, 20, delta);
              }
              rig.bodyRig.position.y = Math.abs(Math.sin(node.walkPhase * 2)) * 0.014 * moveIntensity;
              if (rig.clawPivot) {
                rig.clawPivot.rotation.z = Math.sin(t * 4.5) * 0.34;
              }
            } else if (rig.kind === 'butterfly') {
              const flap = Math.sin(elapsed * 14 + node.phase) * 0.74;
              if (rig.wingLeft) rig.wingLeft.rotation.z = -flap;
              if (rig.wingRight) rig.wingRight.rotation.z = flap;
              rig.bodyRig.position.y = Math.sin(elapsed * 14 + node.phase + Math.PI * 0.35) * 0.05;
              rig.bodyRig.rotation.z = Math.sin(t * 1.8) * 0.16;
            }
          }
        }

        // Align grounded animals with local terrain slope so paws/claws stay flush on hillsides (skip when far)
        if (rig && distPlayer < 52 && rig.kind !== 'butterfly' && rig.kind !== 'wader' && rig.kind !== 'hop') {
          const sinH = Math.sin(node.heading);
          const cosH = Math.cos(node.heading);
          const probe = 0.36;
          const hF = groundHeightAt(nx + sinH * probe, nz + cosH * probe);
          const hB = groundHeightAt(nx - sinH * probe, nz - cosH * probe);
          const hL = groundHeightAt(nx + cosH * 0.25, nz - sinH * 0.25);
          const hR = groundHeightAt(nx - cosH * 0.25, nz + sinH * 0.25);

          const targetPitch = THREE.MathUtils.clamp(-Math.atan2(hF - hB, probe * 2), -0.45, 0.45);
          const targetRoll = THREE.MathUtils.clamp(Math.atan2(hL - hR, 0.5), -0.38, 0.38);
          node.pitch = THREE.MathUtils.damp(node.pitch, targetPitch, 8, delta);
          node.roll = THREE.MathUtils.damp(node.roll, targetRoll, 8, delta);
          rig.bodyRig.rotation.x = node.pitch;
          rig.bodyRig.rotation.z = node.roll;
        }

        node.group.position.set(nx, ny, nz);
        node.ring.position.y =
          -(node.def.yOffset ?? 0) +
          0.08 -
          (node.def.id === 'mariposa_monarca' || node.def.id === 'colibri_esmeralda'
            ? Math.sin(t * 2.8) * 0.42
            : 0);
      } else if (distPlayer < 52) {
        // Stationary species subtle ambient life
        const part = node.animatedPart;
        if (part) {
          if (
            node.def.id === 'buho_nival' ||
            node.def.id === 'pelicano_costero' ||
            node.def.id === 'halcon_crater'
          ) {
            part.rotation.y = Math.sin(t * 0.85) * 0.42;
          } else {
            part.rotation.z = Math.sin(t * 1.4) * 0.05;
          }
        }
      }

      if (!this.discoveredSet.has(node.def.id)) {
        const s = 1 + Math.sin(elapsed * 3.0 + node.phase) * 0.08;
        node.ring.scale.set(s, s, 1);
      } else {
        node.ring.scale.set(1, 1, 1);
      }
    }

    this.scentExposed = anyScentExposed;
    this.alertedSpeciesName = highestAlertName;

    for (const cNode of this.clueNodes) {
      const wave = cNode.clueWave;
      if (wave) {
        const sc = 0.8 + ((elapsed * 1.6) % 1) * 0.8;
        wave.scale.set(sc, sc, 1);
      }
    }

    for (const sNode of this.sampleNodes) {
      if (sNode.group.visible) {
        const orb = sNode.sampleOrb;
        if (orb) {
          orb.position.y = 0.44 + Math.sin(elapsed * 2.6 + sNode.def.position[0]) * 0.05;
          orb.rotation.y = elapsed * 1.1;
        }
      }
    }

    for (const node of this.interactableNodes) {
      if (node.def.kind === 'sapling_plot' && this.completedInteractables.has(node.def.id)) {
        const sapling = node.grownSapling;
        if (sapling && node.saplingScale < 0.999) {
          node.saplingScale = THREE.MathUtils.damp(node.saplingScale, 1.0, 5.5, delta);
          sapling.scale.setScalar(node.saplingScale);
        }
      } else if (node.def.kind === 'ghost_net' && node.group.visible) {
        node.group.position.y = getCoastalObjectY(
          'ghost_net',
          node.def.position[0],
          node.def.position[1],
          elapsed,
          this.coastalTideOffset,
        );
      } else if (node.def.kind === 'debris' && node.group.visible) {
        node.group.position.y = node.baseY + Math.sin(elapsed * 2.0 + node.def.position[0]) * 0.04;
      } else if (node.def.kind === 'geothermal_vent' && this.completedInteractables.has(node.def.id)) {
        const steam = node.ventSteam;
        if (steam) {
          steam.scale.y = 0.85 + Math.sin(elapsed * 4.2 + node.def.position[0]) * 0.2;
        }
      }
    }
  }

  private updateAtmosphere(delta: number, elapsed: number) {
    const eventStep = this.eventScheduler.advance(delta);
    this.activeEventSnapshot = eventStep.snapshot;
    if (eventStep.weatherEffect) {
      this.applyWeather(
        eventStep.weatherEffect.weather,
        eventStep.weatherEffect.postRainTimerSec,
      );
    }
    if (eventStep.phaseChangedTo && eventStep.snapshot) {
      const ev = eventStep.snapshot;
      if (eventStep.phaseChangedTo === 'aviso') {
        this.callbacks.onActionFeedback(`Fenómeno próximo: ${ev.title} (${ev.hint})`);
      } else if (eventStep.phaseChangedTo === 'activo') {
        this.callbacks.onActionFeedback(`¡${ev.title} en curso! ${ev.hint}`);
        if (ev.id === 'tormenta_bioluminiscente') {
          soundEngine.playStormThunder();
        } else if (ev.id === 'pulso_volcanico') {
          soundEngine.playVolcanoRumble();
        }
      } else if (eventStep.phaseChangedTo === 'post_evento') {
        this.callbacks.onActionFeedback(`${ev.title}: ventana ecológica activa`);
      }
    }

    this.coastalTideOffset = this.eventScheduler.getCoastalTideOffset(elapsed);
    this.coastWaterMesh.position.y = WATER_LEVEL + this.coastalTideOffset;

    if (this.autoCycle) {
      this.cycleTimer += delta;
      if (this.cycleTimer >= 42) {
        this.cycleTimer = 0;
        const order: TimeOfDay[] = ['amanecer', 'mediodia', 'atardecer', 'crepusculo'];
        const nextIdx = (order.indexOf(this.timeOfDay) + 1) % order.length;
        this.timeOfDay = order[nextIdx];
      }
      if (!this.eventScheduler.shouldPauseAutoWeatherTimer()) {
        this.weatherTimer += delta;
        if (this.weatherTimer >= 58) {
          this.weatherTimer = 0;
          const weathers: WeatherType[] = ['despejado', 'lluvia', 'niebla'];
          const nextW = weathers[(weathers.indexOf(this.weather) + 1) % weathers.length];
          this.applyWeather(nextW);
        }
      }
    }

    if (this.weather !== 'lluvia' && this.postRainTimer > 0) {
      this.postRainTimer = Math.max(0, this.postRainTimer - delta);
    }

    const preset = TIME_PRESETS[this.timeOfDay];
    const isNight = this.timeOfDay === 'crepusculo';
    const isRain = this.weather === 'lluvia';
    const isFog = this.weather === 'niebla';
    const targetFogDensity = isFog ? preset.fogDensity * 2.35 : isRain ? preset.fogDensity * 1.45 : preset.fogDensity;
    const targetSunMult = isRain ? 0.62 : isFog ? 0.72 : 1.0;
    const targetSunReflection = isNight ? 0.0 : isRain ? 0.3 : isFog ? 0.4 : 1.0;

    // Sky dome shader smooth transitions
    _targetColorA.setHex(preset.zenithColor);
    if (isRain) _targetColorA.multiplyScalar(0.65);
    this.skyMat.uniforms.uZenithColor.value.lerp(_targetColorA, Math.min(1, delta * 2.5));
    _targetColorB.setHex(preset.horizonColor);
    if (isRain) _targetColorB.lerp(_rainSkyColor, 0.45);
    if (isFog) _targetColorB.lerp(_fogSkyColor, 0.38);
    this.skyMat.uniforms.uHorizonColor.value.lerp(_targetColorB, Math.min(1, delta * 2.5));
    _targetColorA.setHex(preset.sunColor);
    this.skyMat.uniforms.uSunColor.value.lerp(_targetColorA, Math.min(1, delta * 2.5));
    _vec3A.set(...preset.sunPos).normalize();
    this.skyMat.uniforms.uSunDir.value.lerp(_vec3A, Math.min(1, delta * 2.5));
    this.skyMat.uniforms.uSunDiscIntensity.value = THREE.MathUtils.damp(
      this.skyMat.uniforms.uSunDiscIntensity.value,
      isNight || isRain || isFog ? 0.0 : 1.0,
      2.5,
      delta,
    );
    this.skyMat.uniforms.uStarIntensity.value = THREE.MathUtils.damp(
      this.skyMat.uniforms.uStarIntensity.value,
      isRain || isFog ? 0 : preset.starIntensity,
      2.5,
      delta,
    );
    this.skyMat.uniforms.uTime.value = elapsed;
    this.skyDome.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.scene.environmentIntensity = THREE.MathUtils.damp(
      this.scene.environmentIntensity,
      isNight ? 0.18 : 1.0,
      2.5,
      delta,
    );

    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_targetColorB, Math.min(1, delta * 2.5));
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      _targetColorB.setHex(preset.fogColor);
      if (isRain) _targetColorB.lerp(_rainFogColor, 0.45);
      if (isFog) _targetColorB.lerp(_fogFogColor, 0.4);
      this.scene.fog.color.lerp(_targetColorB, Math.min(1, delta * 2.5));
      this.scene.fog.density = THREE.MathUtils.damp(this.scene.fog.density, targetFogDensity, 2.5, delta);
    }

    let ventsCleared = 0;
    for (const item of MISSION_INTERACTABLES) {
      if (item.kind === 'geothermal_vent' && this.completedInteractables.has(item.id)) {
        ventsCleared++;
      }
    }
    const canonAcidVeilFactor = Math.max(0, 1 - ventsCleared / 3);
    const fxOut = this.environmentDirector.update({
      delta,
      elapsed,
      windAngleRad: this.windAngleRad,
      windStrength: this.windStrength,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      activeEvent: this.activeEventSnapshot,
      canonAcidVeilFactor,
      onBiomeBloomed: (bloomedBiome) => {
        soundEngine.playBiomeBloomChime();
        this.callbacks.onActionFeedback(
          `${BIOME_LABELS[bloomedBiome].name} floreciente: ecosistema en equilibrio`,
        );
      },
    });
    this.stormLightningBoost = fxOut.lightningIntensity;
    this.volcanoShakeX = fxOut.shakeOffsetX;
    this.volcanoShakeY = fxOut.shakeOffsetY;

    this.sunLight.color.lerp(_targetColorA, Math.min(1, delta * 2.5));
    this.sunLight.intensity =
      THREE.MathUtils.damp(
        this.sunLight.intensity,
        preset.sunIntensity * targetSunMult,
        3,
        delta,
      ) + this.stormLightningBoost * 1.4;

    this.sunLight.target.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.sunLight.position.set(
      this.playerPos.x + preset.sunPos[0] * 0.55,
      preset.sunPos[1],
      this.playerPos.z + preset.sunPos[2] * 0.55,
    );

    _targetColorA.setHex(preset.hemiSky);
    _targetColorB.setHex(preset.hemiGround);
    this.hemiLight.color.lerp(_targetColorA, Math.min(1, delta * 2.5));
    this.hemiLight.groundColor.lerp(_targetColorB, Math.min(1, delta * 2.5));
    this.hemiLight.intensity =
      THREE.MathUtils.damp(this.hemiLight.intensity, preset.hemiIntensity, 3, delta) +
      this.stormLightningBoost * 0.65;

    this.firefliesMat.opacity = THREE.MathUtils.damp(
      this.firefliesMat.opacity,
      isRain ? 0.05 : preset.fireflyOpacity,
      3,
      delta,
    );

    if (this.rainPoints && this.rainPoints.visible) {
      const posAttr = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const windPushX = Math.cos(this.windAngleRad) * this.windStrength * 5.5;
      const windPushZ = Math.sin(this.windAngleRad) * this.windStrength * 5.5;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += windPushX * delta;
        arr[i + 1] -= 22.0 * delta;
        arr[i + 2] += windPushZ * delta;
        if (arr[i + 1] < 0) {
          arr[i] = (Math.random() - 0.5) * 48;
          arr[i + 1] = 22 + Math.random() * 4;
          arr[i + 2] = (Math.random() - 0.5) * 48;
        }
      }
      posAttr.needsUpdate = true;
      this.rainPoints.position.set(this.playerPos.x, Math.max(0, this.playerPos.y - 2), this.playerPos.z);
    }

    // Update shader uniforms for animated water, player water wake, magma caldera, and ambient audio
    const waterWakeIntensity = this.isInWater
      ? THREE.MathUtils.clamp(0.32 + this.moveBlend * 0.72, 0, 1)
      : 0;
    this.environmentDirector.updateWaterMaterials({
      lagoonWaterMat: this.lagoonWaterMat,
      coastWaterMat: this.coastWaterMat,
      springMat: this.springMat,
      elapsed,
      delta,
      targetSunReflection,
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      waterWakeIntensity,
      splashWaveRadius: this.splashWaveRadius,
      wetlandCleaned: this.isWetlandCleaned(),
      wetlandProgress: this.biomeHealth.humedal.progress,
      costaProgress: this.biomeHealth.costa.progress,
    });

    if (this.magmaMat?.userData.shader) {
      this.magmaMat.userData.shader.uniforms.uTime.value = elapsed;
    }

    const distToVolcano = Math.hypot(
      this.playerPos.x - VOLCANO_CENTER_X,
      this.playerPos.z - VOLCANO_CENTER_Z,
    );
    if (this.volcanoPlume && this.volcanoPlumeVelocities && distToVolcano <= 95) {
      const plumeBoost =
        this.activeEventSnapshot?.id === 'pulso_volcanico' &&
        this.activeEventSnapshot.phase === 'activo'
          ? 1.55
          : 1.0;
      const posAttr = this.volcanoPlume.geometry.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const vels = this.volcanoPlumeVelocities;
      for (let i = 0; i < vels.length; i++) {
        arr[i * 3 + 1] += vels[i] * plumeBoost * delta;
        arr[i * 3] += Math.sin(elapsed * 0.8 + i) * 0.35 * delta;
        arr[i * 3 + 2] += Math.cos(elapsed * 0.7 + i) * 0.35 * delta;
        if (arr[i * 3 + 1] > 46) {
          const ang = ((i * 1.618) % 1) * Math.PI * 2;
          const rad = (i % 5) * 0.85;
          arr[i * 3] = VOLCANO_CENTER_X + Math.cos(ang) * rad;
          arr[i * 3 + 1] = 20.6 + (i % 3) * 0.6;
          arr[i * 3 + 2] = VOLCANO_CENTER_Z + Math.sin(ang) * rad;
        }
      }
      posAttr.needsUpdate = true;
    }

    soundEngine.setBiomeSoundscape(
      getBiomeAt(this.playerPos.x, this.playerPos.z),
      this.cachedEcosystemHealth,
      this.activeEventSnapshot,
    );

    this.cloudsGroup.rotation.y = elapsed * 0.004;
    this.fireflies.rotation.y = elapsed * 0.01;
  }

  private updateScanning(delta: number) {
    if (!this.activeScanId) return;

    const node = this.speciesNodes.find((n) => n.def.id === this.activeScanId);
    if (!node) {
      this.activeScanId = null;
      this.scanProgress = 0;
      this.explorer.scannerBeam.visible = false;
      return;
    }

    const refPos = this.droneActive ? this.dronePos : this.playerPos;
    const maxDist = this.binocularsActive ? 26.0 : this.droneActive ? 11.0 : 8.5;
    const dist = Math.hypot(
      node.group.position.x - refPos.x,
      node.group.position.z - refPos.z,
    );

    if (dist > maxDist) {
      this.activeScanId = null;
      this.scanProgress = 0;
      this.explorer.scannerBeam.visible = false;
      this.callbacks.onActionFeedback('Escaneo cancelado: mantente en rango del espécimen.');
      return;
    }

    this.scanProgress += delta / 0.72;
    const step = Math.floor(this.scanProgress * 4);
    if (step > this.lastScanTickStep && this.scanProgress < 1) {
      this.lastScanTickStep = step;
      soundEngine.playScanTick(this.scanProgress);
    }

    if (this.scanProgress >= 1) {
      this.discoveredSet.add(node.def.id);
      this.activeScanId = null;
      this.scanProgress = 0;
      this.explorer.scannerBeam.visible = false;

      if (node.ring.material instanceof THREE.MeshBasicMaterial) {
        node.ring.material.color.setHex(0x34d399);
        node.ring.material.opacity = 0.25;
      }

      if (this.trackedTarget && this.trackedTarget.label === node.def.name) {
        this.trackedTarget = null;
      }

      soundEngine.playDiscoveryChime();
      this.callbacks.onSpeciesDiscovered(node.def);
      this.evaluateMissions(false);
      this.emitSnapshot(true);
    }
  }

  private updateCamera(delta: number) {
    this.camDistance = THREE.MathUtils.damp(this.camDistance, this.targetCamDistance, 8, delta);

    const anchor = this.droneActive ? this.dronePos : this.playerPos;
    const horizDist = Math.cos(this.camPitch) * (this.droneActive ? 6.5 : this.camDistance);
    const vertDist = Math.sin(this.camPitch) * (this.droneActive ? 6.5 : this.camDistance);

    const lookHeight = this.droneActive
      ? 0.2
      : THREE.MathUtils.lerp(
          1.38 - this.crouchBlend * 0.36,
          THREE.MathUtils.lerp(1.54, 0.34, this.swimStrokeBlend),
          this.swimBlend,
        );

    _vec3A.set(
      anchor.x + Math.sin(this.camYaw) * horizDist,
      anchor.y + lookHeight + 0.12 + vertDist,
      anchor.z + Math.cos(this.camYaw) * horizDist,
    );

    const camFloor =
      Math.max(
        groundHeightAt(_vec3A.x, _vec3A.z),
        getWaterLevelAt(_vec3A.x, _vec3A.z, this.coastalTideOffset),
      ) + 0.75;
    if (_vec3A.y < camFloor) _vec3A.y = camFloor;

    _vec3B.set(anchor.x, anchor.y + lookHeight, anchor.z);

    const dampFactor = 1 - Math.exp(-12 * delta);
    this.currentCamPos.lerp(_vec3A, dampFactor);
    this.currentLookAt.lerp(_vec3B, dampFactor);

    this.camera.position.set(
      this.currentCamPos.x + this.volcanoShakeX,
      this.currentCamPos.y + this.volcanoShakeY,
      this.currentCamPos.z,
    );
    this.camera.lookAt(this.currentLookAt);

    if (this.campRoofMaterials.length > 0) {
      const insideCamp =
        !this.droneActive &&
        Math.abs(this.playerPos.x) <= 3.45 &&
        Math.abs(this.playerPos.z + 2) <= 2.75;
      const targetOpacity = insideCamp ? 0.22 : 1.0;
      let roofFading = false;
      for (const mat of this.campRoofMaterials) {
        if (Math.abs(mat.opacity - targetOpacity) > 0.005) {
          mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 10, delta);
        }
        if (targetOpacity === 1 && mat.opacity >= 0.995) {
          mat.opacity = 1;
        }
        const shouldBeTransparent = mat.opacity < 0.999;
        if (shouldBeTransparent) roofFading = true;
        // Only enter the transparent render pass while the roof is actually
        // fading; opaque roofs keep depth writing and avoid sorting artifacts.
        if (mat.transparent !== shouldBeTransparent) {
          mat.transparent = shouldBeTransparent;
          mat.depthWrite = !shouldBeTransparent;
          mat.needsUpdate = true;
        }
      }
      for (const mesh of this.campRoofMeshes) {
        mesh.castShadow = !roofFading;
      }
    }
  }

  private syncProgressCaches() {
    let changed = false;
    if (this.cachedDiscoveredSpecies.length !== this.discoveredSet.size) {
      this.cachedDiscoveredSpecies = Array.from(this.discoveredSet);
      this.unlockedToolsDirty = true;
      changed = true;
    }
    if (this.cachedCompletedInteractables.length !== this.completedInteractables.size) {
      this.cachedCompletedInteractables = Array.from(this.completedInteractables);
      this.unlockedToolsDirty = true;
      changed = true;
    }
    if (this.cachedCompletedMissions.length !== this.completedMissions.size) {
      this.cachedCompletedMissions = Array.from(this.completedMissions);
      this.unlockedToolsDirty = true;
      changed = true;
    }
    if (this.cachedDiscoveredClues.length !== this.discoveredClues.size) {
      this.cachedDiscoveredClues = Array.from(this.discoveredClues);
      changed = true;
    }
    if (this.cachedCollectedSamples.length !== this.collectedSamples.size) {
      this.cachedCollectedSamples = Array.from(this.collectedSamples);
      changed = true;
    }
    if (this.cachedAnalyzedSamples.length !== this.analyzedSamples.size) {
      this.cachedAnalyzedSamples = Array.from(this.analyzedSamples);
      changed = true;
    }
    if (this.cachedCraftedRemedies.length !== this.craftedRemedies.size) {
      this.cachedCraftedRemedies = Array.from(this.craftedRemedies);
      changed = true;
    }
    if (this.cachedHealedAnimals.length !== this.healedAnimals.size) {
      this.cachedHealedAnimals = Array.from(this.healedAnimals);
      changed = true;
    }
    if (this.cachedSolvedTrophicLinks.length !== this.solvedTrophicLinks.size) {
      this.cachedSolvedTrophicLinks = Array.from(this.solvedTrophicLinks);
      changed = true;
    }
    if (this.cameraTrapsDirty) {
      this.cachedCameraTraps = this.cameraTrapNodes.map((n) => ({
        ...n.state,
        capturedSpeciesIds: [...n.state.capturedSpeciesIds],
      }));
      this.cameraTrapsDirty = false;
      changed = true;
    }
    if (changed) {
      this.progressVersion++;
      this.refreshBiomeRestorationCache(false);
    }
  }

  private refreshBiomeRestorationCache(immediate = false) {
    const flags = computeBiomeRestorationFlags(this.completedInteractables);
    this.cachedPraderaRestored = flags.praderaRestored;
    this.cachedCanonRestored = flags.canonRestored;
    this.biomeHealth = computeBiomeHealthMap({
      completedInteractables: this.completedInteractables,
      discoveredSpecies: this.discoveredSet,
      healedAnimals: this.healedAnimals,
    });
    this.environmentDirector?.syncBiomeHealth(this.biomeHealth, immediate);
  }

  private emitSnapshot(force: boolean) {
    this.syncProgressCaches();

    const biome: BiomeId = getBiomeAt(this.playerPos.x, this.playerPos.z);
    const nearbyTarget = this.findNearbyTarget();
    const playerAltitude = Math.max(0, Math.round((this.playerPos.y - WATER_LEVEL) * 99.8));
    const noiseLevel = Math.round(this.noiseLevel);
    const windDeg = Math.round((this.windAngleRad * 180) / Math.PI);
    const disturbance = Math.round(this.biomeDisturbance[biome] || 0);
    const postRainActive = this.weather === 'lluvia' || this.postRainTimer > 0;
    const activeEventKey = this.activeEventSnapshot
      ? `${this.activeEventSnapshot.id}:${this.activeEventSnapshot.phase}:${Math.ceil(this.activeEventSnapshot.remainingSec)}`
      : '';
    const nearbyKey = nearbyTarget
      ? `${nearbyTarget.type}:${nearbyTarget.id}:${nearbyTarget.alreadyDone ? 1 : 0}:${nearbyTarget.blockedReason ?? ''}`
      : '';

    let trackedInfo: WorldSnapshot['trackedTarget'] = null;
    let trackedDist = -1;
    let trackedBearing = 0;
    if (this.trackedTarget) {
      const dx = this.trackedTarget.x - this.playerPos.x;
      const dz = this.trackedTarget.z - this.playerPos.z;
      const dist = Math.hypot(dx, dz);
      const worldAngle = Math.atan2(dx, -dz);
      trackedDist = Math.round(dist);
      trackedBearing = worldAngle + this.camYaw;
      trackedInfo = {
        label: this.trackedTarget.label,
        x: this.trackedTarget.x,
        z: this.trackedTarget.z,
        distance: dist,
        bearingRad: trackedBearing,
      };
    }

    const prev = this.lastEmittedState;
    if (
      !force &&
      prev &&
      Math.abs(this.playerPos.x - prev.playerX) < 0.02 &&
      Math.abs(this.playerPos.z - prev.playerZ) < 0.02 &&
      prev.playerAltitude === playerAltitude &&
      Math.abs(this.camYaw - prev.cameraYaw) < 0.004 &&
      prev.biome === biome &&
      prev.noiseLevel === noiseLevel &&
      prev.windDeg === windDeg &&
      prev.scentExposed === this.scentExposed &&
      prev.alertedSpeciesName === this.alertedSpeciesName &&
      prev.disturbance === disturbance &&
      prev.nearbyKey === nearbyKey &&
      Math.abs(this.scanProgress - prev.scanProgress) < 0.01 &&
      prev.isScanning === (this.activeScanId !== null) &&
      prev.trackedDist === trackedDist &&
      Math.abs(trackedBearing - prev.trackedBearing) < 0.01 &&
      prev.progressVersion === this.progressVersion &&
      prev.equippedTool === this.equippedTool &&
      prev.binocularsActive === this.binocularsActive &&
      prev.droneActive === this.droneActive &&
      prev.isCrouching === this.isCrouching &&
      prev.timeOfDay === this.timeOfDay &&
      prev.weather === this.weather &&
      prev.autoCycle === this.autoCycle &&
      prev.postRainActive === postRainActive &&
      prev.activeEventKey === activeEventKey
    ) {
      return;
    }

    this.lastEmittedState = {
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerAltitude,
      cameraYaw: this.camYaw,
      biome,
      noiseLevel,
      windDeg,
      scentExposed: this.scentExposed,
      alertedSpeciesName: this.alertedSpeciesName,
      disturbance,
      nearbyKey,
      scanProgress: this.scanProgress,
      isScanning: this.activeScanId !== null,
      trackedDist,
      trackedBearing,
      progressVersion: this.progressVersion,
      equippedTool: this.equippedTool,
      binocularsActive: this.binocularsActive,
      droneActive: this.droneActive,
      isCrouching: this.isCrouching,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      autoCycle: this.autoCycle,
      postRainActive,
      activeEventKey,
    };

    const speciesScore = (this.discoveredSet.size / SPECIES_CATALOG.length) * 35;
    const interactableScore =
      (this.completedInteractables.size / MISSION_INTERACTABLES.length) * 30;
    const labScore = (this.analyzedSamples.size / SAMPLE_NODES.length) * 15;
    const rescueScore = (this.healedAnimals.size / RESCUE_ANIMALS.length) * 12;
    const trophicScore = (this.solvedTrophicLinks.size / 8) * 8;
    const ecosystemHealth = Math.min(
      100,
      Math.round(speciesScore + interactableScore + labScore + rescueScore + trophicScore),
    );
    this.cachedEcosystemHealth = ecosystemHealth;

    this.callbacks.onSnapshot({
      playerX: this.playerPos.x,
      playerZ: this.playerPos.z,
      playerAltitude,
      playerYaw: this.playerYaw,
      cameraYaw: this.camYaw,
      biome,
      discoveredSpecies: this.cachedDiscoveredSpecies,
      completedInteractables: this.cachedCompletedInteractables,
      completedMissions: this.cachedCompletedMissions,
      discoveredClues: this.cachedDiscoveredClues,
      collectedSamples: this.cachedCollectedSamples,
      analyzedSamples: this.cachedAnalyzedSamples,
      craftedRemedies: this.cachedCraftedRemedies,
      healedAnimals: this.cachedHealedAnimals,
      solvedTrophicLinks: this.cachedSolvedTrophicLinks,
      cameraTraps: this.cachedCameraTraps,
      equippedTool: this.equippedTool,
      unlockedTools: this.getUnlockedTools(),
      binocularsActive: this.binocularsActive,
      droneActive: this.droneActive,
      dronePos: this.droneActive
        ? { x: this.dronePos.x, y: this.dronePos.y, z: this.dronePos.z }
        : null,
      isCrouching: this.isCrouching,
      noiseLevel,
      windAngleRad: this.windAngleRad,
      windStrength: this.windStrength,
      scentExposed: this.scentExposed,
      alertedSpeciesName: this.alertedSpeciesName,
      ecosystemHealth,
      biomeHealth: this.biomeHealth,
      biomeDisturbance: { ...this.biomeDisturbance },
      nearbyTarget,
      scanProgress: this.scanProgress,
      isScanning: this.activeScanId !== null,
      trackedTarget: trackedInfo,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      autoCycle: this.autoCycle,
      postRainActive,
      activeEvent: this.activeEventSnapshot,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    window.removeEventListener('keydown', this.handleKeyDownBound);
    window.removeEventListener('keyup', this.handleKeyUpBound);
    window.removeEventListener('pointermove', this.handlePointerMoveBound);
    window.removeEventListener('pointerup', this.handlePointerUpBound);
    window.removeEventListener('pointerdown', this.handleFirstGestureBound);
    window.removeEventListener('keydown', this.handleFirstGestureBound);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDownBound);
    canvas.removeEventListener('wheel', this.handleWheelBound);
    canvas.removeEventListener('webglcontextlost', this.handleContextLostBound);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
        if (obj instanceof THREE.Mesh && obj.customDepthMaterial) {
          obj.customDepthMaterial.dispose();
        }
      }
    });

    this.environmentDirector?.dispose();
    soundEngine.dispose();

    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }
    this.textures.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
