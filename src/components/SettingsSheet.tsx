import { playUi } from "@/audio/playUi";
import Sheet from "@/components/Sheet";
import Toggle from "@/components/Toggle";
import { isWakeLockSupported } from "@/components/useWakeLock";
import { LANGUAGE_NAMES, useTranslation } from "@/i18n";
import { ANIMATIONS } from "@/lib/scene";
import { THEME_IDS } from "@/lib/themes";
import { type Lang, useStore } from "@/store/store";

const LANGS = Object.keys(LANGUAGE_NAMES) as Lang[];
const ANIMATION_KEYS = { full: "animationFull", fast: "animationFast", off: "animationOff" } as const;

type Props = {
  onClose: () => void;
};

const SettingsSheet = ({ onClose }: Props) => {
  const { t, lang } = useTranslation();
  const setLang = useStore((state) => state.setLang);
  const theme = useStore((state) => state.theme);
  const setTheme = useStore((state) => state.setTheme);
  const animation = useStore((state) => state.animation);
  const setAnimation = useStore((state) => state.setAnimation);
  const rememberPool = useStore((state) => state.rememberPool);
  const setRememberPool = useStore((state) => state.setRememberPool);
  const keepAwake = useStore((state) => state.keepAwake);
  const setKeepAwake = useStore((state) => state.setKeepAwake);
  const saveHistory = useStore((state) => state.saveHistory);
  const setSaveHistory = useStore((state) => state.setSaveHistory);
  const canKeepAwake = isWakeLockSupported();
  const sound = useStore((state) => state.sound);
  const setSound = useStore((state) => state.setSound);

  // Dźwięk po zapisie, więc wyciszenie od razu milczy, a włączenie słychać
  const pick =
    <Value,>(set: (value: Value) => void) =>
    (value: Value) => {
      set(value);
      playUi("tap");
    };

  return (
    <Sheet title={t("settings")} onClose={onClose}>
      <p id="theme-label" className="label">
        {t("theme")}
      </p>
      <div className="chips chips--scroll" role="group" aria-labelledby="theme-label">
        {THEME_IDS.map((option) => (
          <button key={option} type="button" aria-pressed={option === theme} onClick={() => pick(setTheme)(option)}>
            {t(option)}
          </button>
        ))}
      </div>
      <p id="language-label" className="label">
        {t("language")}
      </p>
      <div className="chips" role="group" aria-labelledby="language-label">
        {LANGS.map((option) => (
          <button key={option} type="button" aria-pressed={option === lang} onClick={() => pick(setLang)(option)}>
            {LANGUAGE_NAMES[option]}
          </button>
        ))}
      </div>
      <p id="animation-label" className="label">
        {t("animation")}
      </p>
      <div className="chips" role="group" aria-labelledby="animation-label">
        {ANIMATIONS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === animation}
            onClick={() => pick(setAnimation)(option)}
          >
            {t(ANIMATION_KEYS[option])}
          </button>
        ))}
      </div>
      <p id="sound-label" className="label">
        {t("sound")}
      </p>
      <div className="chips" role="group" aria-labelledby="sound-label">
        {[true, false].map((option) => (
          <button
            key={String(option)}
            type="button"
            aria-pressed={option === sound}
            onClick={() => pick(setSound)(option)}
          >
            {t(option ? "soundOn" : "soundMuted")}
          </button>
        ))}
      </div>
      <Toggle label={t("rememberPool")} isOn={rememberPool} onChange={pick(setRememberPool)} />
      <Toggle label={t("saveHistory")} isOn={saveHistory} onChange={pick(setSaveHistory)} />
      <Toggle
        label={t("keepAwake")}
        isOn={canKeepAwake && keepAwake}
        isDisabled={!canKeepAwake}
        describedBy={canKeepAwake ? undefined : "keep-awake-hint"}
        onChange={pick(setKeepAwake)}
      />
      {!canKeepAwake && (
        <p id="keep-awake-hint" className="label">
          {t("keepAwakeUnavailable")}
        </p>
      )}
      <div className="sheet__footer">
        <button type="button" className="primary wide" onClick={onClose}>
          {t("done")}
        </button>
      </div>
    </Sheet>
  );
};

export default SettingsSheet;
