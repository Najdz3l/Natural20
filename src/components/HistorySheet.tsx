import { Fragment, useState } from "react";
import { playUi } from "@/audio/playUi";
import Breakdown from "@/components/Breakdown";
import ConfirmDialog from "@/components/ConfirmDialog";
import Sheet from "@/components/Sheet";
import { LOCALE_TAGS, useTranslation } from "@/i18n";
import { useDieName } from "@/i18n/useDieName";
import { formatPool, poolOfRoll, rollTotal } from "@/lib/dice";
import { type Day, groupByDay, relativeDay } from "@/lib/history";
import { useStore } from "@/store/store";

type Props = {
  onClose: () => void;
};

const HistorySheet = ({ onClose }: Props) => {
  const { t, lang } = useTranslation();
  const dieName = useDieName();
  const history = useStore((state) => state.history);
  const clearHistory = useStore((state) => state.clearHistory);
  const saveHistory = useStore((state) => state.saveHistory);
  const setSaveHistory = useStore((state) => state.setSaveHistory);
  const [openedAt] = useState(() => Date.now());
  const [isClearing, setClearing] = useState(false);

  const dayName = ({ time }: Day) => {
    const relative = relativeDay(time, openedAt);
    if (relative) return t(relative);
    return new Date(time).toLocaleDateString(LOCALE_TAGS[lang], { day: "numeric", month: "long", year: "numeric" });
  };

  return (
    <Sheet title={t("history")} onClose={onClose}>
      {!saveHistory && (
        <div className="notice">
          <p>{t("historyOff")}</p>
          <button
            type="button"
            className="primary wide"
            onClick={() => {
              setSaveHistory(true);
              playUi("tap");
            }}
          >
            {t("enableHistory")}
          </button>
        </div>
      )}
      <ul className="history">
        {saveHistory && !history.length && <li className="history__empty">{t("noHistory")}</li>}
        {groupByDay(history).map((day) => (
          <Fragment key={day.key}>
            <li className="history__day">{dayName(day)}</li>
            {day.rolls.map((roll, i) => (
              <li key={`${roll.time}-${i}`}>
                <strong>{rollTotal(roll)}</strong>
                <time dateTime={new Date(roll.time).toISOString()}>
                  {new Date(roll.time).toLocaleTimeString(LOCALE_TAGS[lang], { hour: "2-digit", minute: "2-digit" })}
                </time>{" "}
                {formatPool(poolOfRoll(roll), roll.mod, dieName)}
                <Breakdown roll={roll} />
              </li>
            ))}
          </Fragment>
        ))}
      </ul>
      {isClearing && (
        <ConfirmDialog
          question={t("confirmClear")}
          detail={t("cannotUndo")}
          confirmLabel={t("delete")}
          onConfirm={() => {
            playUi("clear");
            clearHistory();
            setClearing(false);
          }}
          onCancel={() => setClearing(false)}
        />
      )}
      <div className="sheet__footer">
        <button type="button" className="wide" disabled={!history.length} onClick={() => setClearing(true)}>
          {t("clearHistory")}
        </button>
        <button type="button" className="primary wide" onClick={onClose}>
          {t("done")}
        </button>
      </div>
    </Sheet>
  );
};

export default HistorySheet;
