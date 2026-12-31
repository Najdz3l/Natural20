import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import { formatPool, type Pool } from "@/lib/dice";

type Props = {
  pool: Pool;
  mod: number;
  onClear: () => void;
};

const PoolBar = ({ pool, mod, onClear }: Props) => {
  const { t } = useTranslation();
  const dieName = useDieName();
  const text = formatPool(pool, mod, dieName);

  return (
    <div className="pool">
      <output className={text ? "pool__text" : "pool__text pool__text--empty"}>{text || t("empty")}</output>
      <button type="button" disabled={!text && !mod} onClick={onClear}>
        {t("clear")}
      </button>
    </div>
  );
};

export default PoolBar;
