import {
  CameraTrapState,
  TimeOfDay,
  WeatherType,
  WorldSnapshot,
} from '../types';

export interface SavedProgress {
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
  timeOfDay: TimeOfDay;
  weather: WeatherType;
  autoCycle: boolean;
}

/**
 * Pure predicate returning true only when persistent player progress changed.
 * Transient fields like `activeEvent` and `biomeHealth` are intentionally
 * excluded so countdown ticks never trigger localStorage writes.
 */
export function hasSavedProgressChanged(
  prev: SavedProgress | null,
  next: WorldSnapshot,
): boolean {
  return (
    !prev ||
    prev.discoveredSpecies !== next.discoveredSpecies ||
    prev.completedInteractables !== next.completedInteractables ||
    prev.completedMissions !== next.completedMissions ||
    prev.discoveredClues !== next.discoveredClues ||
    prev.collectedSamples !== next.collectedSamples ||
    prev.analyzedSamples !== next.analyzedSamples ||
    prev.craftedRemedies !== next.craftedRemedies ||
    prev.healedAnimals !== next.healedAnimals ||
    prev.solvedTrophicLinks !== next.solvedTrophicLinks ||
    prev.cameraTraps !== next.cameraTraps ||
    prev.timeOfDay !== next.timeOfDay ||
    prev.weather !== next.weather ||
    prev.autoCycle !== next.autoCycle
  );
}

/** Extract the persistent SaveProgress payload from a live WorldSnapshot. */
export function extractSavedProgress(next: WorldSnapshot): SavedProgress {
  return {
    discoveredSpecies: next.discoveredSpecies,
    completedInteractables: next.completedInteractables,
    completedMissions: next.completedMissions,
    discoveredClues: next.discoveredClues,
    collectedSamples: next.collectedSamples,
    analyzedSamples: next.analyzedSamples,
    craftedRemedies: next.craftedRemedies,
    healedAnimals: next.healedAnimals,
    solvedTrophicLinks: next.solvedTrophicLinks,
    cameraTraps: next.cameraTraps,
    timeOfDay: next.timeOfDay,
    weather: next.weather,
    autoCycle: next.autoCycle,
  };
}
