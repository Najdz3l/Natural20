import { useTranslation } from "@/i18n";
import type { Preset } from "@/lib/presets";
import { useStore } from "@/store/store";

type Props = {
  onUse: (preset: Preset) => void;
};

const PinnedBar = ({ onUse }: Props) => {
  const { t } = useTranslation();
  const presets = useStore((state) => state.presets);
  const pinned = presets.filter((preset) => preset.pinned);

  if (!pinned.length) return null;

  return (
    <div className="pinned" role="group" aria-label={t("pinnedPresets")}>
      {pinned.map((preset) => (
        <button key={preset.id} type="button" onClick={() => onUse(preset)}>
          {preset.name}
        </button>
      ))}
    </div>
  );
};

export default PinnedBar;
