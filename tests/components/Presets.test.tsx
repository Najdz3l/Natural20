import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import App from "@/App";
import { useStore } from "@/store/store";

const initial = useStore.getState();

afterEach(() => {
  useStore.setState(initial, true);
  localStorage.clear();
  vi.restoreAllMocks();
});

const button = (name: string) => screen.getByRole("button", { name });
const bar = () => screen.queryByRole("group", { name: "Przypięte zestawy" });

test("saves the current pool, pins it and loads it back without rolling", async () => {
  const user = userEvent.setup();
  render(<App />);
  await user.click(button("Dodaj k20"));
  await user.click(button("Zwiększ modyfikator"));
  await user.click(button("Zestawy"));
  await user.type(screen.getByRole("textbox", { name: "Nazwa zestawu" }), "Miecz{Enter}");

  expect(screen.getByText("1k20 + 1", { selector: ".preset__use span" })).toBeInTheDocument();
  expect(bar()).not.toBeInTheDocument();

  await user.click(button("Przypnij Miecz"));
  await user.click(button("Gotowe"));
  await user.click(button("Wyczyść"));

  expect(useStore.getState().presets).toHaveLength(1);

  await user.click(button("Miecz"));

  expect(useStore.getState().pool).toEqual({ 20: 1 });
  expect(screen.getByRole("group", { name: "Modyfikator" })).toHaveTextContent("+1");
  expect(useStore.getState().history).toEqual([]);
});

test("renames a preset and deletes it only after confirming", async () => {
  const user = userEvent.setup();
  useStore.getState().savePreset("Miecz", { 20: 1 }, 5);
  render(<App />);
  await user.click(button("Zestawy"));

  await user.click(button("Zmień nazwę: Miecz"));
  await user.clear(screen.getByDisplayValue("Miecz"));
  await user.keyboard("Topór{Enter}");
  await user.click(button("Usuń zestaw Topór"));
  await user.click(button("Anuluj"));

  expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  expect(useStore.getState().presets[0]?.name).toBe("Topór");

  await user.click(button("Usuń zestaw Topór"));
  await user.click(button("Usuń"));

  expect(useStore.getState().presets).toEqual([]);
});

test("cancels only the rename on Escape", async () => {
  const user = userEvent.setup();
  useStore.getState().savePreset("Miecz", { 20: 1 }, 5);
  render(<App />);
  await user.click(button("Zestawy"));
  await user.click(button("Zmień nazwę: Miecz"));

  await user.keyboard("abc");
  const notCancelled = fireEvent.keyDown(screen.getByDisplayValue(/abc/), {
    key: "Escape",
  });

  // Anulowane zdarzenie nie dochodzi do okna dialogowego, więc arkusz zostaje
  expect(notCancelled).toBe(false);
  expect(button("Zmień nazwę: Miecz")).toBeInTheDocument();
  expect(useStore.getState().presets[0]?.name).toBe("Miecz");
});
