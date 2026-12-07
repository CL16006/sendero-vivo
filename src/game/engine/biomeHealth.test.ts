import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  MISSION_INTERACTABLES,
  RESCUE_ANIMALS,
  SPECIES_CATALOG,
} from '../worldData';
import {
  BIOME_ORDER,
  computeBiomeHealthMap,
  computeBiomeRestorationFlags,
  createInitialBiomeHealthMap,
  getBiomeStage,
} from './biomeHealth';

describe('biomeHealth', () => {
  it('starts every biome at 0 (degradado) when progress is empty', () => {
    const map = createInitialBiomeHealthMap();
    for (const biome of BIOME_ORDER) {
      assert.equal(map[biome].progress, 0);
      assert.equal(map[biome].stage, 'degradado');
    }
  });

  it('allows every one of the 7 biomes to reach 1.0 (floreciente)', () => {
    const map = computeBiomeHealthMap({
      completedInteractables: new Set(MISSION_INTERACTABLES.map((i) => i.id)),
      discoveredSpecies: new Set(SPECIES_CATALOG.map((s) => s.id)),
      healedAnimals: new Set(RESCUE_ANIMALS.map((r) => r.id)),
    });

    for (const biome of BIOME_ORDER) {
      assert.ok(
        Math.abs(map[biome].progress - 1) < 1e-6,
        `expected ${biome} progress to be 1, got ${map[biome].progress}`,
      );
      assert.equal(map[biome].stage, 'floreciente');
    }
  });

  it('ignores unknown IDs safely without producing NaN', () => {
    const map = computeBiomeHealthMap({
      completedInteractables: new Set(['nonexistent_item']),
      discoveredSpecies: new Set(['nonexistent_species']),
      healedAnimals: new Set(['nonexistent_rescue']),
    });

    for (const biome of BIOME_ORDER) {
      assert.equal(Number.isNaN(map[biome].progress), false);
      assert.equal(map[biome].progress, 0);
      assert.equal(map[biome].stage, 'degradado');
    }
  });

  it('maps exact stage cutoffs (<0.35 degradado, <0.75 recuperacion, >=0.75 floreciente)', () => {
    assert.equal(getBiomeStage(0), 'degradado');
    assert.equal(getBiomeStage(0.349), 'degradado');
    assert.equal(getBiomeStage(0.35), 'recuperacion');
    assert.equal(getBiomeStage(0.749), 'recuperacion');
    assert.equal(getBiomeStage(0.75), 'floreciente');
    assert.equal(getBiomeStage(1), 'floreciente');
  });

  it('computes localized pradera and canon restoration flags cleanly', () => {
    assert.deepEqual(computeBiomeRestorationFlags(new Set()), {
      praderaRestored: false,
      canonRestored: false,
    });

    const partial = new Set(['weed_1', 'weed_2', 'vent_1']);
    assert.deepEqual(computeBiomeRestorationFlags(partial), {
      praderaRestored: false,
      canonRestored: false,
    });

    const restored = new Set(['weed_1', 'weed_2', 'weed_3', 'vent_1', 'vent_2']);
    assert.deepEqual(computeBiomeRestorationFlags(restored), {
      praderaRestored: true,
      canonRestored: true,
    });
  });
});
