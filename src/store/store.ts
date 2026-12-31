import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { type Pool, readPool, type Roll } from "@/lib/dice";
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
  /** Osobno od historii, żeby jej wyczyszczenie nie zabierało wyniku z ekranu */
  lastRoll: Roll | null;
  history: Roll[];
  animation: Animation;
  keepAwake: boolean;
  sound: boolean;
  rememberPool: boolean;
  /** Zapisywana tylko przy włączonym `rememberPool` */
  pool: Pool;
  /** Zapisywane zawsze, niezależnie od `rememberPool` */
  presets: Preset[];
};

type Actions = {
  setLang: (lang: Lang) => void;
  setTheme: (theme: ThemeId) => void;
  addRoll: (roll: Roll) => void;
  clearHistory: () => void;
  setAnimation: (animation: Animation) => void;
  setKeepAwake: (keepAwake: boolean) => void;
  setSound: (sound: boolean) => void;
  setRememberPool: (rememberPool: boolean) => void;
  updatePool: (update: (pool: Pool) => Pool) => void;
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
  animation: "full",
  keepAwake: false,
  sound: true,
  rememberPool: false,
  pool: {},
  presets: [],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const readState = (saved: unknown): State => {
  if (!isRecord(saved)) return DEFAULT_STATE;

  const { lang, theme, lastRoll, history, animation, keepAwake, sound, rememberPool, pool, presets } = saved;
  return {
    lang: lang === "en" || lang === "pl" ? lang : DEFAULT_STATE.lang,
    theme: THEME_IDS.find((id) => id === theme) ?? DEFAULT_STATE.theme,
    lastRoll: isRoll(lastRoll) ? lastRoll : null,
    history: Array.isArray(history) ? history.filter(isRoll).slice(0, HISTORY_SIZE) : [],
    animation: ANIMATIONS.find((option) => option === animation) ?? DEFAULT_STATE.animation,
    keepAwake: keepAwake === true,
    sound: sound !== false,
    rememberPool: rememberPool === true,
    pool: rememberPool === true ? readPool(pool) : {},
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
        set((state) =>
          state.history[0] === roll
            ? state
            : { lastRoll: roll, history: [roll, ...state.history].slice(0, HISTORY_SIZE) },
        ),
      clearHistory: () => set({ history: [] }),
      setAnimation: (animation) => set({ animation }),
      setKeepAwake: (keepAwake) => set({ keepAwake }),
      setSound: (sound) => set({ sound }),
      setRememberPool: (rememberPool) => set({ rememberPool }),
      updatePool: (update) => set((state) => ({ pool: update(state.pool) })),
      savePreset: (name, pool, mod) => set((state) => ({ presets: addPreset(state.presets, name, pool, mod) })),
      renamePreset: (id, name) => set((state) => ({ presets: renamePreset(state.presets, id, name) })),
      removePreset: (id) => set((state) => ({ presets: removePreset(state.presets, id) })),
      togglePin: (id) => set((state) => ({ presets: togglePin(state.presets, id) })),
    }),
    {
      name: STORAGE_KEY,
      version: STORAGE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: ({
        lang,
        theme,
        lastRoll,
        history,
        animation,
        keepAwake,
        sound,
        rememberPool,
        pool,
        presets,
      }): Partial<State> => ({
        lang,
        theme,
        lastRoll,
        history,
        animation,
        keepAwake,
        sound,
        rememberPool,
        presets,
        ...(rememberPool && { pool }),
      }),
      merge: (saved, current) => {
        const state = readState(saved);
        // Bez zapisanej puli zostaje ta z ekranu, np. gdy zapisała coś druga karta
        return { ...current, ...state, pool: state.rememberPool ? state.pool : current.pool };
      },
    },
  ),
);

window.addEventListener("storage", ({ key }) => {
  if (key === STORAGE_KEY) void useStore.persist.rehydrate();
});
