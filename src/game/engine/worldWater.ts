import {
  CANYON_CENTER_X,
  CANYON_CENTER_Z,
  WATER_LEVEL,
  groundHeightAt,
} from '../worldData';

export interface WalkableFloorResult {
  floorY: number;
  onStructure: boolean;
}

export interface WaterInfoResult {
  floorY: number;
  waterSurfaceY: number;
  waterDepth: number;
  onStructure: boolean;
}

/** Check whether world coordinates fall inside the western coastal ocean plane (x <= -67, |z| <= 130). */
export function isCoastWaterPoint(x: number, z: number): boolean {
  return x <= -67 && Math.abs(z) <= 130;
}

/** Check whether world coordinates fall inside the wetland lagoon plane (trimmed at x > -67 to avoid overlap). */
export function isLagoonWaterPoint(x: number, z: number): boolean {
  return x > -67 && x <= 14 && z >= -18 && z <= 74;
}

/** Compute walkable floor height including wooden boardwalks and coastal pier. */
export function getWalkableFloorAt(
  x: number,
  z: number,
  currentY: number,
): WalkableFloorResult {
  const terrainY = groundHeightAt(x, z);

  // Ecological Research Camp wooden deck at (0, -2), size 6.8 x 5.4, top = groundHeightAt(0, -2) + 0.35
  const campTop = groundHeightAt(0, -2) + 0.35;
  if (Math.abs(x) <= 3.4 && Math.abs(z + 2) <= 2.7 && currentY >= campTop - 0.55) {
    return { floorY: Math.max(terrainY, campTop), onStructure: true };
  }

  // Wetland Boardwalk Dock at (-20, 26), rotated 0.68 rad, deck top = WATER_LEVEL + 0.86
  const dx = x + 20;
  const dz = z - 26;
  const dockCos = Math.cos(0.68);
  const dockSin = Math.sin(0.68);
  const dockLX = dx * dockCos - dz * dockSin;
  const dockLZ = dx * dockSin + dz * dockCos;
  const dockTop = WATER_LEVEL + 0.86;
  if (Math.abs(dockLX) <= 1.32 && Math.abs(dockLZ) <= 4.82 && currentY >= dockTop - 0.55) {
    return { floorY: Math.max(terrainY, dockTop), onStructure: true };
  }

  // Coastal Beacon Pier walkway at (-91.5, 8), deck top = WATER_LEVEL + 1.1
  const pierTop = WATER_LEVEL + 1.1;
  if (Math.abs(x + 91.5) <= 1.25 && Math.abs(z - 8) <= 3.65 && currentY >= pierTop - 0.55) {
    return { floorY: Math.max(terrainY, pierTop), onStructure: true };
  }

  return { floorY: terrainY, onStructure: false };
}

/** Compute the base water plane height at (x, z), applying coastal tide only on the coast ocean. */
export function getWaterLevelAt(
  x: number,
  z: number,
  coastalTideOffset = 0,
): number {
  const springDist = Math.hypot(x - CANYON_CENTER_X, z - CANYON_CENTER_Z);
  if (springDist < 10.5) {
    return 0.35;
  }
  if (isCoastWaterPoint(x, z)) {
    return WATER_LEVEL + coastalTideOffset;
  }
  return WATER_LEVEL;
}

/** Compute full water depth and surface elevation for physics, swimming, and camera clamping. */
export function getWaterInfoAt(
  x: number,
  z: number,
  elapsed: number,
  currentY: number,
  coastalTideOffset = 0,
): WaterInfoResult {
  const { floorY, onStructure } = getWalkableFloorAt(x, z, currentY);
  if (onStructure) {
    return {
      floorY,
      waterSurfaceY: getWaterLevelAt(x, z, coastalTideOffset),
      waterDepth: 0,
      onStructure: true,
    };
  }

  const springDist = Math.hypot(x - CANYON_CENTER_X, z - CANYON_CENTER_Z);
  const inSpring = springDist < 10.5;
  const inLagoonBounds = isLagoonWaterPoint(x, z);
  const inCoastBounds = isCoastWaterPoint(x, z);

  if (!inSpring && !inLagoonBounds && !inCoastBounds) {
    return { floorY, waterSurfaceY: WATER_LEVEL, waterDepth: 0, onStructure: false };
  }

  const baseWaterY = getWaterLevelAt(x, z, coastalTideOffset);
  const waveY = inSpring
    ? Math.sin(x * 0.6 + elapsed * 1.4) * 0.012
    : Math.sin(x * 0.42 + elapsed * 1.9) * 0.035 +
      Math.cos(z * 0.48 + elapsed * 1.5) * 0.035 +
      Math.sin((x - z) * 0.65 + elapsed * 2.3) * 0.015;
  const waterSurfaceY = baseWaterY + waveY;
  const waterDepth = Math.max(0, waterSurfaceY - floorY);

  return { floorY, waterSurfaceY, waterDepth, onStructure: false };
}

/**
 * Compute vertical Y position for coastal props and benthic species:
 * - Benthic fauna (`estrella_mar`, `cangrejo_violinista`) remain anchored to seabed (`groundHeightAt`)
 *   so high tide submerges them and low tide exposes them on sand.
 * - Floating `ghost_net` props ride the coastal tide and settle on dry sand at low tide.
 */
export function getCoastalObjectY(
  kind: 'benthic' | 'ghost_net',
  x: number,
  z: number,
  elapsed: number,
  coastalTideOffset = 0,
): number {
  const floorY = groundHeightAt(x, z);
  if (kind === 'benthic') {
    return floorY;
  }
  const waterY = getWaterLevelAt(x, z, coastalTideOffset);
  return Math.max(floorY, waterY - 0.05) + Math.sin(elapsed * 2.0 + x) * 0.04;
}
