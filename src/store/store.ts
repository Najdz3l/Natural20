import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { MAX_MOD, type Pool, readPool, type Roll, type RollMode } from "@/lib/dice";
import { HISTORY_SIZE, isRoll } from "@/lib/history";
import { addPreset, type Preset, readPresets, removePreset, renamePreset, togglePin } from "@/lib/presets";
import { type Animation, ANIMATIONS } from "@/lib/scene";
import { THEME_IDS, type ThemeId } from "@/lib/themes";
import { APP } from "../../app.config.ts";

export const STORAGE_KEY = APP.slug;
const STORAGE_VERSION = 1;

export type Lang = "en" | "pl";

export type State = {
  lang: Lang;
  theme: ThemeId;
  /** Osobno od historii, żeby jej wyczyszczenie nie zabierało wyniku z ekranu; zapisywany jak pula */
  lastRoll: Roll | null;
  history: Roll[];
  /** Wyłączone: nowe rzuty nie trafiają do historii, a wcześniejsze wpisy zostają */
  saveHistory: boolean;
  animation: Animation;
  keepAwake: boolean;
  sound: boolean;
  rememberPool: boolean;
  /** Ostatni rzut, pula, modyfikator i tryb są zapisywane tylko przy włączonym `rememberPool` */
  pool: Pool;
  mod: number;
  mode: RollMode;
  /** Zapisywane zawsze, niezależnie od `rememberPool` */
  presets: Preset[];
};

type Actions = {
  setLang: (lang: Lang) => void;
  setTheme: (theme: ThemeId) => void;
  addRoll: (roll: Roll) => void;
  clearHistory: () => void;
  setSaveHistory: (saveHistory: boolean) => void;
  setAnimation: (animation: Animation) => void;
  setKeepAwake: (keepAwake: boolean) => void;
  setSound: (sound: boolean) => void;
  setRememberPool: (rememberPool: boolean) => void;
  updatePool: (update: (pool: Pool) => Pool) => void;
  setMod: (mod: number) => void;
  setMode: (mode: RollMode) => void;
  savePreset: (name: string, pool: Pool, mod: number) => void;
  renamePreset: (id: number, name: string) => void;
  removePreset: (id: number) => void;
  togglePin: (id: number) => void;
};

const DEFAULT_STATE: State = {
  lang: "pl",
  theme: "forest",
  lastRoll: null,
  history: [],
  saveHistory: true,
  animation: "full",
  keepAwake: false,
  sound: true,
  rememberPool: false,
  pool: {},
  mod: 0,
  mode: "normal",
  presets: [],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readMod = (mod: unknown): number =>
  typeof mod === "number" && Number.isInteger(mod) && Math.abs(mod) <= MAX_MOD ? mod : 0;

// Pełny dysk nie może zatrzymać rzutu: aplikacja działa dalej, tylko bez zapisu
const createStorage = (): StateStorage => {
  // Odczyt od razu: przy zablokowanej pamięci ma się nie udać tutaj, a wtedy zapis jest wyłączany
  const local = localStorage;
  return {
    getItem: (name) => local.getItem(name),
    setItem: (name, value) => {
      try {
        local.setItem(name, value);
      } catch {
        // Brak miejsca: rzut ma się dokończyć, tylko bez zapisu
      }
    },
    removeItem: (name) => local.removeItem(name),
  };
};

const readState = (saved: unknown): State => {
  if (!isRecord(saved)) return DEFAULT_STATE;

  const {
    lang,
    theme,
    lastRoll,
    history,
    saveHistory,
    animation,
    keepAwake,
    sound,
    rememberPool,
    pool,
    mod,
    mode,
    presets,
  } = saved;
  return {
    lang: lang === "en" || lang === "pl" ? lang : DEFAULT_STATE.lang,
    theme: THEME_IDS.find((id) => id === theme) ?? DEFAULT_STATE.theme,
    lastRoll: rememberPool === true && isRoll(lastRoll) ? lastRoll : null,
    history: Array.isArray(history) ? history.filter(isRoll).slice(0, HISTORY_SIZE) : [],
    saveHistory: saveHistory !== false,
    animation: ANIMATIONS.find((option) => option === animation) ?? DEFAULT_STATE.animation,
    keepAwake: keepAwake === true,
    sound: sound !== false,
    rememberPool: rememberPool === true,
    pool: rememberPool === true ? readPool(pool) : {},
    mod: rememberPool === true ? readMod(mod) : 0,
    mode: rememberPool === true && (mode === "adv" || mode === "dis") ? mode : "normal",
    presets: readPresets(presets),
  };
};

export const useStore = create<State & Actions>()(
  persist(
    (set) => ({
      ...DEFAULT_STATE,

      setLang: (lang) => set({ lang }),
      setTheme: (theme) => set({ theme }),
      // Ten sam rzut może przyjść dwa razy (StrictMode), więc dopisuje się tylko raz
      addRoll: (roll) =>
        set((state) => {
          if (!state.saveHistory) return { lastRoll: roll };
          if (state.history[0] === roll) return state;
          return { lastRoll: roll, history: [roll, ...state.history].slice(0, HISTORY_SIZE) };
        }),
      clearHistory: () => set({ history: [] }),
      setSaveHistory: (saveHistory) => set({ saveHistory }),
      setAnimation: (animation) => set({ animation }),
      setKeepAwake: (keepAwake) => set({ keepAwake }),
      setSound: (sound) => set({ sound }),
      setRememberPool: (rememberPool) => set({ rememberPool }),
      updatePool: (update) => set((state) => ({ pool: update(state.pool) })),
      setMod: (mod) => set({ mod }),
      setMode: (mode) => set({ mode }),
      savePreset: (name, pool, mod) => set((state) => ({ presets: addPreset(state.presets, name, pool, mod) })),
      renamePreset: (id, name) => set((state) => ({ presets: renamePreset(state.presets, id, name) })),
      removePreset: (id) => set((state) => ({ presets: removePreset(state.presets, id) })),
      togglePin: (id) => set((state) => ({ presets: togglePin(state.presets, id) })),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(createStorage),
      partialize: ({
        lang,
        theme,
        lastRoll,
        history,
        saveHistory,
        animation,
        keepAwake,
        sound,
        rememberPool,
        pool,
        mod,
        mode,
        presets,
      }): Partial<State> => ({
        lang,
        theme,
        history,
        saveHistory,
        animation,
        keepAwake,
        sound,
        rememberPool,
        presets,
        ...(rememberPool && { lastRoll, pool, mod, mode }),
      }),
      merge: (saved, current) => {
        const state = readState(saved);
        // Bez zapisu zostaje to, co na ekranie, np. gdy coś zapisała druga karta
        const { lastRoll, pool, mod, mode } = current;
        const onScreen = { lastRoll, pool, mod, mode };
        return { ...current, ...state, ...(!state.rememberPool && onScreen) };
      },
    },
  ),
);

window.addEventListener("storage", ({ key }) => {
  if (key === STORAGE_KEY) void useStore.persist.rehydrate();
});
