import { useCallback, useEffect, useState } from "react";
import { playUi } from "@/audio/playUi";
import { unlockAudio } from "@/audio/sounds";
import DiceGrid from "@/components/DiceGrid";
import DiceTable from "@/components/DiceTable";
import Header from "@/components/Header";
import HistorySheet from "@/components/HistorySheet";
import MoreDiceSheet from "@/components/MoreDiceSheet";
import PinnedBar from "@/components/PinnedBar";
import PoolBar from "@/components/PoolBar";
import PresetsSheet from "@/components/PresetsSheet";
import ResultPanel from "@/components/ResultPanel";
import RollOptions from "@/components/RollOptions";
import SettingsSheet from "@/components/SettingsSheet";
import useWakeLock from "@/components/useWakeLock";
import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import {
  addToPool,
  BASIC_DICE,
  clampMod,
  EXTRA_DICE,
  MAX_DICE,
  poolSize,
  removeFromPool,
  type Roll,
  rollDice,
  type RollMode,
  type Sides,
} from "@/lib/dice";
import type { Preset } from "@/lib/presets";
import { THEMES } from "@/lib/themes";
import { useStore } from "@/store/store";
import { APP } from "../app.config.ts";

type SheetName = "presets" | "more" | "history" | "settings";

const MODE_EFFECTS = { normal: "normal", adv: "advantage", dis: "disadvantage" } as const;

const App = () => {
  const { t, lang } = useTranslation();
  const dieName = useDieName();
  const theme = useStore((state) => state.theme);
  const lastRoll = useStore((state) => state.lastRoll);
  const addRoll = useStore((state) => state.addRoll);
  const pool = useStore((state) => state.pool);
  const updatePool = useStore((state) => state.updatePool);
  const animation = useStore((state) => state.animation);
  const hasSound = useStore((state) => state.sound);
  useWakeLock(useStore((state) => state.keepAwake));
  const mod = useStore((state) => state.mod);
  const setMod = useStore((state) => state.setMod);
  const mode = useStore((state) => state.mode);
  const setMode = useStore((state) => state.setMode);
  const [rolling, setRolling] = useState<Roll | null>(null);
  const [openSheet, setOpenSheet] = useState<SheetName | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES[theme].background);
  }, [theme]);

  // Dźwięk tylko wtedy, gdy dotknięcie faktycznie coś zmienia
  const handleAdd = (sides: Sides) => {
    if (poolSize(pool) < MAX_DICE) playUi("add");
    updatePool((current) => addToPool(current, sides));
  };
  const handleRemove = (sides: Sides) => {
    if (pool[sides]) playUi("remove");
    updatePool((current) => removeFromPool(current, sides));
  };
  const handleClear = () => {
    playUi("clear");
    updatePool(() => ({}));
    setMod(0);
  };
  const handleModChange = (next: number) => {
    const clamped = clampMod(next);
    if (clamped !== mod) playUi(clamped > mod ? "up" : "down");
    setMod(clamped);
  };
  const handleModeChange = (next: RollMode) => {
    if (next !== mode) playUi(MODE_EFFECTS[next]);
    setMode(next);
  };
  const open = (sheet: SheetName) => {
    playUi("page");
    setOpenSheet(sheet);
  };
  // Zestaw tylko ustawia pulę i modyfikator; rzut i przewaga należą do gracza
  const handleUsePreset = (preset: Preset) => {
    playUi("tap");
    updatePool(() => ({ ...preset.pool }));
    setMod(preset.mod);
    setOpenSheet(null);
  };
  const handleSettled = useCallback(
    (roll: Roll) => {
      addRoll(roll);
      setRolling(null);
    },
    [addRoll],
  );
  const handleRoll = () => {
    if (hasSound) unlockAudio();
    setRolling(rollDice(pool, mod, mode, Date.now()));
  };
  const closeSheet = () => setOpenSheet(null);

  const pickedExtra = EXTRA_DICE.filter((sides) => pool[sides]).map((sides) => `${pool[sides]}${dieName(sides)}`);
  const extraHint = (pickedExtra.length ? pickedExtra : EXTRA_DICE.map(dieName)).join(", ");
  const hasDice = poolSize(pool) > 0;

  return (
    <main>
      <Header
        title={APP.name}
        onOpenPresets={() => open("presets")}
        onOpenHistory={() => open("history")}
        onOpenSettings={() => open("settings")}
      />
      <section className="stage">
        <DiceTable
          rolling={rolling}
          theme={theme}
          animation={animation}
          hasSound={hasSound}
          onSettled={handleSettled}
        />
        <ResultPanel roll={lastRoll} isRolling={rolling !== null} hasDice={hasDice} />
      </section>
      <PinnedBar onUse={handleUsePreset} />
      <PoolBar pool={pool} mod={mod} onClear={handleClear} />
      <DiceGrid dice={BASIC_DICE} pool={pool} onAdd={handleAdd} onRemove={handleRemove} />
      <button type="button" className="more" onClick={() => open("more")}>
        ✦ {t("more")} ({extraHint})
      </button>
      <RollOptions mod={mod} mode={mode} onModChange={handleModChange} onModeChange={handleModeChange} />
      <div className="roll">
        <button type="button" className="primary" disabled={!hasDice || rolling !== null} onClick={handleRoll}>
          {t("roll")}
        </button>
      </div>

      {openSheet === "presets" && <PresetsSheet pool={pool} mod={mod} onUse={handleUsePreset} onClose={closeSheet} />}
      {openSheet === "more" && (
        <MoreDiceSheet pool={pool} onAdd={handleAdd} onRemove={handleRemove} onClose={closeSheet} />
      )}
      {openSheet === "history" && <HistorySheet onClose={closeSheet} />}
      {openSheet === "settings" && <SettingsSheet onClose={closeSheet} />}
    </main>
  );
};

export default App;
