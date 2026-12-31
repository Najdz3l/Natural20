import { expect, test } from "vitest";
import {
  addPreset,
  MAX_NAME,
  MAX_PINNED,
  MAX_PRESETS,
  type Preset,
  readPresets,
  removePreset,
  renamePreset,
  togglePin,
} from "@/lib/presets";

const preset = (id: number, extra: Partial<Preset> = {}): Preset => ({
  id,
  name: `Zestaw ${id}`,
  pool: { 20: 1 },
  mod: 5,
  pinned: false,
  ...extra,
});

const many = (count: number, extra: Partial<Preset> = {}) =>
  Array.from({ length: count }, (_, i) => preset(i + 1, extra));

test("adds a preset with a trimmed name and its own copy of the pool", () => {
  const pool = { 6: 8 };
  const [first, second] = addPreset([preset(3)], `  ${"a".repeat(80)}  `, pool, 0);

  expect(first).toEqual(preset(3));
  expect(second).toEqual({ id: 4, name: "a".repeat(MAX_NAME), pool: { 6: 8 }, mod: 0, pinned: false });
  expect(second?.pool).not.toBe(pool);
});

test("refuses a blank name, an empty pool and more than the limit", () => {
  const full = many(MAX_PRESETS);

  expect(addPreset([], "   ", { 20: 1 }, 0)).toEqual([]);
  expect(addPreset([], "Miecz", { 20: 0 }, 3)).toEqual([]);
  expect(addPreset(full, "Miecz", { 20: 1 }, 0)).toBe(full);
});

test("renames and removes, keeping the old name for a blank one", () => {
  expect(renamePreset([preset(1)], 1, "Miecz")[0]?.name).toBe("Miecz");
  expect(renamePreset([preset(1)], 1, "  ")[0]?.name).toBe("Zestaw 1");
  expect(removePreset([preset(1), preset(2)], 1)).toEqual([preset(2)]);
});

test("pins only up to the limit but always unpins", () => {
  const presets = [...many(MAX_PINNED, { pinned: true }), preset(9)];

  expect(togglePin(presets, 9)).toBe(presets);
  expect(togglePin(presets, 1)[0]?.pinned).toBe(false);
});

test("drops broken saved entries and keeps the limits", () => {
  const broken = [
    null,
    preset(1, { name: " " }),
    preset(2, { pool: {} }),
    preset(3, { mod: 1000 }),
    { ...preset(4), id: "4" },
  ];

  expect(readPresets("x")).toEqual([]);
  expect(readPresets([...broken, preset(5), preset(5)])).toEqual([preset(5)]);
  expect(readPresets(many(30))).toHaveLength(MAX_PRESETS);
  expect(readPresets(many(6, { pinned: true })).filter(({ pinned }) => pinned)).toHaveLength(MAX_PINNED);
});

test("numbers a name that is already taken, within the length limit", () => {
  const long = "a".repeat(MAX_NAME);
  let presets = addPreset([], "Miecz", { 20: 1 }, 5);
  presets = addPreset(presets, "miecz", { 6: 1 }, 0);
  presets = addPreset(presets, "Miecz", { 8: 1 }, 0);
  presets = addPreset(addPreset(presets, long, { 4: 1 }, 0), long, { 4: 1 }, 0);

  expect(presets.map(({ name }) => name)).toEqual([
    "Miecz",
    "miecz (2)",
    "Miecz (3)",
    long,
    `${"a".repeat(MAX_NAME - 4)} (2)`,
  ]);
});

test("numbers a rename or a saved entry that repeats a name, but not a preset's own name", () => {
  const presets = [preset(1), preset(2)];

  expect(renamePreset(presets, 2, "Zestaw 1")[1]?.name).toBe("Zestaw 1 (2)");
  expect(renamePreset(presets, 2, "Zestaw 2")[1]?.name).toBe("Zestaw 2");
  expect(readPresets([preset(1), preset(2, { name: "Zestaw 1" })])[1]?.name).toBe("Zestaw 1 (2)");
});
