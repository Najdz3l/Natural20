import { type FormEvent, useState } from "react";
import { playUi } from "@/audio/playUi";
import PresetRow from "@/components/PresetRow";
import Sheet from "@/components/Sheet";
import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import { formatPool, type Pool } from "@/lib/dice";
import { canPin, MAX_NAME, MAX_PINNED, MAX_PRESETS, type Preset } from "@/lib/presets";
import { useStore } from "@/store/store";

type Props = {
  pool: Pool;
  mod: number;
  onUse: (preset: Preset) => void;
  onClose: () => void;
};

const PresetsSheet = ({ pool, mod, onUse, onClose }: Props) => {
  const { t } = useTranslation();
  const dieName = useDieName();
  const presets = useStore((state) => state.presets);
  const savePreset = useStore((state) => state.savePreset);
  const [name, setName] = useState("");

  const current = formatPool(pool, mod, dieName);
  const isFull = presets.length >= MAX_PRESETS;
  const canSave = current !== "" && !isFull && name.trim() !== "";
  const hint = isFull
    ? t("presetsFull", { max: MAX_PRESETS })
    : !canPin(presets) && t("pinnedFull", { max: MAX_PINNED });

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    if (!canSave) return;
    playUi("add");
    savePreset(name, pool, mod);
    setName("");
  };

  return (
    <Sheet title={t("presets")} onClose={onClose}>
      <p className="label">{t("saveCurrent", { pool: current || t("emptyPool") })}</p>
      <form className="preset" onSubmit={handleSave}>
        <input
          aria-label={t("presetName")}
          placeholder={t("presetName")}
          value={name}
          maxLength={MAX_NAME}
          onChange={(event) => setName(event.target.value)}
        />
        <button type="submit" className="primary" disabled={!canSave}>
          {t("save")}
        </button>
      </form>
      {hint && <p className="label">{hint}</p>}
      {presets.length ? (
        <ul className="presets">
          {presets.map((preset) => (
            <PresetRow key={preset.id} preset={preset} onUse={onUse} />
          ))}
        </ul>
      ) : (
        <p className="label">{t("noPresets")}</p>
      )}
      <div className="sheet__footer">
        <button type="button" className="primary wide" onClick={onClose}>
          {t("done")}
        </button>
      </div>
    </Sheet>
  );
};

export default PresetsSheet;
