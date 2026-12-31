import { describe, expect, test } from "vitest";
import { ALL_DICE, type Die, secureRandom, type Sides } from "@/lib/dice";
import { SHAPES } from "@/lib/geometry";
import { createScene, isSettled, type Scene, stepScene, topFace } from "@/lib/scene";

const settle = (scene: Scene) => {
  while (!isSettled(scene)) stepScene(scene);
  return scene;
};
const die = (sides: Sides, value: number): Die => ({ sides, value, dropped: false });

test("builds solids with the right number of faces", () => {
  expect([4, 6, 8, 10, 12, 20].map((id) => SHAPES[id as 4].faces.length)).toEqual([4, 6, 8, 10, 12, 20]);
});

describe("landing", () => {
  test.each(ALL_DICE.filter((sides) => sides !== 100))("shows the rolled value on a d%i", (sides) => {
    for (let value = 1; value <= sides; value++) {
      const [body] = settle(createScene([die(sides, value)], 360, 260, secureRandom)).bodies;

      expect(body?.labels[topFace(body)]).toBe(String(value));
    }
  });

  test.each([1, 7, 40, 99, 100])("shows %i on the two dice of a d100", (value) => {
    const { bodies } = settle(createScene([die(100, value)], 360, 260, secureRandom));
    const [tens, ones] = bodies.map((body) => Number(body.labels[topFace(body)]));

    expect((tens ?? 0) + (ones ?? 0) || 100).toBe(value);
  });
});

test("keeps the maximum pool on the table", () => {
  const dice = Array.from({ length: 100 }, () => die(20, 1));

  const { bodies } = settle(createScene(dice, 360, 260, secureRandom));

  expect(bodies.every(({ x, y }) => x >= 0 && x <= 360 && y >= 0 && y <= 260)).toBe(true);
});
