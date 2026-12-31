import { useTranslation } from "@/i18n";
import { clampMod, type RollMode } from "@/lib/dice";

const MODES: RollMode[] = ["normal", "adv", "dis"];

type Props = {
  mod: number;
  mode: RollMode;
  onModChange: (mod: number) => void;
  onModeChange: (mode: RollMode) => void;
};

const RollOptions = ({ mod, mode, onModChange, onModeChange }: Props) => {
  const { t } = useTranslation();

  return (
    <div className="options">
      <div className="stepper" role="group" aria-label={t("modifier")}>
        <button type="button" aria-label={t("modifierDown")} onClick={() => onModChange(clampMod(mod - 1))}>
          −
        </button>
        <output>{mod > 0 ? `+${mod}` : mod}</output>
        <button type="button" aria-label={t("modifierUp")} onClick={() => onModChange(clampMod(mod + 1))}>
          +
        </button>
      </div>
      <div className="segmented" role="group" aria-label={t("mode")}>
        {MODES.map((option) => (
          <button key={option} type="button" aria-pressed={option === mode} onClick={() => onModeChange(option)}>
            {t(option)}
          </button>
        ))}
      </div>
    </div>
  );
};

export default RollOptions;
