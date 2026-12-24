// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FocusSprint } from "./components";

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

const memoryStore = new Map<string, string>();
const mockStorage: Storage = {
  clear: () => memoryStore.clear(),
  getItem: (key: string) => memoryStore.get(key) ?? null,
  key: (index: number) => Array.from(memoryStore.keys())[index] ?? null,
  get length() {
    return memoryStore.size;
  },
  removeItem: (key: string) => {
    memoryStore.delete(key);
  },
  setItem: (key: string, value: string) => {
    memoryStore.set(key, value);
  },
};

Object.defineProperty(window, "localStorage", {
  configurable: true,
  value: mockStorage,
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  memoryStore.clear();
  document.title = "Test App";
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    value: "visible",
  });
});

describe("FocusSprint", () => {
  it("starts a sprint, syncs document.title, auto-pauses when hidden past grace, and logs completion receipt", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-05T20:00:00Z"));
    document.title = "Effigy Fiscally";
    const onComplete = vi.fn();

    const view = render(
      <FocusSprint
        awayGraceMs={10_000}
        defaultMinutes={10}
        intent="Balance snapshot"
        onComplete={onComplete}
        sourceApp="fiscally"
        storageKey="test-focus-sprint"
        subtitle="Log today's balances with zero distractions."
        title="Financial check-in"
      />,
    );

    expect(view.getByText("Financial check-in")).toBeTruthy();
    const external = view.getByRole("link", {
      name: /TumbleTime/i,
    }) as HTMLAnchorElement;
    expect(external.href).toContain("intent=Balance+snapshot");
    expect(external.href).toContain("minutes=10");
    expect(external.href).toContain("source=fiscally");

    fireEvent.click(view.getByRole("button", { name: "Start 10m" }));
    expect(document.title).toBe("10:00 · Effigy Fiscally");
    expect(view.getByText(/Present · 100%/)).toBeTruthy();

    // Hide browser tab and advance past 10s grace window
    act(() => {
      setVisibility("hidden");
      vi.advanceTimersByTime(12_000);
    });
    expect(view.getByText("Paused while away")).toBeTruthy();
    expect(document.title).toContain("Paused");

    // Return to tab -> auto-resumes
    act(() => {
      setVisibility("visible");
      vi.advanceTimersByTime(1_000);
    });
    expect(view.getByRole("button", { name: "Pause" })).toBeTruthy();

    // Complete sprint early with Done
    fireEvent.click(view.getByRole("button", { name: "Done" }));
    expect(document.title).toBe("Effigy Fiscally");
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(view.getByRole("status").textContent).toMatch(/Completed 1m sprint/);
  });
});
