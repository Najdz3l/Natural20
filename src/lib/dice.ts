export const BASIC_DICE = [4, 6, 8, 10, 12, 20] as const;
export const EXTRA_DICE = [2, 3, 100] as const;
export const ALL_DICE = [2, 3, 4, 6, 8, 10, 12, 20, 100] as const;
export const MAX_DICE = 100;
export const MAX_MOD = 99;

export type Sides = (typeof ALL_DICE)[number];
export type Pool = Partial<Record<Sides, number>>;
export type RollMode = "normal" | "adv" | "dis";
export type Die = { sides: Sides; value: number; dropped: boolean };
export type Roll = { time: number; mod: number; dice: Die[] };
export type Critical = "crit" | "fail" | null;
/** Liczba od 1 do `sides` */
export type Random = (sides: number) => number;

export const isSides = (value: unknown): value is Sides => (ALL_DICE as readonly unknown[]).includes(value);

// Odrzucanie nadmiaru, żeby każda ścianka miała tę samą szansę
export const secureRandom: Random = (sides) => {
  const limit = Math.floor(2 ** 32 / sides) * sides;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while ((buffer[0] as number) >= limit);
  return 1 + ((buffer[0] as number) % sides);
};

export const poolSize = (pool: Pool): number => ALL_DICE.reduce<number>((sum, sides) => sum + (pool[sides] ?? 0), 0);

export const addToPool = (pool: Pool, sides: Sides): Pool =>
  poolSize(pool) >= MAX_DICE ? pool : { ...pool, [sides]: (pool[sides] ?? 0) + 1 };

export const removeFromPool = (pool: Pool, sides: Sides): Pool =>
  pool[sides] ? { ...pool, [sides]: pool[sides] - 1 } : pool;

/** Pula z zapisu: tylko znane kości i dodatnie liczby, a za duża w całości odpada */
export const readPool = (saved: unknown): Pool => {
  if (typeof saved !== "object" || saved === null) return {};
  const counts = saved as Record<string, unknown>;
  const pool: Pool = {};
  for (const sides of ALL_DICE) {
    const count = counts[sides];
    if (typeof count === "number" && Number.isInteger(count) && count > 0) pool[sides] = count;
  }
  return poolSize(pool) <= MAX_DICE ? pool : {};
};

export const clampMod = (mod: number): number => Math.max(-MAX_MOD, Math.min(MAX_MOD, mod));

export const rollDice = (pool: Pool, mod: number, mode: RollMode, time: number, random = secureRandom): Roll => {
  const dice: Die[] = [];
  for (const sides of ALL_DICE) {
    for (let i = 0; i < (pool[sides] ?? 0); i++) {
      const value = random(sides);
      if (sides !== 20 || mode === "normal") {
        dice.push({ sides, value, dropped: false });
        continue;
      }
      const other = random(sides);
      const isFirstKept = mode === "adv" ? value >= other : value <= other;
      // Liczący się wynik idzie pierwszy, żeby w rozpisaniu odrzucony stał zaraz za nim
      const [kept, rejected] = isFirstKept ? [value, other] : [other, value];
      dice.push({ sides, value: kept, dropped: false }, { sides, value: rejected, dropped: true });
    }
  }
  return { time, mod, dice };
};

export const rollTotal = ({ dice, mod }: Roll): number =>
  dice.reduce((sum, die) => sum + (die.dropped ? 0 : die.value), mod);

export const criticalOf = ({ sides, value, dropped }: Die): Critical => {
  if (sides !== 20 || dropped) return null;
  if (value === 20) return "crit";
  return value === 1 ? "fail" : null;
};

/** Krytyk całego rzutu: tylko gdy liczy się dokładnie jedna kość */
export const rollCritical = ({ dice }: Roll): Critical => {
  const [first, ...rest] = dice.filter((die) => !die.dropped);
  return first && !rest.length ? criticalOf(first) : null;
};

/** Zapis w stylu "3d8 + 2d6 − 1"; nazwę kości podaje wywołujący, bo zależy od języka */
export const formatPool = (pool: Pool, mod: number, dieName: (sides: Sides) => string): string => {
  const parts = ALL_DICE.filter((sides) => pool[sides]).map((sides) => `${pool[sides]}${dieName(sides)}`);
  if (!parts.length) return "";
  const text = parts.join(" + ");
  if (!mod) return text;
  return mod > 0 ? `${text} + ${mod}` : `${text} − ${-mod}`;
};

export const poolOfRoll = ({ dice }: Roll): Pool =>
  dice.reduce<Pool>((pool, { sides, dropped }) => (dropped ? pool : { ...pool, [sides]: (pool[sides] ?? 0) + 1 }), {});
