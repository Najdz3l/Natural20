import { afterEach, expect, test, vi } from "vitest";

const started = vi.fn();
const clock = 1;

const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() });
const node = () => {
  const self = {
    gain: param(),
    frequency: param(),
    Q: param(),
    type: "",
    buffer: null,
    connect: (next: unknown) => next,
    start: started,
    stop: vi.fn(),
  };
  return self;
};

class FakeAudioContext {
  sampleRate = 100;
  state = "running";
  destination = node();
  get currentTime() {
    return clock;
  }
  createGain = node;
  createOscillator = node;
  createBiquadFilter = node;
  createBufferSource = node;
  createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
}

const load = async () => {
  vi.resetModules();
  return { sounds: await import("@/audio/sounds"), effects: await import("@/audio/effects") };
};

afterEach(() => {
  vi.unstubAllGlobals();
  started.mockClear();
});

test("stays silent without Web Audio", async () => {
  const { sounds, effects } = await load();

  sounds.unlockAudio();
  effects.playCriticals(["crit", "fail"]);

  expect(started).not.toHaveBeenCalled();
});

test("plays both critical signals one after the other", async () => {
  vi.stubGlobal("AudioContext", FakeAudioContext);
  const { sounds, effects } = await load();
  sounds.unlockAudio();

  effects.playCriticals(["fail", null, "crit"]);

  const times = started.mock.calls.map(([time]) => time as number);
  expect(Math.max(...times)).toBeGreaterThan(Math.min(...times) + 0.9);
});
