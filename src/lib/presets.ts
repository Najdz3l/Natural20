import { MAX_MOD, type Pool, poolSize, readPool } from "./dice.ts";

export const MAX_PRESETS = 20;
export const MAX_PINNED = 4;
export const MAX_NAME = 50;

/** Zapisany zestaw rzutu, np. „Miecz: 1k20 + 5” */
export type Preset = { id: number; name: string; pool: Pool; mod: number; pinned: boolean };

const cleanName = (name: string): string => name.trim().slice(0, MAX_NAME).trim();

// Dwa przypięte przyciski o tej samej nazwie byłyby nie do odróżnienia, więc kolejna dostaje numer
const uniqueName = (name: string, others: Preset[]): string => {
  const taken = new Set(others.map((preset) => preset.name.toLowerCase()));
  let candidate = name;
  for (let i = 2; taken.has(candidate.toLowerCase()); i++) {
    const suffix = ` (${i})`;
    candidate = name.slice(0, MAX_NAME - suffix.length).trim() + suffix;
  }
  return candidate;
};

export const canPin = (presets: Preset[]): boolean => presets.filter((preset) => preset.pinned).length < MAX_PINNED;

// Funkcje oddają tę samą tablicę, gdy nic się nie zmienia
export const addPreset = (presets: Preset[], name: string, pool: Pool, mod: number): Preset[] => {
  const clean = cleanName(name);
  if (!clean || !poolSize(pool) || presets.length >= MAX_PRESETS) return presets;
  const id = presets.reduce((max, preset) => Math.max(max, preset.id), 0) + 1;
  return [...presets, { id, name: uniqueName(clean, presets), pool: { ...pool }, mod, pinned: false }];
};

export const renamePreset = (presets: Preset[], id: number, name: string): Preset[] => {
  const clean = cleanName(name);
  if (!clean) return presets;
  const unique = uniqueName(
    clean,
    presets.filter((preset) => preset.id !== id),
  );
  return presets.map((preset) => (preset.id === id ? { ...preset, name: unique } : preset));
};

export const removePreset = (presets: Preset[], id: number): Preset[] => presets.filter((preset) => preset.id !== id);

export const togglePin = (presets: Preset[], id: number): Preset[] => {
  const target = presets.find((preset) => preset.id === id);
  if (!target || (!target.pinned && !canPin(presets))) return presets;
  return presets.map((preset) => (preset === target ? { ...preset, pinned: !preset.pinned } : preset));
};

/** Zestawy z zapisu: błędne wpisy odpadają, a limity są pilnowane */
export const readPresets = (saved: unknown): Preset[] => {
  if (!Array.isArray(saved)) return [];

  const presets: Preset[] = [];
  for (const entry of saved as unknown[]) {
    if (presets.length >= MAX_PRESETS) break;
    if (typeof entry !== "object" || entry === null) continue;
    const { id, name, pool, mod, pinned } = entry as Record<string, unknown>;
    if (typeof id !== "number" || !Number.isInteger(id) || presets.some((preset) => preset.id === id)) continue;
    if (typeof mod !== "number" || !Number.isInteger(mod) || Math.abs(mod) > MAX_MOD) continue;
    const clean = typeof name === "string" ? cleanName(name) : "";
    const dice = readPool(pool);
    if (!clean || !poolSize(dice)) continue;
    presets.push({ id, name: uniqueName(clean, presets), pool: dice, mod, pinned: pinned === true && canPin(presets) });
  }
  return presets;
};
