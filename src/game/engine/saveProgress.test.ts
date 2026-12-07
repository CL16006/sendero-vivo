import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WorldSnapshot } from '../types';
import { createInitialBiomeHealthMap } from './biomeHealth';
import { extractSavedProgress, hasSavedProgressChanged } from './saveProgress';

function makeSnapshot(overrides: Partial<WorldSnapshot> = {}): WorldSnapshot {
  const emptyDisturbance = {
    bosque: 0,
    humedal: 0,
    pradera: 0,
    claro: 0,
    canon: 0,
    costa: 0,
    volcan: 0,
  };
  return {
    playerX: 0,
    playerZ: 6,
    playerYaw: 0,
    cameraYaw: 0,
    playerAltitude: 100,
    biome: 'bosque',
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
    biomeDisturbance: emptyDisturbance,
    nearbyTarget: null,
    scanProgress: 0,
    isScanning: false,
    trackedTarget: null,
    timeOfDay: 'mediodia',
    weather: 'despejado',
    autoCycle: false,
    postRainActive: false,
    activeEvent: null,
    ...overrides,
  };
}

describe('saveProgress dedupe', () => {
  it('does not mark progress dirty when activeEvent remainingSec ticks every second', () => {
    const base = makeSnapshot();
    const saved = extractSavedProgress(base);

    const tick1 = makeSnapshot({
      discoveredSpecies: base.discoveredSpecies,
      completedInteractables: base.completedInteractables,
      completedMissions: base.completedMissions,
      discoveredClues: base.discoveredClues,
      collectedSamples: base.collectedSamples,
      analyzedSamples: base.analyzedSamples,
      craftedRemedies: base.craftedRemedies,
      healedAnimals: base.healedAnimals,
      solvedTrophicLinks: base.solvedTrophicLinks,
      cameraTraps: base.cameraTraps,
      activeEvent: {
        id: 'marea',
        title: 'Marea Viva / Bajamar',
        phase: 'activo',
        remainingSec: 59,
        affectedBiomes: ['costa'],
        hint: 'Pozas y arena costera cambian con la marea',
      },
    });
    assert.equal(hasSavedProgressChanged(saved, tick1), false);

    const updated = makeSnapshot({
      discoveredSpecies: ['zorro_rojo'],
      completedInteractables: base.completedInteractables,
      completedMissions: base.completedMissions,
      discoveredClues: base.discoveredClues,
      collectedSamples: base.collectedSamples,
      analyzedSamples: base.analyzedSamples,
      craftedRemedies: base.craftedRemedies,
      healedAnimals: base.healedAnimals,
      solvedTrophicLinks: base.solvedTrophicLinks,
      cameraTraps: base.cameraTraps,
    });
    assert.equal(hasSavedProgressChanged(saved, updated), true);
  });
});
