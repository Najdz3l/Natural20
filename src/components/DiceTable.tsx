import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { playCriticals } from "@/audio/effects";
import { playThrow } from "@/audio/throws";
import { drawScene } from "@/canvas/drawScene";
import MagicCircle from "@/components/MagicCircle";
import { criticalOf, type Roll, secureRandom } from "@/lib/dice";
import {
  type Animation,
  createScene,
  isSettled,
  resizeScene,
  type Scene,
  STEP,
  stepScene,
  TIME_SCALE,
} from "@/lib/scene";
import { THEMES, type ThemeId } from "@/lib/themes";

const prefersReducedMotion = (): boolean => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

type Props = {
  /** Rzut, który właśnie leci; po `null` kości zostają na stole */
  rolling: Roll | null;
  theme: ThemeId;
  animation: Animation;
  hasSound: boolean;
  onSettled: (roll: Roll) => void;
};

const DiceTable = ({ rolling, theme, animation, hasSound, onSettled }: Props) => {
  const tableRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene>(null);
  const skip = useRef<() => void>(null);
  const latest = useRef({ theme, animation, hasSound, onSettled });
  const thrown = useRef<Roll>(null);
  const sounded = useRef<Roll>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || !scene.current) return;
    const dpr = canvas.width / (canvas.clientWidth || 1);
    drawScene(ctx, dpr, scene.current, THEMES[latest.current.theme]);
  }, []);

  useLayoutEffect(() => {
    latest.current = { theme, animation, hasSound, onSettled };
    draw();
  }, [theme, animation, hasSound, onSettled, draw]);

  useEffect(() => {
    const resize = () => {
      const table = tableRef.current;
      const canvas = canvasRef.current;
      if (!table || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(table.clientWidth * dpr);
      canvas.height = Math.round(table.clientHeight * dpr);
      if (scene.current) resizeScene(scene.current, table.clientWidth, table.clientHeight);
      draw();
    };
    resize();
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [draw]);

  useEffect(() => {
    const table = tableRef.current;
    if (!rolling || !table) return;

    const next = createScene(rolling.dice, table.clientWidth, table.clientHeight, secureRandom);
    scene.current = next;
    table.scrollIntoView?.({ block: "nearest" });
    let frame = 0;
    let previous = performance.now();

    const finish = () => {
      cancelAnimationFrame(frame);
      while (!isSettled(next)) stepScene(next);
      skip.current = null;
      draw();
      // W StrictMode ten sam rzut może skończyć się dwa razy
      if (latest.current.hasSound && sounded.current !== rolling) {
        sounded.current = rolling;
        // Bez animacji grzechot dopiero się zaczął, więc sygnał chwilę czeka
        playCriticals(rolling.dice.map(criticalOf), mode === "off" ? 0.6 : 0.15);
      }
      latest.current.onSettled(rolling);
    };
    // Tryb z chwili rzutu; ograniczenie ruchu w systemie ma pierwszeństwo
    const mode = prefersReducedMotion() ? "off" : latest.current.animation;
    const timeScale = mode === "off" ? 0 : TIME_SCALE[mode];
    // Stały krok: na wolnym telefonie jest mniej klatek, ale ruch ten sam
    const tick = (now: number) => {
      let elapsed = Math.min((now - previous) / 1000, 0.1) * timeScale;
      while (elapsed >= STEP && !isSettled(next)) {
        stepScene(next);
        elapsed -= STEP;
      }
      previous = now - (elapsed / timeScale) * 1000;
      if (isSettled(next)) return finish();
      draw();
      frame = requestAnimationFrame(tick);
    };

    // W StrictMode efekt rusza dwa razy, a grzechot ma być jeden
    if (latest.current.hasSound && thrown.current !== rolling) {
      thrown.current = rolling;
      playThrow(rolling.dice.length);
    }

    skip.current = finish;
    if (mode === "off") finish();
    else frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [rolling, draw]);

  return (
    <div ref={tableRef} className={rolling ? "table table--rolling" : "table"} onClick={() => skip.current?.()}>
      <MagicCircle />
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
};

export default DiceTable;
