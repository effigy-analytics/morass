// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ChoiceCard,
  ChoiceGroup,
  Modal,
  SelectField,
  Tabs,
  TextField,
  TextareaField,
  ThemeToggle,
  applyThemePreference,
} from "./components";

afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.mTheme;
  window.localStorage?.clear?.();
});

describe("Field accessibility", () => {
  it("associates help and errors while preserving caller descriptions across input types", () => {
    const view = render(
      <>
        <span id="account-context">Used for receipts.</span>
        <TextField
          aria-describedby="account-context"
          error="Required"
          helpText="Use your work address."
          id="account-email"
          label="Email"
        />
        <TextareaField
          error="Too short"
          helpText="Add context."
          id="account-bio"
          label="Bio"
        />
      </>,
    );
    const input = view.getByRole("textbox", { name: "Email" });
    const descriptions = input.getAttribute("aria-describedby")?.split(" ");
    const bio = view.getByRole("textbox", { name: "Bio" });

    expect(descriptions).toHaveLength(3);
    expect(descriptions?.[0]).toBe("account-context");
    expect(document.getElementById(descriptions?.[1] ?? "")?.textContent).toBe(
      "Use your work address.",
    );
    expect(document.getElementById(descriptions?.[2] ?? "")?.textContent).toBe(
      "Required",
    );
    expect(input.getAttribute("aria-invalid")).toBe("true");
    expect(bio.getAttribute("aria-invalid")).toBe("true");
    expect(bio.getAttribute("aria-describedby")).toBe(
      "account-bio-help account-bio-error",
    );
  });

  it("labels selects and ChoiceGroups cleanly", () => {
    const view = render(
      <>
        <SelectField
          defaultValue="monthly"
          helpText="Choose one."
          label="Frequency"
        >
          <option value="monthly">Monthly</option>
        </SelectField>
        <ChoiceGroup helpText="One choice." legend="Tier">
          <ChoiceCard
            defaultChecked
            description="Standard"
            label="Starter"
            name="tier"
            value="starter"
          />
        </ChoiceGroup>
      </>,
    );
    const select = view.getByRole("combobox", { name: "Frequency" });
    const radio = view.getByRole("radio", { name: "Starter" });

    expect(select.hasAttribute("aria-invalid")).toBe(false);
    expect(
      document.getElementById(radio.getAttribute("aria-describedby") ?? "")
        ?.textContent,
    ).toBe("Standard");
  });

  it("uses labelProps.htmlFor as the control id unless id is explicit", () => {
    const view = render(
      <>
        <TextField label="Alias" labelProps={{ htmlFor: "alias" }} />
        <SelectField
          id="explicit-frequency"
          label="Frequency"
          labelProps={{ htmlFor: "ignored-frequency" }}
        >
          <option>Monthly</option>
        </SelectField>
      </>,
    );

    expect(view.getByRole("textbox", { name: "Alias" }).id).toBe("alias");
    expect(view.getByRole("combobox", { name: "Frequency" }).id).toBe(
      "explicit-frequency",
    );
  });
});

function renderModal(onClose = vi.fn()) {
  const view = render(
    <div>
      <main data-testid="background-main">
        <button type="button">background action</button>
      </main>
      <Modal onClose={onClose} open title="Focus test">
        <button type="button">first</button>
        <button type="button">second</button>
      </Modal>
    </div>,
  );
  return { onClose, view };
}

describe("Modal keyboard, inert isolation, and scroll-lock behavior", () => {
  it("closes on Escape", () => {
    const { onClose } = renderModal();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("focuses the panel on open, marks background siblings inert, and locks body scroll", () => {
    const { view } = renderModal();
    const dialog = view.getByRole("dialog", { name: "Focus test" });
    const bgMain = view.getByTestId("background-main");

    expect(document.activeElement).toBe(dialog);
    expect(bgMain.inert).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");

    view.unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("restores sibling inert state and focus on close", () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    outside.focus();
    const view = render(
      <div>
        <section data-testid="app-content">Content</section>
        <Modal onClose={vi.fn()} open title="t">
          <button type="button">inner</button>
        </Modal>
      </div>,
    );
    const content = view.getByTestId("app-content");
    expect(content.inert).toBe(true);

    view.rerender(
      <div>
        <section data-testid="app-content">Content</section>
        <Modal onClose={vi.fn()} open={false} title="t">
          <button type="button">inner</button>
        </Modal>
      </div>,
    );
    expect(content.inert).toBe(false);
    expect(document.activeElement).toBe(outside);
    outside.remove();
  });

  it("wraps Tab and Shift+Tab inside the dialog", () => {
    const { view } = renderModal();
    const closeBtn = view.getByRole("button", { name: "Close modal" });
    const secondBtn = view.getByRole("button", { name: "second" });

    secondBtn.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);

    closeBtn.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(secondBtn);
  });

  it("recaptures Tab and Shift+Tab when focus escapes the panel", () => {
    const outside = document.createElement("button");
    document.body.append(outside);
    const { view } = renderModal();
    outside.inert = false;
    outside.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(
      view.getByRole("button", { name: "Close modal" }),
    );

    outside.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(
      view.getByRole("button", { name: "second" }),
    );
    outside.remove();
  });

  it("pins focus to the panel when no focusable element remains", () => {
    const { view } = renderModal();
    const panel = view.getByRole("dialog");
    for (const button of panel.querySelectorAll("button")) {
      button.remove();
    }
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(panel);
  });

  it("uses the latest onClose when handler identity changes", () => {
    const first = vi.fn();
    const second = vi.fn();
    const view = render(
      <Modal onClose={first} open title="t">
        <button type="button">inner</button>
      </Modal>,
    );
    view.rerender(
      <Modal onClose={second} open title="t">
        <button type="button">inner</button>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });
});

describe("ThemeToggle and applyThemePreference", () => {
  it("supports light-first defaultPreference and updates html[data-m-theme] + storage", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      clear: () => store.clear(),
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    });
    const onChange = vi.fn();
    const view = render(
      <ThemeToggle
        defaultPreference="light"
        onValueChange={onChange}
        storageKey="morass-theme-test"
      />,
    );
    const lightBtn = view.getByRole("button", { name: "Light" });
    const darkBtn = view.getByRole("button", { name: "Dark" });
    const systemBtn = view.getByRole("button", { name: "System" });

    expect(lightBtn.getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(darkBtn);
    expect(document.documentElement.dataset.mTheme).toBe("dark");
    expect(store.get("morass-theme-test")).toBe("dark");
    expect(onChange).toHaveBeenCalledWith("dark");

    fireEvent.click(systemBtn);
    expect(document.documentElement.dataset.mTheme).toBe("system");

    applyThemePreference("light");
    expect(document.documentElement.dataset.mTheme).toBe("light");
    vi.unstubAllGlobals();
  });
});

function TabsHarness() {
  const [value, setValue] = useState<"a" | "b" | "c">("a");
  return (
    <Tabs
      aria-label="Demo"
      mode="tabs"
      onValueChange={setValue}
      tabs={[
        { label: "A", value: "a" },
        { label: "B", value: "b" },
        { label: "C", value: "c" },
      ]}
      value={value}
    >
      <p>{`Panel ${value.toUpperCase()}`}</p>
    </Tabs>
  );
}

describe("Tabs keyboard behavior", () => {
  it("supports roving tabindex, Arrow/Home/End navigation, and selection mode", () => {
    const view = render(<TabsHarness />);
    const tabs = view.getAllByRole("tab");
    expect(tabs.map((tab) => tab.tabIndex)).toEqual([0, -1, -1]);

    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(view.getAllByRole("tab")[1].getAttribute("aria-selected")).toBe(
      "true",
    );

    fireEvent.keyDown(view.getAllByRole("tab")[1], { key: "End" });
    expect(view.getAllByRole("tab")[2].getAttribute("aria-selected")).toBe(
      "true",
    );

    fireEvent.keyDown(view.getAllByRole("tab")[2], { key: "Home" });
    expect(view.getAllByRole("tab")[0].getAttribute("aria-selected")).toBe(
      "true",
    );

    const selection = render(
      <Tabs
        aria-label="Filters"
        mode="selection"
        onValueChange={vi.fn()}
        tabs={[
          { label: "All", value: "all" },
          { label: "Open", value: "open" },
        ]}
        value="all"
      />,
    );
    const group = selection.getByRole("group", { name: "Filters" });
    expect(
      Array.from(group.querySelectorAll("button")).map((b) =>
        b.getAttribute("aria-pressed"),
      ),
    ).toEqual(["true", "false"]);
  });
});
