import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import App from "@/App";
import { playCriticals } from "@/audio/effects";
import { unlockAudio } from "@/audio/sounds";
import { playThrow } from "@/audio/throws";
import { HOLD_DELAY, HOLD_INTERVAL } from "@/components/useHoldRepeat";
import { useStore } from "@/store/store";

vi.mock("@/audio/effects");
vi.mock("@/audio/sounds");
vi.mock("@/audio/throws");

const button = (name: string | RegExp) => screen.getByRole("button", { name });
const pool = () => document.querySelector(".pool__text");
const result = () => document.querySelector(".result");

beforeEach(() => {
  localStorage.clear();
  useStore.setState(useStore.getInitialState(), true);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test("starts in Polish with the forest theme and nothing to roll", () => {
  render(<App />);

  expect(document.documentElement.lang).toBe("pl");
  expect(document.documentElement.dataset.theme).toBe("forest");
  expect(button("Dodaj k20")).toBeInTheDocument();
  expect(button("Rzuć")).toBeDisabled();
});

test("rolls several dice and shows each value with the total", async () => {
  const user = userEvent.setup();
  render(<App />);
  for (let i = 0; i < 3; i++) await user.click(button("Dodaj k8"));
  await user.click(button("Zwiększ modyfikator"));
  expect(pool()).toHaveTextContent("3k8 + 1");

  await user.click(button("Rzuć"));

  const [roll] = useStore.getState().history;
  const values = roll?.dice.map((die) => die.value) ?? [];
  const total = values.reduce((sum, value) => sum + value, 1);
  expect(values).toHaveLength(3);
  expect(result()).toHaveTextContent(`suma ${total}`);
  expect(document.querySelector(".breakdown")?.textContent).toBe(`k8:${values.join("+")}+mod:1`);
});

test("removes dice and clears the pool", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Dodaj k6"));
  await user.click(button("Dodaj k6"));

  await user.click(button("Usuń k6"));
  expect(pool()).toHaveTextContent("1k6");

  await user.click(button("Wyczyść"));
  expect(pool()).toHaveTextContent("Wybierz kości poniżej");
});

test("adds the extra dice from their sheet", async () => {
  const user = userEvent.setup();
  render(<App />);

  await user.click(button(/Więcej kości/));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Dodaj k100" }));
  await user.click(button("Gotowe"));

  expect(pool()).toHaveTextContent("1k100");
});

test("rolls d20 twice with advantage and counts the higher one", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Dodaj k20"));
  await user.click(button("Przewaga"));

  await user.click(button("Rzuć"));

  const [kept, dropped] = useStore.getState().history[0]?.dice ?? [];
  expect(dropped?.dropped).toBe(true);
  expect(kept?.value).toBeGreaterThanOrEqual(dropped?.value ?? Infinity);
  expect(result()).toHaveTextContent(`suma ${kept?.value}`);
});

test("shows the history by day and clears it only after a confirmation", async () => {
  const user = userEvent.setup();
  const dice = [{ sides: 6 as const, value: 4, dropped: false }];
  useStore.setState({
    history: [
      { time: Date.now(), mod: 0, dice },
      { time: Date.now() - 864e5 * 5, mod: 0, dice },
    ],
  });
  render(<App />);
  await user.click(button("Historia"));
  expect(screen.getByText("Dzisiaj")).toBeInTheDocument();

  await user.click(button("Wyczyść historię"));
  await user.click(button("Anuluj"));
  expect(useStore.getState().history).toHaveLength(2);

  await user.click(button("Wyczyść historię"));
  await user.click(button("Usuń"));
  expect(screen.getByText("Jeszcze nie było rzutów.")).toBeInTheDocument();
});

test("names the dice with d after switching to English", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Dodaj k4"));

  act(() => useStore.getState().setLang("en"));

  expect(button("Add d4")).toBeInTheDocument();
  expect(pool()).toHaveTextContent("1d4");
  expect(document.documentElement.lang).toBe("en");
});

test("clears the remembered pool too", async () => {
  const user = userEvent.setup();
  useStore.getState().setRememberPool(true);
  render(<App />);
  await user.click(button("Dodaj k6"));
  expect(localStorage.getItem("Natural20")).toContain('"pool":{"6":1}');

  await user.click(button("Wyczyść"));

  expect(localStorage.getItem("Natural20")).toContain('"pool":{}');
});

describe("roll animation", () => {
  const roll = async (animation: "full" | "fast" | "off") => {
    // Bez systemowego ograniczenia ruchu, z ręcznie przesuwanymi klatkami
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: false } as MediaQueryList);
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    useStore.getState().setAnimation(animation);
    useStore.getState().updatePool(() => ({ 6: 1 }));
    render(<App />);
    fireEvent.click(button("Rzuć"));
  };
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
  const rolls = () => useStore.getState().history.length;

  test("takes about 1.6 s in full", async () => {
    await roll("full");

    wait(1400);
    expect(rolls()).toBe(0);
    wait(400);
    expect(rolls()).toBe(1);
  });

  test("takes about 0.6 s when fast", async () => {
    await roll("fast");

    wait(450);
    expect(rolls()).toBe(0);
    wait(300);
    expect(rolls()).toBe(1);
  });

  test("shows the result at once when off", async () => {
    await roll("off");

    expect(rolls()).toBe(1);
  });

  test("is skipped when the system asks for reduced motion", () => {
    useStore.getState().updatePool(() => ({ 6: 1 }));
    render(<App />);

    fireEvent.click(button("Rzuć"));

    expect(rolls()).toBe(1);
  });
});

describe("sound", () => {
  const roll = async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(button("Dodaj k20"));
    await user.click(button("Rzuć"));
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  test("plays the throw and the signal for a natural 20", async () => {
    vi.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
      (array as Uint32Array)[0] = 19;
      return array;
    });

    await roll();

    expect(unlockAudio).toHaveBeenCalled();
    expect(playThrow).toHaveBeenCalledExactlyOnceWith(1);
    expect(playCriticals).toHaveBeenCalledWith(["crit"], 0.6);
  });

  test("is silent when muted", async () => {
    useStore.getState().setSound(false);

    await roll();

    expect(unlockAudio).not.toHaveBeenCalled();
    expect(playThrow).not.toHaveBeenCalled();
    expect(playCriticals).not.toHaveBeenCalled();
  });
});

describe("holding a button", () => {
  const hold = (name: string, ms: number) => {
    const target = button(name);
    fireEvent.pointerDown(target, { button: 0 });
    act(() => vi.advanceTimersByTime(ms));
    fireEvent.pointerUp(target);
    fireEvent.click(target, { detail: 1 });
  };

  test("keeps adding and removing dice", () => {
    vi.useFakeTimers();
    render(<App />);

    hold("Dodaj k6", HOLD_DELAY + HOLD_INTERVAL * 3);
    expect(pool()).toHaveTextContent("4k6");

    hold("Usuń k6", HOLD_DELAY + HOLD_INTERVAL);
    expect(pool()).toHaveTextContent("2k6");
  });

  test("counts a short press once", () => {
    vi.useFakeTimers();
    render(<App />);

    hold("Dodaj k6", HOLD_DELAY - 1);

    expect(pool()).toHaveTextContent("1k6");
  });
});

test("finishes a roll when the browser storage is full", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Dodaj k6"));
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("full", "QuotaExceededError");
  });

  await user.click(button("Rzuć"));

  expect(button("Rzuć")).toBeEnabled();
  expect(useStore.getState().history).toHaveLength(1);
});

test("says that history is off and turns it back on", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Ustawienia"));
  await user.click(button("Zapisuj historię"));
  await user.click(button("Gotowe"));
  await user.click(button("Historia"));

  expect(screen.getByText("Historia jest wyłączona, więc nowe rzuty się nie zapisują.")).toBeInTheDocument();
  expect(screen.queryByText("Jeszcze nie było rzutów.")).not.toBeInTheDocument();

  await user.click(button("Włącz historię"));

  expect(useStore.getState().saveHistory).toBe(true);
  expect(screen.getByText("Jeszcze nie było rzutów.")).toBeInTheDocument();
});
