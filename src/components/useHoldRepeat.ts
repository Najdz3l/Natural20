import { type MouseEvent, type PointerEvent, useCallback, useEffect, useLayoutEffect, useRef } from "react";

export const HOLD_DELAY = 400;
export const HOLD_INTERVAL = 160;
const HOLD_SLOP = 10;

/** Kliknięcie wykonuje akcję raz, a przytrzymanie powtarza ją, dopóki `canRepeat` */
const useHoldRepeat = (action: () => void, canRepeat: boolean) => {
  const latest = useRef({ action, canRepeat });
  const timer = useRef<number>(undefined);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const hasRepeated = useRef(false);

  useLayoutEffect(() => {
    latest.current = { action, canRepeat };
  });

  const stop = useCallback(() => {
    window.clearTimeout(timer.current);
    origin.current = null;
  }, []);

  useEffect(() => {
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("blur", stop);
      stop();
    };
  }, [stop]);

  return {
    onPointerDown: (event: PointerEvent) => {
      stop();
      hasRepeated.current = false;
      if (event.button !== 0) return;
      origin.current = { x: event.clientX, y: event.clientY };

      const schedule = (delay: number) => {
        timer.current = window.setTimeout(() => {
          if (!latest.current.canRepeat) return;
          hasRepeated.current = true;
          latest.current.action();
          schedule(HOLD_INTERVAL);
        }, delay);
      };
      schedule(HOLD_DELAY);
    },
    onPointerMove: ({ clientX, clientY }: PointerEvent) => {
      const start = origin.current;
      if (start && Math.hypot(clientX - start.x, clientY - start.y) > HOLD_SLOP) stop();
    },
    onPointerUp: stop,
    onPointerCancel: stop,
    onPointerLeave: stop,
    // Po przytrzymaniu puszczenie palca nie wykonuje akcji jeszcze raz (klawiatura ma detail równe 0)
    onClick: (event: MouseEvent) => {
      if (!(hasRepeated.current && event.detail)) latest.current.action();
    },
    // Bez tego długie przytrzymanie na telefonie otwiera menu kontekstowe
    onContextMenu: (event: MouseEvent) => event.preventDefault(),
  };
};

export default useHoldRepeat;
