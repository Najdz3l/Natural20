import DiceGrid from "@/components/DiceGrid";
import Sheet from "@/components/Sheet";
import { useTranslation } from "@/i18n";
import { EXTRA_DICE, type Pool, type Sides } from "@/lib/dice";

type Props = {
  pool: Pool;
  onAdd: (sides: Sides) => void;
  onRemove: (sides: Sides) => void;
  onClose: () => void;
};

const MoreDiceSheet = ({ pool, onAdd, onRemove, onClose }: Props) => {
  const { t } = useTranslation();

  return (
    <Sheet title={t("more")} onClose={onClose}>
      <DiceGrid dice={EXTRA_DICE} pool={pool} onAdd={onAdd} onRemove={onRemove} />
      <button type="button" className="primary wide" onClick={onClose}>
        {t("done")}
      </button>
    </Sheet>
  );
};

export default MoreDiceSheet;
