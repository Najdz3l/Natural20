import { type FormEvent, type KeyboardEvent, useState } from "react";
import { playUi } from "@/audio/playUi";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import { formatPool } from "@/lib/dice";
import { canPin, MAX_NAME, type Preset } from "@/lib/presets";
import { useStore } from "@/store/store";

type Props = {
  preset: Preset;
  onUse: (preset: Preset) => void;
};

const PresetRow = ({ preset, onUse }: Props) => {
  const { t } = useTranslation();
  const dieName = useDieName();
  const isPinLocked = useStore((state) => !preset.pinned && !canPin(state.presets));
  const togglePin = useStore((state) => state.togglePin);
  const renamePreset = useStore((state) => state.renamePreset);
  const removePreset = useStore((state) => state.removePreset);
  /** `null`, gdy nazwa nie jest właśnie zmieniana */
  const [draft, setDraft] = useState<string | null>(null);
  const [isDeleting, setDeleting] = useState(false);
  const { id, name } = preset;
  const formula = formatPool(preset.pool, preset.mod, dieName);

  const handleRename = (event: FormEvent) => {
    event.preventDefault();
    if (draft !== null) renamePreset(id, draft);
    playUi("tap");
    setDraft(null);
  };

  // Escape kończy tylko zmianę nazwy; bez preventDefault zamknąłby cały arkusz
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    setDraft(null);
  };

  if (draft !== null) {
    return (
      <li>
        <form className="preset" onSubmit={handleRename} onKeyDown={handleKeyDown}>
          <input
            aria-label={t("presetName")}
            value={draft}
            maxLength={MAX_NAME}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" className="preset__icon" aria-label={t("saveName")}>
            ✓
          </button>
          <button type="button" className="preset__icon" aria-label={t("cancel")} onClick={() => setDraft(null)}>
            ✕
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="preset">
      <button
        type="button"
        className="preset__icon"
        aria-label={t("pinPreset", { name })}
        aria-pressed={preset.pinned}
        disabled={isPinLocked}
        onClick={() => {
          playUi("tap");
          togglePin(id);
        }}
      >
        {preset.pinned ? "★" : "☆"}
      </button>
      <button type="button" className="preset__use" onClick={() => onUse(preset)}>
        <strong>{name}</strong>
        <span>{formula}</span>
      </button>
      <button
        type="button"
        className="preset__icon"
        aria-label={t("renamePreset", { name })}
        onClick={() => setDraft(name)}
      >
        ✎
      </button>
      <button
        type="button"
        className="preset__icon"
        aria-label={t("deletePreset", { name })}
        onClick={() => setDeleting(true)}
      >
        🗑
      </button>
      {isDeleting && (
        <ConfirmDialog
          question={t("confirmDeletePreset", { name })}
          detail={formula}
          confirmLabel={t("delete")}
          onConfirm={() => {
            playUi("clear");
            removePreset(id);
          }}
          onCancel={() => setDeleting(false)}
        />
      )}
    </li>
  );
};

export default PresetRow;
