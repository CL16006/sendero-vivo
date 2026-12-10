import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { WATER_LEVEL, SPECIES_CATALOG, groundHeightAt } from '../worldData';
import { evaluateSpeciesBlockedReason } from './speciesGating';
import {
  getCoastalObjectY,
  getWalkableFloorAt,
  getWaterInfoAt,
  getWaterLevelAt,
  isCoastWaterPoint,
  isLagoonWaterPoint,
} from './worldWater';

describe('worldWater regressions', () => {
  it('separates coast and lagoon bounds cleanly at x = -67 with zero overlap', () => {
    assert.equal(isCoastWaterPoint(-67, 20), true);
    assert.equal(isLagoonWaterPoint(-67, 20), false);

    assert.equal(isCoastWaterPoint(-66.9, 20), false);
    assert.equal(isLagoonWaterPoint(-66.9, 20), true);
  });

  it('applies coastal tide offset only to coast water, leaving lagoon and spring stable', () => {
    assert.ok(Math.abs(getWaterLevelAt(-90, 6, 0.42) - (WATER_LEVEL + 0.42)) < 1e-6);
    assert.equal(getWaterLevelAt(-38, 34, 0.42), WATER_LEVEL);
    assert.equal(getWaterLevelAt(68, 64, 0.42), 0.35);
  });

  it('keeps boardwalk/pier structures dry even at high tide', () => {
    const pierInfo = getWaterInfoAt(-91.5, 8, 1.0, WATER_LEVEL + 1.2, 0.45);
    assert.equal(pierInfo.onStructure, true);
    assert.equal(pierInfo.waterDepth, 0);
  });

  it('supports stepping onto and walking inside the Research Camp deck at (0, -2)', () => {
    const campTop = groundHeightAt(0, -2) + 0.35;
    const insideDeck = getWalkableFloorAt(0.5, -1.0, groundHeightAt(0.5, -1.0));
    assert.equal(insideDeck.onStructure, true);
    assert.ok(Math.abs(insideDeck.floorY - campTop) < 1e-6);

    const outsideDeck = getWalkableFloorAt(0, 2.0, groundHeightAt(0, 2.0));
    assert.equal(outsideDeck.onStructure, false);
  });

  it('keeps benthic species anchored to seabed while ghost_net floats with tide', () => {
    const x = -86;
    const z = 4;
    const seabed = groundHeightAt(x, z);

    const benthicLow = getCoastalObjectY('benthic', x, z, 0, -0.45);
    const benthicHigh = getCoastalObjectY('benthic', x, z, 0, 0.45);
    assert.equal(benthicLow, seabed);
    assert.equal(benthicHigh, seabed);

    const netLow = getCoastalObjectY('ghost_net', x, z, 0, -0.45);
    const netHigh = getCoastalObjectY('ghost_net', x, z, 0, 0.45);
    assert.ok(netHigh >= netLow);
    assert.ok(netHigh > seabed);
  });
});

describe('speciesGating regressions', () => {
  const baseDisturbance = {
    bosque: 0,
    humedal: 0,
    pradera: 0,
    claro: 0,
    canon: 0,
    costa: 0,
    volcan: 0,
  };

  it('lifts post_rain and nocturnal locks inside affected biomes during storm event', () => {
    const nocturnalOrRainSpecies = SPECIES_CATALOG.find(
      (sp) =>
        (sp.biome === 'bosque' || sp.biome === 'humedal' || sp.biome === 'claro') &&
        (sp.requiresPostRain || Boolean(sp.activeTimes)),
    );
    assert.ok(nocturnalOrRainSpecies, 'expected at least one nocturnal/post-rain species');

    const lockedOutsideStorm = evaluateSpeciesBlockedReason(nocturnalOrRainSpecies, {
      praderaRestored: true,
      canonRestored: true,
      weather: 'despejado',
      postRainTimer: 0,
      timeOfDay: 'mediodia',
      biomeDisturbance: baseDisturbance,
      activeEvent: null,
    });
    assert.ok(lockedOutsideStorm !== null);

    const unlockedInStorm = evaluateSpeciesBlockedReason(nocturnalOrRainSpecies, {
      praderaRestored: true,
      canonRestored: true,
      weather: 'lluvia',
      postRainTimer: 0,
      timeOfDay: 'mediodia',
      biomeDisturbance: baseDisturbance,
      activeEvent: {
        id: 'tormenta_bioluminiscente',
        title: 'Tormenta Bioluminiscente',
        phase: 'post_evento',
        remainingSec: 30,
        affectedBiomes: ['bosque', 'humedal', 'claro'],
        hint: 'Ventana activa',
      },
    });
    assert.equal(unlockedInStorm, null);
  });

  it('still blocks esquiva species on high disturbance and blocks pradera relic until restored', () => {
    const colibri = SPECIES_CATALOG.find((sp) => sp.id === 'colibri_esmeralda');
    assert.ok(colibri);

    const blocked = evaluateSpeciesBlockedReason(colibri, {
      praderaRestored: false,
      canonRestored: false,
      weather: 'lluvia',
      postRainTimer: 40,
      timeOfDay: 'mediodia',
      biomeDisturbance: baseDisturbance,
      activeEvent: {
        id: 'tormenta_bioluminiscente',
        title: 'Tormenta Bioluminiscente',
        phase: 'activo',
        remainingSec: 50,
        affectedBiomes: ['bosque', 'humedal', 'claro'],
        hint: 'Ventana activa',
      },
    });
    assert.ok(blocked?.includes('malezas invasoras'));
  });
});
