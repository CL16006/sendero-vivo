import * as THREE from 'three';
import { ProceduralTextures } from '../textures';
import {
  ActiveEventSnapshot,
  BiomeHealthEntry,
  BiomeId,
  BiomeStage,
  TimeOfDay,
  WeatherType,
} from '../types';
import {
  CANYON_CENTER_X,
  CANYON_CENTER_Z,
  LAKE_CENTER_X,
  LAKE_CENTER_Z,
  VOLCANO_CENTER_X,
  VOLCANO_CENTER_Z,
  WATER_LEVEL,
  groundHeightAt,
} from '../worldData';
import { BIOME_ORDER } from './biomeHealth';

const GLSL_SELECT_BIOME_HEALTH = `
float selectBiomeHealth(int idx) {
  if (idx == 0) return uBiomeHealth[0];
  if (idx == 1) return uBiomeHealth[1];
  if (idx == 2) return uBiomeHealth[2];
  if (idx == 3) return uBiomeHealth[3];
  if (idx == 4) return uBiomeHealth[4];
  if (idx == 5) return uBiomeHealth[5];
  return uBiomeHealth[6];
}
`;

export interface WaterUniformUpdateInput {
  lagoonWaterMat: THREE.MeshStandardMaterial;
  coastWaterMat: THREE.MeshStandardMaterial;
  springMat: THREE.MeshStandardMaterial | null;
  elapsed: number;
  delta: number;
  targetSunReflection: number;
  playerX: number;
  playerZ: number;
  waterWakeIntensity: number;
  splashWaveRadius: number;
  wetlandCleaned: boolean;
  wetlandProgress: number;
  costaProgress: number;
}

export interface EnvironmentUpdateInput {
  delta: number;
  elapsed: number;
  windAngleRad: number;
  windStrength: number;
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  activeEvent: ActiveEventSnapshot | null;
  canonAcidVeilFactor: number; // 1 = blocked/acidic, 0 = all vents cleared
  onBiomeBloomed?: (biome: BiomeId) => void;
}

export interface EnvironmentEffectsOutput {
  lightningIntensity: number;
  craterPulseBoost: number;
  shakeOffsetX: number;
  shakeOffsetY: number;
}

interface GpuParticleLayer {
  points: THREE.Points;
  mat: THREE.PointsMaterial;
  baseOpacity: number;
}

const _tmpColor = new THREE.Color();
const _lagoonDirty = new THREE.Color(0x38665c);
const _lagoonClean = new THREE.Color(0x168a94);
const _coastMurky = new THREE.Color(0x2a6669);
const _coastClean = new THREE.Color(0x148c9c);

/**
 * Coordinates GPU shaders, biome restoration visuals, water materials,
 * localized landmark reactions, and GPU-animated particle layers.
 *
 * All patched materials bind `sharedUniforms` by reference inside
 * `onBeforeCompile` so `webglcontextrestored` automatically inherits live
 * state without dangling shader references.
 */
export class EnvironmentDirector {
  private readonly isSoftwareGl: boolean;
  private readonly sharedUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.6 },
    uWindDirXZ: { value: new THREE.Vector2(Math.cos(0.6), Math.sin(0.6)) },
    uBiomeHealth: { value: [0, 0, 0, 0, 0, 0, 0] },
    uStormIntensity: { value: 0 },
    uBiolumIntensity: { value: 0 },
  };

  private readonly targetHealth = [0, 0, 0, 0, 0, 0, 0];
  private readonly currentHealth = [0, 0, 0, 0, 0, 0, 0];
  private readonly lastStages: BiomeStage[] = BIOME_ORDER.map(() => 'degradado');
  private readonly depthMaterials: THREE.Material[] = [];
  private readonly particleLayers: GpuParticleLayer[] = [];

  private bosquePollenLayer: GpuParticleLayer | null = null;
  private praderaPollinatorsLayer: GpuParticleLayer | null = null;
  private claroFirefliesLayer: GpuParticleLayer | null = null;
  private acidVeilLayer: GpuParticleLayer | null = null;
  private volcanoAshLayer: GpuParticleLayer | null = null;

  private ruinRunesMesh: THREE.Object3D | null = null;
  private ruinMushroomsMesh: THREE.Object3D | null = null;
  private lagoonFishGroup: THREE.Group | null = null;
  private volcanoFernsGroup: THREE.Group | null = null;
  private craterLight: THREE.PointLight | null = null;
  private baseCraterIntensity = 4.2;

  private prefersReducedMotion = false;
  private motionMediaQuery: MediaQueryList | null = null;
  private readonly handleMotionChangeBound = () => {
    this.prefersReducedMotion = Boolean(this.motionMediaQuery?.matches);
  };

  constructor(isSoftwareGl: boolean) {
    this.isSoftwareGl = isSoftwareGl;
    if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      this.motionMediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.prefersReducedMotion = this.motionMediaQuery.matches;
      this.motionMediaQuery.addEventListener?.('change', this.handleMotionChangeBound);
    }
  }

  /** Patch the terrain material to tint saturation smoothly by vertex `aBiomeIndex`. */
  public patchTerrainMaterial(mat: THREE.MeshStandardMaterial): void {
    const shared = this.sharedUniforms;
    mat.customProgramCacheKey = () => 'sendero-terrain-biome-health-v1';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uBiomeHealth = shared.uBiomeHealth;
      mat.userData.shader = shader;

      shader.vertexShader =
        `attribute float aBiomeIndex;\nuniform float uBiomeHealth[7];\nvarying float vBiomeHealth;\n${GLSL_SELECT_BIOME_HEALTH}\n` +
        shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        int bIdx = int(clamp(aBiomeIndex + 0.5, 0.0, 6.0));
        vBiomeHealth = selectBiomeHealth(bIdx);
        `,
      );

      shader.fragmentShader =
        'varying float vBiomeHealth;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float tLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(vec3(tLuma), diffuseColor.rgb, mix(0.68, 1.0, vBiomeHealth));
        `,
      );
    };
  }

  /** Create a foliage or wildflower material with GPU world-space wind & biome vitality. */
  public createFoliageMaterial(options: {
    baseColor?: number;
    roughness?: number;
    isFlowers?: boolean;
  }): THREE.MeshStandardMaterial {
    const { baseColor = 0xffffff, roughness = 0.78, isFlowers = false } = options;
    const shared = this.sharedUniforms;
    const sw = this.isSoftwareGl;

    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness,
      metalness: 0.02,
    });
    mat.customProgramCacheKey = () =>
      `sendero-foliage-${isFlowers ? 'flower' : 'canopy'}-${sw ? 'sw' : 'hw'}-v1`;

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared.uTime;
      shader.uniforms.uWindStrength = shared.uWindStrength;
      shader.uniforms.uWindDirXZ = shared.uWindDirXZ;
      shader.uniforms.uBiomeHealth = shared.uBiomeHealth;
      shader.uniforms.uStormIntensity = shared.uStormIntensity;
      mat.userData.shader = shader;

      shader.vertexShader =
        `attribute float aBiomeIndex;\nattribute float aPhase;\nuniform float uTime;\nuniform float uWindStrength;\nuniform vec2 uWindDirXZ;\nuniform float uBiomeHealth[7];\nuniform float uStormIntensity;\nvarying float vBiomeHealth;\n${GLSL_SELECT_BIOME_HEALTH}\n` +
        shader.vertexShader;

      const scaleSnippet = isFlowers
        ? 'transformed *= mix(0.65, 1.18, vBiomeHealth);'
        : '';
      const windSnippet = sw
        ? ''
        : `
        float heightFactor = max(0.0, position.y);
        float swayAmp = heightFactor * 0.042 * (0.55 + uWindStrength * 0.85 + uStormIntensity * 0.75);
        float gust = sin(uTime * 1.85 + aPhase + position.z * 0.45) + 0.35 * cos(uTime * 3.1 + aPhase * 1.7);
        vec3 localWind = transpose(mat3(instanceMatrix)) * vec3(uWindDirXZ.x, 0.0, uWindDirXZ.y);
        transformed += localWind * (gust * swayAmp);
        `;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        int bIdx = int(clamp(aBiomeIndex + 0.5, 0.0, 6.0));
        vBiomeHealth = selectBiomeHealth(bIdx);
        ${scaleSnippet}
        ${windSnippet}
        `,
      );

      shader.fragmentShader =
        'varying float vBiomeHealth;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
        #include <color_fragment>
        float fLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        diffuseColor.rgb = mix(vec3(fLuma), diffuseColor.rgb, mix(0.72, 1.06, vBiomeHealth));
        `,
      );
    };

    return mat;
  }

  /** Create a matching shadow depth material so cast foliage shadows sway in sync. */
  public createFoliageDepthMaterial(isFlowers = false): THREE.MeshDepthMaterial {
    const shared = this.sharedUniforms;
    const sw = this.isSoftwareGl;

    const depthMat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
    });
    depthMat.customProgramCacheKey = () =>
      `sendero-foliage-depth-${isFlowers ? 'flower' : 'canopy'}-${sw ? 'sw' : 'hw'}-v1`;

    depthMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shared.uTime;
      shader.uniforms.uWindStrength = shared.uWindStrength;
      shader.uniforms.uWindDirXZ = shared.uWindDirXZ;
      shader.uniforms.uBiomeHealth = shared.uBiomeHealth;
      shader.uniforms.uStormIntensity = shared.uStormIntensity;
      depthMat.userData.shader = shader;

      shader.vertexShader =
        `attribute float aBiomeIndex;\nattribute float aPhase;\nuniform float uTime;\nuniform float uWindStrength;\nuniform vec2 uWindDirXZ;\nuniform float uBiomeHealth[7];\nuniform float uStormIntensity;\n${GLSL_SELECT_BIOME_HEALTH}\n` +
        shader.vertexShader;

      const scaleSnippet = isFlowers
        ? 'transformed *= mix(0.65, 1.18, bHealth);'
        : '';
      const windSnippet = sw
        ? ''
        : `
        float heightFactor = max(0.0, position.y);
        float swayAmp = heightFactor * 0.042 * (0.55 + uWindStrength * 0.85 + uStormIntensity * 0.75);
        float gust = sin(uTime * 1.85 + aPhase + position.z * 0.45) + 0.35 * cos(uTime * 3.1 + aPhase * 1.7);
        vec3 localWind = transpose(mat3(instanceMatrix)) * vec3(uWindDirXZ.x, 0.0, uWindDirXZ.y);
        transformed += localWind * (gust * swayAmp);
        `;

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        int bIdx = int(clamp(aBiomeIndex + 0.5, 0.0, 6.0));
        float bHealth = selectBiomeHealth(bIdx);
        ${scaleSnippet}
        ${windSnippet}
        `,
      );
    };

    this.depthMaterials.push(depthMat);
    return depthMat;
  }

  /** Register landmark objects and build GPU-animated ambient biome particle layers. */
  public attachSceneObjects(
    scene: THREE.Scene,
    textures: ProceduralTextures,
    refs: {
      ruins: THREE.Group;
      lagoonFishGroup: THREE.Group;
      volcanoFernsGroup: THREE.Group;
      craterLight: THREE.PointLight;
    },
  ): void {
    this.ruinRunesMesh = refs.ruins.getObjectByName('ruinBioluminescentRunes') ?? null;
    this.ruinMushroomsMesh = refs.ruins.getObjectByName('ruinGlowMushrooms') ?? null;
    this.lagoonFishGroup = refs.lagoonFishGroup;
    this.volcanoFernsGroup = refs.volcanoFernsGroup;
    this.craterLight = refs.craterLight;
    this.baseCraterIntensity = refs.craterLight.intensity;

    // 1. Bosque golden pollen (GPU animated)
    this.bosquePollenLayer = this.createGpuParticleLayer(scene, {
      count: 90,
      centerX: 0,
      centerZ: -12,
      radius: 26,
      minY: 0.7,
      maxY: 4.5,
      color: 0xfde68a,
      size: 0.28,
      baseOpacity: 0.52,
      map: textures.softGlow,
      driftSpeed: 0.55,
      riseSpeed: 0.18,
    });

    // 2. Pradera alpine pollinators (GPU animated)
    this.praderaPollinatorsLayer = this.createGpuParticleLayer(scene, {
      count: 75,
      centerX: 54,
      centerZ: -8,
      radius: 24,
      minY: 0.8,
      maxY: 3.4,
      color: 0xfbbf24,
      size: 0.34,
      baseOpacity: 0.72,
      map: textures.softGlow,
      driftSpeed: 1.25,
      riseSpeed: 0.35,
    });

    // 3. Claro bioluminescent spore surge (GPU animated)
    this.claroFirefliesLayer = this.createGpuParticleLayer(scene, {
      count: 100,
      centerX: -48,
      centerZ: -48,
      radius: 24,
      minY: 0.5,
      maxY: 4.2,
      color: 0x5eead4,
      size: 0.42,
      baseOpacity: 0.82,
      map: textures.softGlow,
      driftSpeed: 0.85,
      riseSpeed: 0.24,
    });

    // 4. Cañón Acid Veil localized haze (fades as geothermal vents are cleared)
    this.acidVeilLayer = this.createGpuParticleLayer(scene, {
      count: 85,
      centerX: CANYON_CENTER_X,
      centerZ: CANYON_CENTER_Z,
      radius: 28,
      minY: 0.6,
      maxY: 5.2,
      color: 0xbef264,
      size: 1.85,
      baseOpacity: 0.38,
      map: textures.softGlow,
      driftSpeed: 0.4,
      riseSpeed: 0.12,
      additive: false,
    });

    // 5. Volcano ember ash (active during pulso_volcanico)
    this.volcanoAshLayer = this.createGpuParticleLayer(scene, {
      count: 110,
      centerX: VOLCANO_CENTER_X,
      centerZ: VOLCANO_CENTER_Z,
      radius: 32,
      minY: 6.0,
      maxY: 28.0,
      color: 0xfb923c,
      size: 0.52,
      baseOpacity: 0.75,
      map: textures.softGlow,
      driftSpeed: 1.1,
      riseSpeed: -0.45,
    });
  }

  /** Sync target biome progress; `immediate = true` snaps at initial load without lerp. */
  public syncBiomeHealth(
    healthMap: Record<BiomeId, BiomeHealthEntry>,
    immediate = false,
  ): void {
    for (let i = 0; i < BIOME_ORDER.length; i++) {
      const biome = BIOME_ORDER[i];
      const next = healthMap[biome].progress;
      this.targetHealth[i] = next;
      if (immediate) {
        this.currentHealth[i] = next;
        this.sharedUniforms.uBiomeHealth.value[i] = next;
        this.lastStages[i] = healthMap[biome].stage;
      }
    }
  }

  /** Update GPU uniforms, water clarity, landmarks, particle layers, and event effects. */
  public update(input: EnvironmentUpdateInput): EnvironmentEffectsOutput {
    const {
      delta,
      elapsed,
      windAngleRad,
      windStrength,
      timeOfDay,
      weather,
      activeEvent,
      canonAcidVeilFactor,
      onBiomeBloomed,
    } = input;

    this.sharedUniforms.uTime.value = elapsed;
    this.sharedUniforms.uWindStrength.value = windStrength;
    this.sharedUniforms.uWindDirXZ.value.set(Math.cos(windAngleRad), Math.sin(windAngleRad));

    for (let i = 0; i < BIOME_ORDER.length; i++) {
      const nextVal = THREE.MathUtils.damp(
        this.currentHealth[i],
        this.targetHealth[i],
        2.6,
        delta,
      );
      this.currentHealth[i] = nextVal;
      this.sharedUniforms.uBiomeHealth.value[i] = nextVal;

      const stage: BiomeStage =
        nextVal < 0.35 ? 'degradado' : nextVal < 0.75 ? 'recuperacion' : 'floreciente';
      if (stage === 'floreciente' && this.lastStages[i] !== 'floreciente') {
        this.lastStages[i] = 'floreciente';
        onBiomeBloomed?.(BIOME_ORDER[i]);
      } else if (stage !== 'floreciente') {
        this.lastStages[i] = stage;
      }
    }

    const stormActive =
      activeEvent?.id === 'tormenta_bioluminiscente' && activeEvent.phase === 'activo';
    const stormPost =
      activeEvent?.id === 'tormenta_bioluminiscente' && activeEvent.phase === 'post_evento';
    const targetStorm = stormActive ? 1.0 : 0.0;
    this.sharedUniforms.uStormIntensity.value = THREE.MathUtils.damp(
      this.sharedUniforms.uStormIntensity.value,
      targetStorm,
      2.2,
      delta,
    );

    const isDarkOrStorm =
      timeOfDay === 'crepusculo' ||
      timeOfDay === 'atardecer' ||
      stormActive ||
      stormPost;
    const claroProgress = this.currentHealth[BIOME_ORDER.indexOf('claro')];
    const targetBiolum =
      (isDarkOrStorm ? 0.55 + claroProgress * 0.45 : claroProgress * 0.25) *
      (stormPost ? 1.35 : 1.0);
    this.sharedUniforms.uBiolumIntensity.value = THREE.MathUtils.damp(
      this.sharedUniforms.uBiolumIntensity.value,
      targetBiolum,
      2.5,
      delta,
    );

    // Subtle lightning pulse during active storm (respects prefers-reduced-motion)
    let lightningIntensity = 0;
    if (stormActive) {
      const wave = Math.sin(elapsed * 2.3) * Math.sin(elapsed * 7.9);
      if (wave > 0.92) {
        const raw = (wave - 0.92) / 0.08;
        lightningIntensity = this.prefersReducedMotion ? raw * 0.18 : raw * 0.85;
      }
    }

    // Volcanic thermal pulse boost & gentle camera micro-tremor
    const volcanoEventActive =
      activeEvent?.id === 'pulso_volcanico' &&
      (activeEvent.phase === 'aviso' || activeEvent.phase === 'activo');
    const craterPulseBoost =
      activeEvent?.id === 'pulso_volcanico' && activeEvent.phase === 'activo'
        ? 1.8 + Math.sin(elapsed * 4.5) * 0.45
        : volcanoEventActive
          ? 0.65
          : 0;
    if (this.craterLight) {
      this.craterLight.intensity = THREE.MathUtils.damp(
        this.craterLight.intensity,
        this.baseCraterIntensity + craterPulseBoost,
        3.0,
        delta,
      );
    }

    let shakeOffsetX = 0;
    let shakeOffsetY = 0;
    if (volcanoEventActive && !this.prefersReducedMotion) {
      const shakeAmp = activeEvent?.phase === 'activo' ? 0.032 : 0.014;
      shakeOffsetX = Math.sin(elapsed * 29.0) * shakeAmp;
      shakeOffsetY = Math.cos(elapsed * 37.0) * shakeAmp * 0.7;
    }

    // Update Claro ruins bioluminescence
    const biolumVal = this.sharedUniforms.uBiolumIntensity.value;
    this.setGroupEmissiveIntensity(this.ruinRunesMesh, biolumVal * 1.45);
    this.setGroupEmissiveIntensity(this.ruinMushroomsMesh, 0.25 + biolumVal * 1.65);

    // Update Wetland underwater fish school
    const humedalProgress = this.currentHealth[BIOME_ORDER.indexOf('humedal')];
    if (this.lagoonFishGroup) {
      this.lagoonFishGroup.visible = humedalProgress >= 0.28;
      if (this.lagoonFishGroup.visible) {
        this.lagoonFishGroup.children.forEach((fish, idx) => {
          const angle = elapsed * (0.38 + (idx % 3) * 0.09) + idx * 1.1;
          const rad = 4.5 + (idx % 4) * 2.4;
          fish.position.set(
            LAKE_CENTER_X + 6 + Math.cos(angle) * rad,
            WATER_LEVEL - 0.55 - (idx % 2) * 0.18,
            LAKE_CENTER_Z - 2 + Math.sin(angle * 0.85) * rad,
          );
          fish.rotation.y = -angle;
        });
      }
    }

    // Update Volcano pioneer ferns scale based on volcano progress
    const volcanProgress = this.currentHealth[BIOME_ORDER.indexOf('volcan')];
    if (this.volcanoFernsGroup) {
      this.volcanoFernsGroup.visible = volcanProgress >= 0.2;
      if (this.volcanoFernsGroup.visible) {
        const fernScale = THREE.MathUtils.clamp((volcanProgress - 0.15) / 0.85, 0.2, 1.15);
        this.volcanoFernsGroup.children.forEach((fern) => {
          fern.scale.setScalar(fernScale);
        });
      }
    }

    // Update GPU ambient particle layers (zero posAttr.needsUpdate!)
    const bosqueProgress = this.currentHealth[BIOME_ORDER.indexOf('bosque')];
    const praderaProgress = this.currentHealth[BIOME_ORDER.indexOf('pradera')];
    const isDay = timeOfDay === 'amanecer' || timeOfDay === 'mediodia';
    const notRain = weather !== 'lluvia';

    if (this.bosquePollenLayer) {
      this.setLayerOpacity(
        this.bosquePollenLayer,
        isDay && notRain ? Math.max(0, (bosqueProgress - 0.25) / 0.75) : 0,
        delta,
      );
    }
    if (this.praderaPollinatorsLayer) {
      this.setLayerOpacity(
        this.praderaPollinatorsLayer,
        notRain ? Math.max(0, (praderaProgress - 0.25) / 0.75) : 0,
        delta,
      );
    }
    if (this.claroFirefliesLayer) {
      this.setLayerOpacity(
        this.claroFirefliesLayer,
        THREE.MathUtils.clamp(biolumVal * 0.9, 0.08, 1.0),
        delta,
      );
    }
    if (this.acidVeilLayer) {
      this.setLayerOpacity(this.acidVeilLayer, canonAcidVeilFactor, delta);
    }
    if (this.volcanoAshLayer) {
      this.setLayerOpacity(
        this.volcanoAshLayer,
        activeEvent?.id === 'pulso_volcanico'
          ? activeEvent.phase === 'activo'
            ? 1.0
            : 0.45
          : 0.0,
        delta,
      );
    }

    return {
      lightningIntensity,
      craterPulseBoost,
      shakeOffsetX,
      shakeOffsetY,
    };
  }

  /** Single DRY updater iterating over lagoon, coast, and hot-spring water materials. */
  public updateWaterMaterials(input: WaterUniformUpdateInput): void {
    const {
      lagoonWaterMat,
      coastWaterMat,
      springMat,
      elapsed,
      delta,
      targetSunReflection,
      playerX,
      playerZ,
      waterWakeIntensity,
      splashWaveRadius,
      wetlandCleaned,
      wetlandProgress,
      costaProgress,
    } = input;

    // Smooth lagoon clarity from murky green-brown to crystal turquoise
    const lagoonMix = wetlandCleaned ? 1.0 : THREE.MathUtils.clamp(wetlandProgress, 0, 0.85);
    _tmpColor.copy(_lagoonDirty).lerp(_lagoonClean, lagoonMix);
    lagoonWaterMat.color.lerp(_tmpColor, Math.min(1, delta * 2.5));
    lagoonWaterMat.opacity = THREE.MathUtils.damp(
      lagoonWaterMat.opacity,
      THREE.MathUtils.lerp(0.85, 0.72, lagoonMix),
      2.5,
      delta,
    );

    // Smooth coast clarity from murky teal to luminous coastal turquoise
    const coastMix = THREE.MathUtils.clamp(costaProgress, 0, 1);
    _tmpColor.copy(_coastMurky).lerp(_coastClean, coastMix);
    coastWaterMat.color.lerp(_tmpColor, Math.min(1, delta * 2.5));
    coastWaterMat.opacity = THREE.MathUtils.damp(
      coastWaterMat.opacity,
      THREE.MathUtils.lerp(0.84, 0.74, coastMix),
      2.5,
      delta,
    );

    const waterEntries: Array<{ mat: THREE.MeshStandardMaterial | null; reflectionScale: number }> = [
      { mat: lagoonWaterMat, reflectionScale: 1.25 },
      { mat: coastWaterMat, reflectionScale: 1.25 },
      { mat: springMat, reflectionScale: 1.2 },
    ];

    for (const entry of waterEntries) {
      const mat = entry.mat;
      if (!mat) continue;
      mat.envMapIntensity = THREE.MathUtils.damp(
        mat.envMapIntensity,
        targetSunReflection * entry.reflectionScale,
        2.5,
        delta,
      );
      const shader = mat.userData.shader;
      if (shader) {
        shader.uniforms.uTime.value = elapsed;
        shader.uniforms.uSunReflection.value = THREE.MathUtils.damp(
          shader.uniforms.uSunReflection.value,
          targetSunReflection,
          2.5,
          delta,
        );
        shader.uniforms.uPlayerWater.value.set(
          playerX,
          playerZ,
          waterWakeIntensity,
          splashWaveRadius,
        );
      }
    }
  }

  public dispose(): void {
    this.motionMediaQuery?.removeEventListener?.('change', this.handleMotionChangeBound);
    for (const mat of this.depthMaterials) {
      mat.dispose();
    }
    this.depthMaterials.length = 0;
    this.particleLayers.length = 0;
  }

  private createGpuParticleLayer(
    scene: THREE.Scene,
    opts: {
      count: number;
      centerX: number;
      centerZ: number;
      radius: number;
      minY: number;
      maxY: number;
      color: number;
      size: number;
      baseOpacity: number;
      map: THREE.Texture;
      driftSpeed: number;
      riseSpeed: number;
      additive?: boolean;
    },
  ): GpuParticleLayer {
    const pos = new Float32Array(opts.count * 3);
    const phase = new Float32Array(opts.count);
    for (let i = 0; i < opts.count; i++) {
      const ang = ((i * 1.6180339) % 1) * Math.PI * 2;
      const rad = Math.sqrt((i + 0.5) / opts.count) * opts.radius;
      const px = opts.centerX + Math.cos(ang) * rad;
      const pz = opts.centerZ + Math.sin(ang) * rad;
      const groundY = groundHeightAt(px, pz);
      const t = (i % 13) / 13;
      pos[i * 3] = px;
      pos[i * 3 + 1] = groundY + opts.minY + t * (opts.maxY - opts.minY);
      pos[i * 3 + 2] = pz;
      phase[i] = i * 0.73;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));

    const mat = new THREE.PointsMaterial({
      size: opts.size,
      map: opts.map,
      color: opts.color,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: opts.additive === false ? THREE.NormalBlending : THREE.AdditiveBlending,
    });

    if (!this.isSoftwareGl) {
      const shared = this.sharedUniforms;
      mat.customProgramCacheKey = () =>
        `sendero-gpu-particles-${opts.driftSpeed.toFixed(2)}-${opts.riseSpeed.toFixed(2)}`;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = shared.uTime;
        mat.userData.shader = shader;
        shader.vertexShader =
          'attribute float aPhase;\nuniform float uTime;\n' + shader.vertexShader;
        shader.vertexShader = shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float pt = uTime * ${opts.driftSpeed.toFixed(2)} + aPhase;
          transformed.x += sin(pt) * 0.65;
          transformed.z += cos(pt * 0.87) * 0.65;
          transformed.y += sin(uTime * ${Math.abs(opts.riseSpeed).toFixed(2)} + aPhase * 1.3) * 0.45;
          `,
        );
      };
    }

    const points = new THREE.Points(geo, mat);
    points.visible = false;
    points.frustumCulled = false;
    scene.add(points);

    const layer: GpuParticleLayer = { points, mat, baseOpacity: opts.baseOpacity };
    this.particleLayers.push(layer);
    return layer;
  }

  private setLayerOpacity(layer: GpuParticleLayer, factor: number, delta: number): void {
    const target = THREE.MathUtils.clamp(factor, 0, 1) * layer.baseOpacity;
    layer.mat.opacity = THREE.MathUtils.damp(layer.mat.opacity, target, 2.8, delta);
    layer.points.visible = layer.mat.opacity > 0.01;
  }

  private setGroupEmissiveIntensity(obj: THREE.Object3D | null, intensity: number): void {
    if (!obj) return;
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
        child.material.emissiveIntensity = intensity;
      }
    });
  }
}
