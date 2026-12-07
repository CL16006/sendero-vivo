import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { GlobalEventScheduler } from './eventScheduler';

describe('GlobalEventScheduler', () => {
  it('rotates through marea -> tormenta_bioluminiscente -> pulso_volcanico across full lifecycles', () => {
    const scheduler = new GlobalEventScheduler({
      idleIntervalSec: 10,
      noticeDurationSec: 5,
      activeDurationSec: 20,
      postDurationSec: 8,
    });

    assert.equal(scheduler.getSnapshot(), null);

    // 1. Enter marea aviso
    const s1 = scheduler.advance(10);
    assert.equal(s1.snapshot?.id, 'marea');
    assert.equal(s1.snapshot?.phase, 'aviso');
    assert.equal(s1.phaseChangedTo, 'aviso');

    // 2. Enter marea activo
    const s2 = scheduler.advance(5);
    assert.equal(s2.snapshot?.phase, 'activo');
    assert.equal(s2.weatherEffect, undefined);

    // 3. Enter marea post_evento
    const s3 = scheduler.advance(20);
    assert.equal(s3.snapshot?.phase, 'post_evento');

    // 4. Return to inactivo
    const s4 = scheduler.advance(8);
    assert.equal(s4.snapshot, null);
    assert.equal(s4.phaseChangedTo, 'inactivo');

    // 5. Next idle interval triggers tormenta_bioluminiscente
    const s5 = scheduler.advance(10);
    assert.equal(s5.snapshot?.id, 'tormenta_bioluminiscente');
    assert.equal(s5.snapshot?.phase, 'aviso');
    assert.equal(scheduler.shouldPauseAutoWeatherTimer(), true);

    // 6. Storm activo forces rain
    const s6 = scheduler.advance(5);
    assert.equal(s6.snapshot?.phase, 'activo');
    assert.deepEqual(s6.weatherEffect, { weather: 'lluvia' });
    assert.equal(scheduler.shouldPauseAutoWeatherTimer(), true);

    // 7. Storm post_evento switches to clear + 8s postRainTimerSec
    const s7 = scheduler.advance(20);
    assert.equal(s7.snapshot?.phase, 'post_evento');
    assert.deepEqual(s7.weatherEffect, { weather: 'despejado', postRainTimerSec: 8 });
    assert.equal(scheduler.shouldPauseAutoWeatherTimer(), false);

    // 8. Return to idle, then trigger pulso_volcanico
    scheduler.advance(8);
    const s8 = scheduler.advance(10);
    assert.equal(s8.snapshot?.id, 'pulso_volcanico');
  });

  it('queues manual rain while another event is running without interrupting it', () => {
    const scheduler = new GlobalEventScheduler({
      idleIntervalSec: 10,
      noticeDurationSec: 4,
      activeDurationSec: 10,
      postDurationSec: 5,
    });

    scheduler.advance(10); // marea aviso
    const decision = scheduler.handleManualWeather('lluvia');
    assert.equal(decision.applyWeatherImmediately, true);
    assert.equal(decision.snapshot?.id, 'marea');

    // Finish marea: queued storm launches immediately without waiting idleIntervalSec
    scheduler.advance(4);
    scheduler.advance(10);
    const afterPost = scheduler.advance(5);
    assert.equal(afterPost.snapshot?.id, 'tormenta_bioluminiscente');
    assert.equal(afterPost.snapshot?.phase, 'aviso');
  });

  it('handles manual weather cancellation cleanly during aviso vs activo', () => {
    const scheduler = new GlobalEventScheduler({
      idleIntervalSec: 10,
      noticeDurationSec: 5,
      activeDurationSec: 20,
      postDurationSec: 45,
    });

    // Manual rain starts storm in aviso
    const startDecision = scheduler.handleManualWeather('lluvia');
    assert.equal(startDecision.snapshot?.id, 'tormenta_bioluminiscente');
    assert.equal(startDecision.snapshot?.phase, 'aviso');

    // Cancel during aviso -> returns directly to inactivo with 0 postRainTimer
    const cancelNotice = scheduler.handleManualWeather('despejado');
    assert.equal(cancelNotice.snapshot, null);
    assert.equal(cancelNotice.postRainTimerSec, 0);

    // Start again and advance into activo, then cancel -> enters post_evento (45s)
    scheduler.handleManualWeather('lluvia');
    scheduler.advance(5);
    assert.equal(scheduler.getSnapshot()?.phase, 'activo');

    const cancelActive = scheduler.handleManualWeather('niebla');
    assert.equal(cancelActive.snapshot?.phase, 'post_evento');
    assert.equal(cancelActive.postRainTimerSec, 45);
  });

  it('amplifies coastal tide only during marea event', () => {
    const scheduler = new GlobalEventScheduler({
      idleIntervalSec: 10,
      noticeDurationSec: 5,
      activeDurationSec: 20,
      postDurationSec: 5,
    });

    // Elapsed at wave peak: sin(t * 0.22) == 1 when t = (PI/2) / 0.22
    const peakElapsed = (Math.PI / 2) / 0.22;
    assert.ok(Math.abs(scheduler.getCoastalTideOffset(peakElapsed) - 0.12) < 1e-6);

    scheduler.advance(10); // marea aviso
    assert.ok(Math.abs(scheduler.getCoastalTideOffset(peakElapsed) - 0.28) < 1e-6);

    scheduler.advance(5); // marea activo
    assert.ok(Math.abs(scheduler.getCoastalTideOffset(peakElapsed) - 0.45) < 1e-6);
  });
});
