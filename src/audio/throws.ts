// Rzut z nagrań: im więcej kości, tym więcej nałożonych na siebie rzutów.
// Wszystkie kości lecą prawie naraz.
import { getContext, getOutput } from "./sounds";

export type Layer = { sample: number; at: number; rate: number; gain: number };

const SAMPLES = Object.values(
  import.meta.glob<string>("./samples/*.mp3", { eager: true, query: "?url", import: "default" }),
);
/** Nagrania są dużo głośniejsze od syntezy */
const GAIN = 0.75;
/** Więcej warstw to już tylko szum */
const MAX_LAYERS = 7;
/** Najpóźniejsza warstwa rusza po tylu sekundach */
const SPREAD = 0.12;

export const planThrow = (count: number, random = Math.random): Layer[] => {
  // Warstw przybywa coraz wolniej: 1 kość to 1, 4 to 3, 12 to 5, 30 i więcej to 7
  const layers = Math.max(1, Math.min(MAX_LAYERS, Math.round(Math.sqrt(count) * 1.4)));
  const spread = SPREAD * Math.min(1, (layers - 1) / (MAX_LAYERS - 1));
  const first = Math.floor(random() * SAMPLES.length);
  return Array.from({ length: layers }, (_, i) => ({
    sample: (first + i) % SAMPLES.length,
    at: i && spread * ((i - 1 + random()) / (layers - 1)),
    // Inna prędkość, żeby to samo nagranie nie brzmiało jak echo
    rate: layers === 1 ? 1 : 0.88 + random() * 0.28,
    // Wiele warstw razem nie może być dużo głośniejsze od jednej
    gain: GAIN / Math.sqrt(1 + (layers - 1) * 0.5),
  }));
};

let buffers: Promise<AudioBuffer[]> | null = null;

const load = (context: AudioContext) =>
  Promise.all(SAMPLES.map(async (url) => context.decodeAudioData(await (await fetch(url)).arrayBuffer())));

export const playThrow = (count: number): void => {
  const context = getContext();
  const output = getOutput();
  if (!context || !output) return;
  buffers ??= load(context);
  buffers
    .then((decoded) => {
      const start = context.currentTime + 0.02;
      for (const { sample, at, rate, gain } of planThrow(count)) {
        const source = context.createBufferSource();
        source.buffer = decoded[sample] as AudioBuffer;
        source.playbackRate.value = rate;
        const volume = context.createGain();
        volume.gain.value = gain;
        source.connect(volume).connect(output);
        source.start(start + at);
      }
    })
    // Nieudane pobranie spróbuje się jeszcze raz przy następnym rzucie
    .catch(() => (buffers = null));
};
