import { useEffect } from "react";

/** Wake Lock działa tylko w bezpiecznym kontekście (HTTPS lub localhost) i nie w każdej przeglądarce */
export const isWakeLockSupported = (): boolean => window.isSecureContext && "wakeLock" in navigator;

/** Trzyma ekran włączony; system zwalnia blokadę po zejściu do tła, więc po powrocie bierze ją od nowa */
const useWakeLock = (isEnabled: boolean) => {
  useEffect(() => {
    if (!isEnabled || !isWakeLockSupported()) return;

    let sentinel: WakeLockSentinel | null = null;
    let isPending = false;
    let isCancelled = false;

    const acquire = async () => {
      if (isPending || document.visibilityState !== "visible" || (sentinel && !sentinel.released)) return;
      isPending = true;
      try {
        const next = await navigator.wakeLock.request("screen");
        if (isCancelled) await next.release();
        else sentinel = next;
      } catch {
        // Przeglądarka może odmówić, np. przy oszczędzaniu baterii; spróbuje przy następnym powrocie
      } finally {
        isPending = false;
      }
    };

    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      isCancelled = true;
      document.removeEventListener("visibilitychange", acquire);
      void sentinel?.release();
    };
  }, [isEnabled]);
};

export default useWakeLock;
