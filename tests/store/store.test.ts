import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import type { Roll } from "@/lib/dice";
import { APP } from "../../app.config.ts";

const STORAGE_KEY = APP.slug;

const DEFAULTS = {
  lang: "pl",
  theme: "forest",
  lastRoll: null,
  history: [],
  animation: "full",
  keepAwake: false,
  sound: true,
  rememberPool: false,
  pool: {},
  presets: [],
};

const ROLL = { time: 1000, mod: 2, dice: [{ sides: 8, value: 5, dropped: false }] } as const;
const newRoll = () => structuredClone(ROLL) as unknown as Roll;

const loadStore = async () => {
  vi.resetModules();
  const { useStore } = await import("@/store/store");
  return useStore;
};

const save = (state: unknown) => localStorage.setItem(STORAGE_KEY, JSON.stringify({ state, version: 1 }));

const readSaved = () => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("starts with the default state", async () => {
  const store = await loadStore();

  expect(store.getState()).toMatchObject(DEFAULTS);
});

describe("saving", () => {
  test("keeps the data after a reload", async () => {
    const before = await loadStore();
    before.getState().setLang("en");

    const after = await loadStore();

    expect(after).not.toBe(before);
    expect(after.getState().lang).toBe("en");
  });

  test("saves only the data, with a version", async () => {
    const store = await loadStore();

    store.getState().setLang("en");

    const { pool: _pool, ...saved } = { ...DEFAULTS, lang: "en" };
    expect(readSaved()).toEqual({ state: saved, version: 1 });
  });
});

describe("broken data in LocalStorage", () => {
  test.each(["{not json", "", "null", "5", '"text"', "[]", "{}", '{"state":null,"version":1}'])(
    "falls back to defaults and still saves: %s",
    async (raw) => {
      localStorage.setItem(STORAGE_KEY, raw);

      const store = await loadStore();
      expect(store.getState()).toMatchObject(DEFAULTS);

      store.getState().setLang("en");
      expect(readSaved().state.lang).toBe("en");
    },
  );

  test("replaces an invalid setting", async () => {
    save({ lang: "de" });

    const store = await loadStore();

    expect(store.getState()).toMatchObject(DEFAULTS);
  });

  test("does not replace the store actions", async () => {
    save({ ...DEFAULTS, setLang: "broken" });

    const store = await loadStore();
    store.getState().setLang("en");

    expect(store.getState().lang).toBe("en");
  });
});

describe("rolls", () => {
  test("keeps the last roll and the history after a reload", async () => {
    const before = await loadStore();
    before.getState().addRoll(newRoll());

    const after = await loadStore();

    expect(after.getState().lastRoll).toEqual(ROLL);
    expect(after.getState().history).toEqual([ROLL]);
  });

  test("adds the same roll only once", async () => {
    const store = await loadStore();
    const roll = newRoll();

    store.getState().addRoll(roll);
    store.getState().addRoll(roll);

    expect(store.getState().history).toHaveLength(1);
  });

  test("keeps the last roll when the history is cleared", async () => {
    const store = await loadStore();
    store.getState().addRoll(newRoll());

    store.getState().clearHistory();

    expect(store.getState().history).toEqual([]);
    expect(store.getState().lastRoll).toEqual(ROLL);
  });

  test("keeps only the newest rolls", async () => {
    const store = await loadStore();

    for (let time = 0; time < 105; time++) store.getState().addRoll({ ...newRoll(), time });

    expect(store.getState().history).toHaveLength(100);
    expect(store.getState().history[0]?.time).toBe(104);
  });

  test("drops broken saved rolls", async () => {
    const broken = { ...ROLL, dice: [{ sides: 8, value: "<img>", dropped: false }] };
    save({ ...DEFAULTS, lastRoll: broken, history: [broken, ROLL, null] });

    const store = await loadStore();

    expect(store.getState().lastRoll).toBeNull();
    expect(store.getState().history).toEqual([ROLL]);
  });
});

describe("new settings", () => {
  test("keeps the animation and screen settings after a reload", async () => {
    const before = await loadStore();
    before.getState().setAnimation("fast");
    before.getState().setKeepAwake(true);

    const after = await loadStore();

    expect(after.getState()).toMatchObject({ animation: "fast", keepAwake: true });
  });

  test("replaces invalid values", async () => {
    save({ animation: "slow", keepAwake: "yes", rememberPool: 1, pool: { 6: 2 } });

    const store = await loadStore();

    expect(store.getState()).toMatchObject(DEFAULTS);
  });
});

describe("remembered pool", () => {
  const addSix = (store: Awaited<ReturnType<typeof loadStore>>) =>
    store.getState().updatePool((pool) => ({ ...pool, 6: (pool[6] ?? 0) + 1 }));

  test("is forgotten after a reload by default", async () => {
    addSix(await loadStore());

    expect(readSaved().state).not.toHaveProperty("pool");
    expect((await loadStore()).getState().pool).toEqual({});
  });

  test("comes back after a reload when turned on", async () => {
    const before = await loadStore();
    addSix(before);
    before.getState().setRememberPool(true);

    expect((await loadStore()).getState().pool).toEqual({ 6: 1 });
  });

  test("is removed from storage but stays on screen when turned off", async () => {
    const store = await loadStore();
    store.getState().setRememberPool(true);
    addSix(store);

    store.getState().setRememberPool(false);

    expect(readSaved().state).not.toHaveProperty("pool");
    expect(store.getState().pool).toEqual({ 6: 1 });
  });

  test.each([
    [{ 6: 2, 7: 1, 8: -1, 10: 1.5, 12: "3" }, { 6: 2 }],
    [{ 6: 60, 8: 41 }, {}],
    ["3d6", {}],
  ])("reads a saved pool of %j as %j", async (saved, expected) => {
    save({ rememberPool: true, pool: saved });

    expect((await loadStore()).getState().pool).toEqual(expected);
  });

  test("stays on screen when another tab saves without a pool", async () => {
    const store = await loadStore();
    addSix(store);
    save({ lang: "en" });

    window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY }));

    expect(store.getState().pool).toEqual({ 6: 1 });
  });
});

describe("two open tabs", () => {
  const notifyOtherTabs = (key: string) => window.dispatchEvent(new StorageEvent("storage", { key }));

  test("picks up changed settings", async () => {
    const first = await loadStore();
    const second = await loadStore();

    first.getState().setLang("en");
    notifyOtherTabs(STORAGE_KEY);

    expect(second.getState().lang).toBe("en");
  });

  test("keeps its data when the other tab saves something broken", async () => {
    const store = await loadStore();
    store.getState().setLang("en");

    localStorage.setItem(STORAGE_KEY, "{not json");
    notifyOtherTabs(STORAGE_KEY);

    expect(store.getState().lang).toBe("en");
  });

  test("ignores changes to other keys", async () => {
    const store = await loadStore();
    save({ lang: "en" });

    notifyOtherTabs("something-else");

    expect(store.getState().lang).toBe("pl");
  });
});

test("works without saving when LocalStorage is blocked", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(globalThis, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });

  const store = await loadStore();
  store.getState().setLang("en");

  expect(warn).toHaveBeenCalled();
  expect(store.getState().lang).toBe("en");
});

describe("presets", () => {
  afterEach(() => localStorage.clear());

  test("saves them even when the pool is not remembered, and reads them back", async () => {
    const store = await loadStore();
    store.getState().savePreset("Kula ognia", { 6: 8 }, 0);
    store.getState().togglePin(1);

    expect(readSaved().state).not.toHaveProperty("pool");

    const reloaded = await loadStore();

    expect(reloaded.getState().presets).toEqual([{ id: 1, name: "Kula ognia", pool: { 6: 8 }, mod: 0, pinned: true }]);
  });

  test("ignores broken saved presets", async () => {
    save({ presets: [{ id: 1, name: "Miecz", pool: { 7: 1 }, mod: 0 }] });

    const store = await loadStore();

    expect(store.getState().presets).toEqual([]);
  });
});
