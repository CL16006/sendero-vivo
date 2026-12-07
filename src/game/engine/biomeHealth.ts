import {
  BiomeHealthEntry,
  BiomeId,
  BiomeStage,
} from '../types';
import {
  MISSION_INTERACTABLES,
  RESCUE_ANIMALS,
  SPECIES_CATALOG,
} from '../worldData';

export const BIOME_ORDER: readonly BiomeId[] = [
  'bosque',
  'humedal',
  'pradera',
  'claro',
  'canon',
  'costa',
  'volcan',
] as const;

const BIOME_ACTION_WEIGHT: Record<BiomeId, number> = {
  bosque: 0.5,
  humedal: 0.65,
  pradera: 0.65,
  claro: 0.65,
  canon: 0.65,
  costa: 0.65,
  volcan: 0.5,
};

interface BiomeDenominator {
  interactableIds: string[];
  rescueIds: string[];
  speciesIds: string[];
}

const BIOME_CATALOG_INDEX: Record<BiomeId, BiomeDenominator> = (() => {
  const index = {} as Record<BiomeId, BiomeDenominator>;
  for (const biome of BIOME_ORDER) {
    index[biome] = {
      interactableIds: MISSION_INTERACTABLES.filter((item) => item.biome === biome).map(
        (item) => item.id,
      ),
      rescueIds: RESCUE_ANIMALS.filter((animal) => animal.biome === biome).map(
        (animal) => animal.id,
      ),
      speciesIds: SPECIES_CATALOG.filter((sp) => sp.biome === biome).map((sp) => sp.id),
    };
  }
  return index;
})();

const PRADERA_WEED_IDS = MISSION_INTERACTABLES.filter(
  (item) => item.kind === 'invasive_weed',
).map((item) => item.id);

const CANON_VENT_IDS = MISSION_INTERACTABLES.filter(
  (item) => item.kind === 'geothermal_vent',
).map((item) => item.id);

export interface BiomeHealthInput {
  completedInteractables: ReadonlySet<string>;
  discoveredSpecies: ReadonlySet<string>;
  healedAnimals: ReadonlySet<string>;
}

/** Map a normalized biome progress [0, 1] to its ecological visual stage. */
export function getBiomeStage(progress: number): BiomeStage {
  if (progress < 0.35) return 'degradado';
  if (progress < 0.75) return 'recuperacion';
  return 'floreciente';
}

/**
 * Compute persistent restoration progress (0..1) and stage per biome.
 * Transient stealth penalty (`biomeDisturbance`) is intentionally excluded so
 * sprinting never visually degrades a restored biome.
 */
export function computeBiomeHealthMap(
  input: BiomeHealthInput,
): Record<BiomeId, BiomeHealthEntry> {
  const result = {} as Record<BiomeId, BiomeHealthEntry>;

  for (const biome of BIOME_ORDER) {
    const denom = BIOME_CATALOG_INDEX[biome];
    const totalActions = denom.interactableIds.length + denom.rescueIds.length;
    let doneActions = 0;
    for (const id of denom.interactableIds) {
      if (input.completedInteractables.has(id)) doneActions++;
    }
    for (const id of denom.rescueIds) {
      if (input.healedAnimals.has(id)) doneActions++;
    }

    const totalSpecies = denom.speciesIds.length;
    let doneSpecies = 0;
    for (const id of denom.speciesIds) {
      if (input.discoveredSpecies.has(id)) doneSpecies++;
    }

    const actionRatio = totalActions === 0 ? 1 : doneActions / totalActions;
    const speciesRatio = totalSpecies === 0 ? 1 : doneSpecies / totalSpecies;
    const actionWeight = BIOME_ACTION_WEIGHT[biome];
    const progress = Math.max(
      0,
      Math.min(1, actionRatio * actionWeight + speciesRatio * (1 - actionWeight)),
    );

    result[biome] = {
      progress,
      stage: getBiomeStage(progress),
    };
  }

  return result;
}

/** Create an initial degraded biome health map before any world progress. */
export function createInitialBiomeHealthMap(): Record<BiomeId, BiomeHealthEntry> {
  return computeBiomeHealthMap({
    completedInteractables: new Set<string>(),
    discoveredSpecies: new Set<string>(),
    healedAnimals: new Set<string>(),
  });
}

/** Compute localized restoration flags derived from MISSION_INTERACTABLES. */
export function computeBiomeRestorationFlags(
  completedInteractables: ReadonlySet<string>,
): { praderaRestored: boolean; canonRestored: boolean } {
  let weedsCleared = 0;
  for (const id of PRADERA_WEED_IDS) {
    if (completedInteractables.has(id)) weedsCleared++;
  }
  let ventsCleared = 0;
  for (const id of CANON_VENT_IDS) {
    if (completedInteractables.has(id)) ventsCleared++;
  }
  return {
    praderaRestored: weedsCleared >= 3,
    canonRestored: ventsCleared >= 2,
  };
}
