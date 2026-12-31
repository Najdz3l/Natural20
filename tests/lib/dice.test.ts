import { describe, expect, test } from "vitest";
import {
  addToPool,
  ALL_DICE,
  criticalOf,
  formatPool,
  MAX_DICE,
  poolOfRoll,
  poolSize,
  removeFromPool,
  rollDice,
  rollTotal,
  secureRandom,
} from "@/lib/dice";

const sequence = (...values: number[]) => {
  let i = 0;
  return () => values[i++] as number;
};
const name = (sides: number) => `d${sides}`;

describe("secureRandom", () => {
  test.each(ALL_DICE)("stays within a d%i", (sides) => {
    const values = Array.from({ length: 300 }, () => secureRandom(sides));

    expect(values.every((value) => Number.isInteger(value) && value >= 1 && value <= sides)).toBe(true);
  });
});

describe("pool", () => {
  test("never goes over the limit", () => {
    expect(poolSize(addToPool({ 6: MAX_DICE }, 8))).toBe(MAX_DICE);
  });

  test("never goes below zero", () => {
    expect(removeFromPool({}, 6)).toEqual({});
  });

  test("is written with the modifier", () => {
    expect(formatPool({ 8: 3, 6: 2 }, -1, name)).toBe("2d6 + 3d8 − 1");
    expect(formatPool({}, 4, name)).toBe("");
  });
});

describe("rolling", () => {
  test("adds up the dice and the modifier", () => {
    const roll = rollDice({ 8: 3 }, 0, "normal", 0, sequence(4, 4, 7));

    expect(roll.dice.map((die) => die.value)).toEqual([4, 4, 7]);
    expect(rollTotal(roll)).toBe(15);
  });

  test.each([
    ["adv", 17, 3],
    ["dis", 3, 17],
  ] as const)("with %s counts %i and drops %i", (mode, kept, dropped) => {
    const roll = rollDice({ 20: 1 }, 2, mode, 0, sequence(3, 17));

    expect(roll.dice).toEqual([
      { sides: 20, value: kept, dropped: false },
      { sides: 20, value: dropped, dropped: true },
    ]);
    expect(rollTotal(roll)).toBe(kept + 2);
    expect(poolOfRoll(roll)).toEqual({ 20: 1 });
  });

  test("marks only a counted natural 20 or 1 on a d20", () => {
    expect(criticalOf({ sides: 20, value: 20, dropped: false })).toBe("crit");
    expect(criticalOf({ sides: 20, value: 1, dropped: false })).toBe("fail");
    expect(criticalOf({ sides: 20, value: 20, dropped: true })).toBeNull();
    expect(criticalOf({ sides: 100, value: 20, dropped: false })).toBeNull();
  });
});
