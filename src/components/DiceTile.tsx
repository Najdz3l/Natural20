import DieIcon from "@/components/DieIcon";
import useHoldRepeat from "@/components/useHoldRepeat";
import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import type { Sides } from "@/lib/dice";
import { shade, THEMES } from "@/lib/themes";
import { useStore } from "@/store/store";

type Props = {
  sides: Sides;
  count: number;
  isFull: boolean;
  onAdd: (sides: Sides) => void;
  onRemove: (sides: Sides) => void;
};

const DiceTile = ({ sides, count, isFull, onAdd, onRemove }: Props) => {
  const { t } = useTranslation();
  const dieName = useDieName();
  const theme = THEMES[useStore((state) => state.theme)];
  const addHandlers = useHoldRepeat(() => onAdd(sides), !isFull);
  const removeHandlers = useHoldRepeat(() => onRemove(sides), count > 0);
  const die = dieName(sides);

  return (
    <div className={count ? "tile tile--picked" : "tile"}>
      <span className="tile__count" hidden={!count}>
        {count}
      </span>
      {/* Chowany, a nie usuwany: przycisk trzymany palcem nie może zniknąć z DOM */}
      <button
        type="button"
        className="tile__remove"
        aria-label={t("removeDie", { die })}
        hidden={!count}
        {...removeHandlers}
      >
        −
      </button>
      <button type="button" className="tile__add" aria-label={t("addDie", { die })} disabled={isFull} {...addHandlers}>
        <DieIcon sides={sides} color={shade(theme.dice[sides], theme.iconBrightness)} />
        <span>{die}</span>
      </button>
    </div>
  );
};

export default DiceTile;
