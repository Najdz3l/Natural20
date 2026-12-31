// Wspólne klocki Web Audio. Krytyki i akcje są z nich syntezowane, rzut to nagrania (throws.ts).

const VOLUME = 0.6;
let context: AudioContext | null = null;
let output: GainNode;
let noise: AudioBuffer;

/** Dla szkiców z effects.ts; `null` przed odblokowaniem */
export const getContext = (): AudioContext | null => context;
export const getOutput = (): GainNode | null => (context ? output : null);

/** Przeglądarka pozwala włączyć dźwięk tylko w reakcji na dotknięcie, więc wywołuje to przycisk rzutu */
export const unlockAudio = (): void => {
  if (typeof AudioContext === "undefined") return;
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.gain.value = VOLUME;
    output.connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 0.2, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state !== "running") void context.resume();
};

// Domyślnie szybkie wejście i wykładnicze wygaszenie, jak przy uderzeniu.
// Dłuższe `attack` i `hold` dają dźwięk dęty albo pomruk.
type Shape = { start: number; length: number; peak: number; attack?: number; hold?: number };

const envelope = (ctx: AudioContext, { start, length, peak, attack = 0.002, hold = 0 }: Shape): GainNode => {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  if (hold) gain.gain.setValueAtTime(peak, start + attack + hold);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
  gain.connect(output);
  return gain;
};

export type Tone = Shape & { type: OscillatorType; from: number; to?: number };

export const tone = (ctx: AudioContext, { type, from, to, ...shape }: Tone, cutoff?: number) => {
  const { start, length } = shape;
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  if (to) oscillator.frequency.exponentialRampToValueAtTime(to, start + length);
  const gain = envelope(ctx, shape);
  if (cutoff) {
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = cutoff;
    oscillator.connect(filter).connect(gain);
  } else oscillator.connect(gain);
  oscillator.start(start);
  oscillator.stop(start + length);
};

export type Burst = Shape & { frequency: number; to?: number; q: number };

export const burst = (ctx: AudioContext, { frequency, to, q, ...shape }: Burst) => {
  const { start, length } = shape;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  // Bufor szumu jest krótki, a szelest i pomruk trwają dłużej
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(frequency, start);
  if (to) filter.frequency.exponentialRampToValueAtTime(to, start + length);
  filter.Q.value = q;
  source.connect(filter).connect(envelope(ctx, shape));
  source.start(start);
  source.stop(start + length);
};

// Drewniany blat dźwięczy kilkoma nieharmonicznymi tonami, wyższe gasną szybciej.
// Środkowe pasmo jest najmocniejsze, bo głośnik telefonu prawie nie oddaje niskich tonów.
const WOOD_MODES = [
  { ratio: 1, level: 0.45, decay: 1 },
  { ratio: 2.57, level: 0.55, decay: 0.7 },
  { ratio: 4.95, level: 0.25, decay: 0.4 },
];

export const knock = (ctx: AudioContext, start: number, pitch: number, peak: number, length: number) => {
  // Twarda krawędź kości: bardzo krótki trzask
  burst(ctx, { frequency: 3000, q: 1.5, start, length: 0.008, peak: peak * 0.3 });
  // Głuche uderzenie w deskę
  burst(ctx, { frequency: pitch * 2.2, q: 1.2, start, length: length * 0.6, peak: peak * 0.5 });
  for (const { ratio, level, decay } of WOOD_MODES) {
    tone(ctx, { type: "sine", from: pitch * ratio, start, length: length * decay, peak: peak * level });
  }
};
