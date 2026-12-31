import { useId, useLayoutEffect, useRef } from "react";
import { useTranslation } from "@/i18n";

type Props = {
  question: string;
  detail: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
};

/** Potwierdzenie w stylu aplikacji; „Anuluj” stoi pierwsze, więc to ono dostaje fokus */
const ConfirmDialog = ({ question, detail, confirmLabel, onConfirm, onCancel }: Props) => {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const detailId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="confirm"
      role="alertdialog"
      aria-labelledby={titleId}
      aria-describedby={detailId}
      // Escape zamyka okno bez naszego przycisku
      onClose={() => !dialogRef.current?.open && onCancel()}
      // Dotknięcie tła trafia w sam dialog, bo wnętrze wypełnia go w całości
      onClick={(event) => event.target === event.currentTarget && onCancel()}
    >
      <div className="confirm__box">
        <h2 id={titleId}>{question}</h2>
        <p id={detailId}>{detail}</p>
        <div className="confirm__actions">
          <button type="button" onClick={onCancel}>
            {t("cancel")}
          </button>
          <button type="button" className="danger" onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
