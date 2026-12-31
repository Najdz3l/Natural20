import { useTranslation } from "@/i18n";

type Props = {
  title: string;
  onOpenPresets: () => void;
  onOpenHistory: () => void;
  onOpenSettings: () => void;
};

const Header = ({ title, onOpenPresets, onOpenHistory, onOpenSettings }: Props) => {
  const { t } = useTranslation();

  return (
    <header className="header">
      <h1>{title}</h1>
      <button type="button" aria-label={t("presets")} onClick={onOpenPresets}>
        📖
      </button>
      <button type="button" aria-label={t("history")} onClick={onOpenHistory}>
        📜
      </button>
      <button type="button" aria-label={t("settings")} onClick={onOpenSettings}>
        ⚙
      </button>
    </header>
  );
};

export default Header;
