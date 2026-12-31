import { useTranslation } from "@/i18n";

type Props = {
  label: string;
  isOn: boolean;
  isDisabled?: boolean;
  /** Id tekstu z wyjaśnieniem pod przełącznikiem */
  describedBy?: string;
  onChange: (isOn: boolean) => void;
};

const Toggle = ({ label, isOn, isDisabled, describedBy, onChange }: Props) => {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      className="toggle"
      aria-pressed={isOn}
      aria-describedby={describedBy}
      disabled={isDisabled}
      onClick={() => onChange(!isOn)}
    >
      <span>{label}</span>
      <span aria-hidden="true">{t(isOn ? "on" : "off")}</span>
    </button>
  );
};

export default Toggle;
