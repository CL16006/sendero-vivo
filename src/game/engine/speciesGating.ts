import {
  ActiveEventSnapshot,
  BiomeId,
  SpeciesDefinition,
  TimeOfDay,
  WeatherType,
} from '../types';

export interface SpeciesGatingContext {
  praderaRestored: boolean;
  canonRestored: boolean;
  weather: WeatherType;
  postRainTimer: number;
  timeOfDay: TimeOfDay;
  biomeDisturbance: Record<BiomeId, number>;
  activeEvent: ActiveEventSnapshot | null;
}

/**
 * Pure predicate returning a Spanish user-facing lock reason if a species
 * cannot currently be scanned, or `null` if it is active and scannable.
 *
 * During an active or post-event `tormenta_bioluminiscente`, affected biomes
 * (`bosque`, `humedal`, `claro`) temporarily lift `requiresPostRain` and
 * `activeTimes` gating so rare post-rain and nocturnal species emerge.
 */
export function evaluateSpeciesBlockedReason(
  def: SpeciesDefinition,
  ctx: SpeciesGatingContext,
): string | null {
  if (def.requiresRestorationBiome) {
    const restored =
      def.requiresRestorationBiome === 'pradera'
        ? ctx.praderaRestored
        : def.requiresRestorationBiome === 'canon'
          ? ctx.canonRestored
          : true;
    if (!restored) {
      if (def.requiresRestorationBiome === 'pradera') {
        return `${def.name}: erradica al menos 3 malezas invasoras para restaurar su hábitat floral.`;
      }
      if (def.requiresRestorationBiome === 'canon') {
        return `${def.name}: despeja los respiraderos geotérmicos del cañón para que regrese.`;
      }
    }
  }

  const inStormBioluminescentWindow =
    ctx.activeEvent?.id === 'tormenta_bioluminiscente' &&
    (ctx.activeEvent.phase === 'activo' || ctx.activeEvent.phase === 'post_evento') &&
    ctx.activeEvent.affectedBiomes.includes(def.biome);

  if (
    def.requiresPostRain &&
    ctx.weather !== 'lluvia' &&
    ctx.postRainTimer <= 0 &&
    !inStormBioluminescentWindow
  ) {
    return `${def.name}: solo brota con clima de Lluvia o justo después de llover.`;
  }

  if (
    def.activeTimes &&
    !def.activeTimes.includes(ctx.timeOfDay) &&
    !inStormBioluminescentWindow
  ) {
    return `${def.name}: especie nocturna/crepuscular (cambia a Tarde, Noche o usa una Cámara Trampa).`;
  }

  if (def.behavior === 'esquiva' && (ctx.biomeDisturbance[def.biome] ?? 0) >= 78) {
    return `${def.name}: fauna oculta por exceso de ruido o alteración en la zona. Espera o agáchate.`;
  }

  return null;
}
