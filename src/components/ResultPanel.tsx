import Breakdown from "@/components/Breakdown";
import { useTranslation } from "@/i18n";
import { type Roll, rollCritical, rollTotal } from "@/lib/dice";

type Props = {
  roll: Roll | null;
  isRolling: boolean;
  hasDice: boolean;
};

const ResultPanel = ({ roll, isRolling, hasDice }: Props) => {
  const { t } = useTranslation();
  const hint = isRolling ? t("rolling") : !roll ? t(hasDice ? "ready" : "empty") : null;

  return (
    <div className="result" aria-live="polite">
      {hint || !roll ? (
        <p className="result__hint">{hint}</p>
      ) : (
        <>
          <div className={`result__total ${rollCritical(roll) ?? ""}`}>
            <small>{t("sum")}</small> {rollTotal(roll)}
          </div>
          <Breakdown roll={roll} />
        </>
      )}
    </div>
  );
};

export default ResultPanel;
