import { Fragment } from "react";
import { useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import { criticalOf, type Roll } from "@/lib/dice";

type Props = {
  roll: Roll;
};

const Breakdown = ({ roll: { dice, mod } }: Props) => {
  const { t } = useTranslation();
  const dieName = useDieName();

  return (
    <div className="breakdown">
      {dice.map((die, i) => {
        const isNewGroup = dice[i - 1]?.sides !== die.sides;
        // Plus stoi przed każdym liczącym się wynikiem poza pierwszym; odrzucone nie są dodawane
        const hasPlus = !die.dropped && dice.slice(0, i).some((other) => !other.dropped);
        return (
          <Fragment key={i}>
            {hasPlus && <span className="breakdown__op">+</span>}
            {isNewGroup && <span className="breakdown__die">{dieName(die.sides)}:</span>}
            {die.dropped ? <s>{die.value}</s> : <span className={criticalOf(die) ?? undefined}>{die.value}</span>}
          </Fragment>
        );
      })}
      {mod !== 0 && (
        <>
          <span className="breakdown__op">{mod > 0 ? "+" : "−"}</span>
          <span className="breakdown__die">{t("modShort")}:</span>
          <span>{Math.abs(mod)}</span>
        </>
      )}
    </div>
  );
};

export default Breakdown;
