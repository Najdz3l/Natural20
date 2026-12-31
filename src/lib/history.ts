import { type Die, isSides, MAX_MOD, type Roll } from "./dice.ts";

export const HISTORY_SIZE = 100;

export type Day = { key: string; time: number; rolls: Roll[] };

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const isDie = (die: unknown): die is Die => {
  if (!isRecord(die)) return false;
  const { sides, value, dropped } = die;
  return (
    isSides(sides) &&
    Number.isInteger(value) &&
    Number(value) >= 1 &&
    Number(value) <= sides &&
    typeof dropped === "boolean"
  );
};

export const isRoll = (roll: unknown): roll is Roll => {
  if (!isRecord(roll)) return false;
  const { time, mod, dice } = roll;
  return (
    Number.isInteger(time) &&
    Number.isInteger(mod) &&
    Math.abs(Number(mod)) <= MAX_MOD &&
    Array.isArray(dice) &&
    dice.length > 0 &&
    dice.every(isDie)
  );
};

const dayKey = (time: number): string => new Date(time).toDateString();

// Po cofnięciu zegara rzuty z jednego dnia nie muszą stać obok siebie, więc grupa jest szukana po dacie
export const groupByDay = (history: Roll[]): Day[] => {
  const days = new Map<string, Day>();
  for (const roll of history) {
    const key = dayKey(roll.time);
    const day = days.get(key);
    if (day) day.rolls.push(roll);
    else days.set(key, { key, time: roll.time, rolls: [roll] });
  }
  return [...days.values()];
};

export const relativeDay = (time: number, now: number): "today" | "yesterday" | null => {
  if (dayKey(time) === dayKey(now)) return "today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return dayKey(time) === yesterday.toDateString() ? "yesterday" : null;
};
