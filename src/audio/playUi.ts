import { useStore } from "@/store/store";
import { type EffectName, playEffect } from "./effects";
import { unlockAudio } from "./sounds";

/** Dźwięk akcji w aplikacji: milczy po wyciszeniu; każde wywołanie pochodzi z dotknięcia */
export const playUi = (name: EffectName): void => {
  if (!useStore.getState().sound) return;
  unlockAudio();
  playEffect(name);
};
