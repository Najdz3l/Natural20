import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import useWakeLock from "@/components/useWakeLock";

const sentinels: { released: boolean; release: () => Promise<void> }[] = [];
const request = vi.fn(async () => {
  const sentinel = {
    released: false,
    release: async () => {
      sentinel.released = true;
    },
  };
  sentinels.push(sentinel);
  return sentinel;
});
const comeBack = () => act(async () => void document.dispatchEvent(new Event("visibilitychange")));

beforeEach(() => {
  sentinels.length = 0;
  request.mockClear();
  vi.stubGlobal("isSecureContext", true);
  Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request } });
});

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, "wakeLock");
});

test("does nothing while turned off", () => {
  renderHook(() => useWakeLock(false));

  expect(request).not.toHaveBeenCalled();
});

test("takes the lock again after the system released it", async () => {
  await act(async () => void renderHook(() => useWakeLock(true)));
  await comeBack();
  expect(request).toHaveBeenCalledTimes(1);

  await sentinels[0]?.release();
  await comeBack();

  expect(request).toHaveBeenCalledTimes(2);
});

test("releases the lock when turned off", async () => {
  const { rerender } = renderHook((isEnabled) => useWakeLock(isEnabled), { initialProps: true });
  await act(async () => {});

  rerender(false);

  expect(sentinels[0]?.released).toBe(true);
});

test("survives a refused request", async () => {
  request.mockRejectedValueOnce(new DOMException("No", "NotAllowedError"));

  await act(async () => void renderHook(() => useWakeLock(true)));
  await comeBack();

  expect(request).toHaveBeenCalledTimes(2);
});
