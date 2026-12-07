import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { SoundEngine } from './audio';

interface MockGainCalls {
  setTargetAtTimeCalls: number;
}

function createMockAudioWindow(stats: MockGainCalls) {
  class MockParam {
    setValueAtTime() {}
    setTargetAtTime() {
      stats.setTargetAtTimeCalls++;
    }
    linearRampToValueAtTime() {}
    exponentialRampToValueAtTime() {}
  }

  class MockNode {
    gain = new MockParam();
    frequency = new MockParam();
    Q = new MockParam();
    type = 'lowpass';
    buffer: unknown = null;
    loop = false;
    connect() {}
    disconnect() {}
    start() {}
    stop() {}
  }

  class MockAudioContext {
    currentTime = 0;
    sampleRate = 44100;
    state = 'running';
    destination = {};
    resume() {
      return Promise.resolve();
    }
    close() {
      return Promise.resolve();
    }
    createBuffer(_ch: number, len: number) {
      const arr = new Float32Array(len);
      return { getChannelData: () => arr };
    }
    createBufferSource() {
      return new MockNode();
    }
    createBiquadFilter() {
      return new MockNode();
    }
    createGain() {
      return new MockNode();
    }
    createOscillator() {
      return new MockNode();
    }
  }

  return { AudioContext: MockAudioContext };
}

describe('SoundEngine lifecycle and throttling', () => {
  const originalWindow = (globalThis as unknown as { window?: unknown }).window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as unknown as { window?: unknown }).window;
    } else {
      (globalThis as unknown as { window?: unknown }).window = originalWindow;
    }
  });

  it('auto-initializes ambience when unmuted after starting muted and throttles 60 FPS updates', () => {
    const stats: MockGainCalls = { setTargetAtTimeCalls: 0 };
    (globalThis as unknown as { window: unknown }).window = createMockAudioWindow(stats);

    const engine = new SoundEngine();
    engine.setMuted(true);
    engine.initAmbience(); // muted -> deferred
    assert.equal(stats.setTargetAtTimeCalls, 0);

    // Unmuting triggers initAmbience automatically
    engine.setMuted(false);
    engine.setBiomeSoundscape('costa', 60, null, 1000);
    const afterFirst = stats.setTargetAtTimeCalls;
    assert.ok(afterFirst >= 5);

    // Rapid calls within 250ms on same biome/event are throttled
    for (let i = 1; i <= 20; i++) {
      engine.setBiomeSoundscape('costa', 60, null, 1000 + i * 10);
    }
    assert.equal(stats.setTargetAtTimeCalls, afterFirst);
  });

  it('survives StrictMode dispose() and re-initializes cleanly on remount', () => {
    const stats: MockGainCalls = { setTargetAtTimeCalls: 0 };
    (globalThis as unknown as { window: unknown }).window = createMockAudioWindow(stats);

    const engine = new SoundEngine();
    engine.initAmbience();
    engine.dispose();

    // After dispose(), calling initAmbience() and setBiomeSoundscape() must work cleanly
    engine.initAmbience();
    engine.setBiomeSoundscape('bosque', 85, null, 2000);
    assert.ok(stats.setTargetAtTimeCalls >= 5);
  });
});
