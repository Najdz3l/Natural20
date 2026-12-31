import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import SettingsSheet from "@/components/SettingsSheet";
import { useStore } from "@/store/store";

const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  useStore.setState(useStore.getInitialState(), true);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test("switches the language", async () => {
  const user = userEvent.setup();
  render(<SettingsSheet onClose={vi.fn()} />);
  expect(button("Polski")).toHaveAttribute("aria-pressed", "true");

  await user.click(button("English"));

  expect(screen.getByRole("heading", { name: "Settings" })).toBeInTheDocument();
  expect(button("English")).toHaveAttribute("aria-pressed", "true");
  expect(button("Polski")).toHaveAttribute("aria-pressed", "false");
});

test("offers the forest theme first and switches themes", async () => {
  const user = userEvent.setup();
  render(<SettingsSheet onClose={vi.fn()} />);
  const names = screen.getAllByRole("button").slice(0, 4);
  expect(names.map((option) => option.textContent)).toEqual(["Las", "Lochy", "Arkana", "Grimuar"]);

  await user.click(button("Grimuar"));

  expect(useStore.getState().theme).toBe("grimoire");
  expect(button("Grimuar")).toHaveAttribute("aria-pressed", "true");
});

test("chooses the roll animation", async () => {
  const user = userEvent.setup();
  render(<SettingsSheet onClose={vi.fn()} />);
  expect(button("Pełna")).toHaveAttribute("aria-pressed", "true");

  await user.click(button("Szybka"));

  expect(useStore.getState().animation).toBe("fast");
});

test("turns remembering the pool on", async () => {
  const user = userEvent.setup();
  render(<SettingsSheet onClose={vi.fn()} />);
  expect(button("Zapamiętaj kości i ostatni rzut")).toHaveAttribute("aria-pressed", "false");

  await user.click(button("Zapamiętaj kości i ostatni rzut"));

  expect(useStore.getState().rememberPool).toBe(true);
});

test("disables keeping the screen on where it cannot work", () => {
  render(<SettingsSheet onClose={vi.fn()} />);

  expect(button("Nie wygaszaj ekranu")).toBeDisabled();
  expect(button("Nie wygaszaj ekranu")).toHaveAccessibleDescription(/wymaga HTTPS/);
});

test("turns keeping the screen on where it is supported", async () => {
  vi.stubGlobal("isSecureContext", true);
  vi.stubGlobal("navigator", { wakeLock: {} });
  const user = userEvent.setup({ delay: null });
  render(<SettingsSheet onClose={vi.fn()} />);

  await user.click(button("Nie wygaszaj ekranu"));

  expect(useStore.getState().keepAwake).toBe(true);
});

test("mutes the sound", async () => {
  const user = userEvent.setup();
  render(<SettingsSheet onClose={vi.fn()} />);
  expect(button("Włączony")).toHaveAttribute("aria-pressed", "true");

  await user.click(button("Wyciszony"));

  expect(useStore.getState().sound).toBe(false);
});
