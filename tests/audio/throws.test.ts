import { expect, test } from "vitest";
import { planThrow } from "@/audio/throws";

const half = () => 0.5;

test("adds layers with more dice, up to a limit", () => {
  const sizes = [1, 4, 12, 30, 100].map((count) => planThrow(count, half).length);

  expect(sizes).toEqual([1, 3, 5, 7, 7]);
});

test("starts all layers at almost the same moment", () => {
  expect(Math.max(...planThrow(100, half).map(({ at }) => at))).toBeLessThanOrEqual(0.12);
});
