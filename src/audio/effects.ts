// Sygnały krytyków i dźwięki akcji
import type { Critical } from "@/lib/dice";
import { burst, getContext, knock, tone } from "./sounds";

/** Krytyk trwa około sekundy, więc drugi sygnał czeka, aż pierwszy wybrzmi */
const CRIT_LENGTH = 1.2;

type Effect = (ctx: AudioContext, start: number) => void;

const drum = (ctx: AudioContext, start: number, peak: number) => {
  tone(ctx, { type: "sine", from: 140, to: 55, start, length: 0.45, peak });
  burst(ctx, { frequency: 240, q: 0.8, start, length: 0.12, peak: peak * 0.7 });
};

// Dzwon: składowe nieharmoniczne, wyższe gasną szybciej
const bell = (ctx: AudioContext, start: number, frequency: number, length: number, peak: number) => {
  [1, 2.76, 5.4].forEach((ratio, i) =>
    tone(ctx, { type: "sine", from: frequency * ratio, start, length: length / (i + 1), peak: peak / (i + 1) }),
  );
};

const define = <Name extends string>(effects: Record<Name, Effect>) => effects;

export const EFFECTS = define({
  crit: (ctx, start) => {
    [587.33, 739.99, 880, 1174.66, 1479.98, 1760].forEach((frequency, i) =>
      bell(ctx, start + i * 0.07, frequency, 0.8, 0.22),
    );
    burst(ctx, { frequency: 2500, to: 8000, q: 3, start, length: 1, peak: 0.25, attack: 0.4 });
    for (let i = 0; i < 8; i++) bell(ctx, start + 0.45 + i * 0.08, 2093 + ((i * 5) % 8) * 180, 0.3, 0.07);
  },
  fail: (ctx, start) => {
    drum(ctx, start, 0.6);
    for (const [frequency, peak] of [
      [98, 0.35],
      [139, 0.25],
      [207, 0.2],
      [311, 0.14],
      [433, 0.1],
    ] as const) {
      tone(ctx, { type: "sine", from: frequency, to: frequency * 0.97, start, length: 1.8, peak, attack: 0.02 });
    }
  },
  add: (ctx, start) => knock(ctx, start, 320, 0.45, 0.06),
  remove: (ctx, start) => knock(ctx, start, 190, 0.45, 0.07),
  clear: (ctx, start) => {
    [300, 260, 215, 175].forEach((pitch, i) => knock(ctx, start + i * 0.045, pitch, 0.35, 0.06));
  },
  // Brzęk monety
  up: (ctx, start) => bell(ctx, start, 1568, 0.18, 0.2),
  down: (ctx, start) => bell(ctx, start, 1046.5, 0.18, 0.2),
  normal: (ctx, start) => knock(ctx, start, 250, 0.35, 0.05),
  advantage: (ctx, start) => {
    bell(ctx, start, 659.25, 0.25, 0.22);
    bell(ctx, start + 0.09, 987.77, 0.4, 0.22);
  },
  disadvantage: (ctx, start) => {
    bell(ctx, start, 493.88, 0.25, 0.22);
    bell(ctx, start + 0.09, 329.63, 0.4, 0.25);
  },
  // Szelest pergaminu
  page: (ctx, start) => {
    burst(ctx, { frequency: 1800, to: 4500, q: 0.9, start, length: 0.22, peak: 0.35, attack: 0.08 });
  },
  tap: (ctx, start) => burst(ctx, { frequency: 2200, q: 2, start, length: 0.025, peak: 0.8 }),
});

export type EffectName = keyof typeof EFFECTS;

export const playEffect = (name: EffectName, delay = 0.02): void => {
  const context = getContext();
  if (context) EFFECTS[name](context, context.currentTime + delay);
};

/** Sygnały po wylądowaniu; gdy są i 20, i 1, grają po kolei */
export const playCriticals = (criticals: Critical[], delay = 0.15): void => {
  if (criticals.includes("crit")) {
    playEffect("crit", delay);
    delay += CRIT_LENGTH;
  }
  if (criticals.includes("fail")) playEffect("fail", delay);
};
