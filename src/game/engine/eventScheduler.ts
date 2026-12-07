import {
  ActiveEventSnapshot,
  BiomeId,
  GlobalEventId,
  GlobalEventPhase,
  WeatherType,
} from '../types';

const EVENT_ROTATION: readonly GlobalEventId[] = [
  'marea',
  'tormenta_bioluminiscente',
  'pulso_volcanico',
] as const;

interface GlobalEventMeta {
  title: string;
  affectedBiomes: BiomeId[];
  hint: string;
}

export const GLOBAL_EVENT_META: Record<GlobalEventId, GlobalEventMeta> = {
  marea: {
    title: 'Marea Viva / Bajamar',
    affectedBiomes: ['costa'],
    hint: 'Pozas y arena costera cambian con la marea',
  },
  tormenta_bioluminiscente: {
    title: 'Tormenta Bioluminiscente',
    affectedBiomes: ['bosque', 'humedal', 'claro'],
    hint: 'Especies de lluvia y nocturnas emergen en la ventana',
  },
  pulso_volcanico: {
    title: 'Pulso Geotérmico',
    affectedBiomes: ['volcan', 'canon'],
    hint: 'Fumarolas y rastros termales intensificados',
  },
};

export interface EventSchedulerConfig {
  idleIntervalSec?: number;
  noticeDurationSec?: number;
  activeDurationSec?: number;
  postDurationSec?: number;
}

export interface EventWeatherEffect {
  weather: WeatherType;
  postRainTimerSec?: number;
}

export interface EventStepResult {
  snapshot: ActiveEventSnapshot | null;
  weatherEffect?: EventWeatherEffect;
  phaseChangedTo?: GlobalEventPhase;
}

export interface ManualWeatherDecision {
  applyWeatherImmediately: boolean;
  postRainTimerSec?: number;
  snapshot: ActiveEventSnapshot | null;
}

/**
 * Deterministic single-slot state machine for Sendero Vivo's 3 global events.
 *
 * State transitions:
 *   [inactivo] --(idleIntervalSec or manual rain)--> [aviso (12s)]
 *       ^                                                  |
 *       | (early cancel to clear/fog)                      v
 *       |                                              [activo (75s)]
 *       |                                                  |
 *       +--- [post_evento (45s, postRainTimer=45)] <-------+
 */
export class GlobalEventScheduler {
  private readonly idleIntervalSec: number;
  private readonly noticeDurationSec: number;
  private readonly activeDurationSec: number;
  private readonly postDurationSec: number;

  private activeId: GlobalEventId | null = null;
  private phase: GlobalEventPhase = 'inactivo';
  private phaseRemainingSec = 0;
  private idleCooldownSec: number;
  private rotationIdx = 0;
  private queuedId: GlobalEventId | null = null;

  constructor(config: EventSchedulerConfig = {}) {
    this.idleIntervalSec = config.idleIntervalSec ?? 180;
    this.noticeDurationSec = config.noticeDurationSec ?? 12;
    this.activeDurationSec = config.activeDurationSec ?? 75;
    this.postDurationSec = config.postDurationSec ?? 45;
    this.idleCooldownSec = this.idleIntervalSec;
  }

  public getSnapshot(): ActiveEventSnapshot | null {
    if (!this.activeId || this.phase === 'inactivo') return null;
    const meta = GLOBAL_EVENT_META[this.activeId];
    return {
      id: this.activeId,
      title: meta.title,
      phase: this.phase,
      remainingSec: Math.max(0, this.phaseRemainingSec),
      affectedBiomes: meta.affectedBiomes,
      hint: meta.hint,
    };
  }

  /** True when the storm event currently owns the weather channel. */
  public shouldPauseAutoWeatherTimer(): boolean {
    return (
      this.activeId === 'tormenta_bioluminiscente' &&
      (this.phase === 'aviso' || this.phase === 'activo')
    );
  }

  /** Advance timers by `delta` seconds and emit phase/weather intents. */
  public advance(delta: number): EventStepResult {
    if (delta <= 0) {
      return { snapshot: this.getSnapshot() };
    }

    if (this.phase === 'inactivo') {
      this.idleCooldownSec -= delta;
      if (this.idleCooldownSec <= 0) {
        const nextId = this.queuedId ?? EVENT_ROTATION[this.rotationIdx % EVENT_ROTATION.length];
        if (!this.queuedId) {
          this.rotationIdx = (this.rotationIdx + 1) % EVENT_ROTATION.length;
        }
        this.queuedId = null;
        return this.startEvent(nextId);
      }
      return { snapshot: null };
    }

    this.phaseRemainingSec -= delta;
    if (this.phaseRemainingSec > 0) {
      return { snapshot: this.getSnapshot() };
    }

    if (this.phase === 'aviso') {
      this.phase = 'activo';
      this.phaseRemainingSec = this.activeDurationSec;
      const weatherEffect: EventWeatherEffect | undefined =
        this.activeId === 'tormenta_bioluminiscente' ? { weather: 'lluvia' } : undefined;
      return {
        snapshot: this.getSnapshot(),
        weatherEffect,
        phaseChangedTo: 'activo',
      };
    }

    if (this.phase === 'activo') {
      this.phase = 'post_evento';
      this.phaseRemainingSec = this.postDurationSec;
      const weatherEffect: EventWeatherEffect | undefined =
        this.activeId === 'tormenta_bioluminiscente'
          ? { weather: 'despejado', postRainTimerSec: this.postDurationSec }
          : undefined;
      return {
        snapshot: this.getSnapshot(),
        weatherEffect,
        phaseChangedTo: 'post_evento',
      };
    }

    // post_evento -> inactivo (or immediately trigger queued event if waiting)
    this.activeId = null;
    this.phase = 'inactivo';
    this.phaseRemainingSec = 0;
    this.idleCooldownSec = this.idleIntervalSec;
    if (this.queuedId) {
      const nextQueued = this.queuedId;
      this.queuedId = null;
      return this.startEvent(nextQueued);
    }
    return {
      snapshot: null,
      phaseChangedTo: 'inactivo',
    };
  }

  /** Handle user-triggered weather changes from the bottom dock. */
  public handleManualWeather(weather: WeatherType): ManualWeatherDecision {
    if (weather === 'lluvia') {
      if (this.phase === 'inactivo') {
        this.startEvent('tormenta_bioluminiscente');
        return {
          applyWeatherImmediately: true,
          snapshot: this.getSnapshot(),
        };
      }
      if (this.activeId !== 'tormenta_bioluminiscente') {
        this.queuedId = 'tormenta_bioluminiscente';
      }
      return {
        applyWeatherImmediately: true,
        snapshot: this.getSnapshot(),
      };
    }

    // User selected 'despejado' or 'niebla'
    if (this.activeId === 'tormenta_bioluminiscente') {
      if (this.phase === 'aviso') {
        this.activeId = null;
        this.phase = 'inactivo';
        this.phaseRemainingSec = 0;
        this.idleCooldownSec = this.idleIntervalSec;
        return {
          applyWeatherImmediately: true,
          postRainTimerSec: 0,
          snapshot: null,
        };
      }
      if (this.phase === 'activo') {
        this.phase = 'post_evento';
        this.phaseRemainingSec = this.postDurationSec;
        return {
          applyWeatherImmediately: true,
          postRainTimerSec: this.postDurationSec,
          snapshot: this.getSnapshot(),
        };
      }
    }

    return {
      applyWeatherImmediately: true,
      snapshot: this.getSnapshot(),
    };
  }

  /** Compute vertical coastal tide offset (meters) based on elapsed time and event state. */
  public getCoastalTideOffset(elapsed: number): number {
    const wave = Math.sin(elapsed * 0.22);
    if (this.activeId !== 'marea') {
      return wave * 0.12;
    }
    if (this.phase === 'activo') {
      return wave * 0.45;
    }
    if (this.phase === 'aviso' || this.phase === 'post_evento') {
      return wave * 0.28;
    }
    return wave * 0.12;
  }

  private startEvent(id: GlobalEventId): EventStepResult {
    this.activeId = id;
    this.phase = 'aviso';
    this.phaseRemainingSec = this.noticeDurationSec;
    return {
      snapshot: this.getSnapshot(),
      phaseChangedTo: 'aviso',
    };
  }
}
