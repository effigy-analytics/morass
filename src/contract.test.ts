import { describe, expect, it } from "vitest";
import { REQUIRED_PAIRS, validateTheme } from "./contract";
import { FAMILY_NAMES, families, themes } from "./themes";

function themeWith(overrides: Record<string, string>) {
  return { ...themes.light, ...overrides };
}

describe("validateTheme", () => {
  it("gives black-on-white the maximum ratio", () => {
    const result = validateTheme(
      themeWith({ "--m-color-text": "#000000", "--m-color-bg": "#ffffff" }),
    );
    const pair = result.failures.find(
      (failure) => failure.fg === "--m-color-text",
    );
    expect(pair).toBeUndefined();
  });

  it("fails the 0.2.1 white-on-teal regression at ~2.4:1", () => {
    const result = validateTheme(
      themeWith({
        "--m-color-primary": "#5bb89c",
        "--m-color-on-primary": "#ffffff",
      }),
    );
    expect(result.ok).toBe(false);
    const failure = result.failures.find(
      (candidate) =>
        candidate.fg === "--m-color-on-primary" &&
        candidate.bg[0] === "--m-color-primary",
    );
    expect(failure).toBeDefined();
    expect(failure?.ratio).toBeGreaterThan(2.3);
    expect(failure?.ratio).toBeLessThan(2.5);
    expect(failure?.required).toBe(4.5);
  });

  it("composites alpha backgrounds over their chain", () => {
    const result = validateTheme(themes.dark);
    expect(result.ok).toBe(true);
  });

  it("reports a failure for an alpha bg that only works composited", () => {
    const result = validateTheme(
      themeWith({
        "--m-color-danger": "#f98076",
        "--m-color-danger-bg": "#b42318",
        "--m-color-surface": "#191f1c",
        "--m-color-bg": "#121614",
      }),
    );
    const failure = result.failures.find(
      (candidate) => candidate.fg === "--m-color-danger",
    );
    expect(failure).toBeDefined();
  });

  it("throws with the token name when a contract token is missing", () => {
    const theme = { ...themes.light };
    delete (theme as Record<string, string>)["--m-color-on-primary"];
    expect(() => validateTheme(theme)).toThrow("--m-color-on-primary");
  });

  it("throws with the token name on an unparseable value", () => {
    expect(() =>
      validateTheme(themeWith({ "--m-color-primary": "teal" })),
    ).toThrow("--m-color-primary");
  });

  it("ignores tokens outside the contract", () => {
    expect(() =>
      validateTheme(themeWith({ "--m-shadow": "not-a-color" })),
    ).not.toThrow();
  });

  it("returns failure bg chains that do not alias REQUIRED_PAIRS", () => {
    const result = validateTheme(
      themeWith({
        "--m-color-primary": "#5bb89c",
        "--m-color-on-primary": "#ffffff",
      }),
    );
    const failure = result.failures.find(
      (candidate) => candidate.bg[0] === "--m-color-primary",
    );
    const contractPair = REQUIRED_PAIRS.find(
      (pair) => pair.bg[0] === "--m-color-primary",
    );
    expect(failure).toBeDefined();
    expect(failure?.bg).toEqual(contractPair?.bg);
    expect(failure?.bg).not.toBe(contractPair?.bg);
  });

  it("throws on an rgb() channel above 255, alpha above 1, or NaN alpha", () => {
    expect(() =>
      validateTheme(themeWith({ "--m-color-primary": "rgb(300 0 0)" })),
    ).toThrow("--m-color-primary");
    expect(() =>
      validateTheme(themeWith({ "--m-color-primary": "rgb(0 0 0 / 1.5)" })),
    ).toThrow("--m-color-primary");
    expect(() =>
      validateTheme(themeWith({ "--m-color-primary": "rgb(0 0 0 / 1.5.2)" })),
    ).toThrow("--m-color-primary");
  });

  it("enforces 3:1 control-boundary and focus-indicator contrast", () => {
    const nonTextPairs = REQUIRED_PAIRS.filter((pair) => pair.required === 3);
    expect(nonTextPairs.length).toBeGreaterThanOrEqual(7);
    const result = validateTheme(
      themeWith({ "--m-focus-ring": "rgb(31 92 75 / 0.25)" }),
    );
    const focusFailures = result.failures.filter((failure) =>
      failure.context.startsWith("focus indicator"),
    );
    expect(focusFailures.length).toBeGreaterThan(0);
    expect(focusFailures.every((failure) => failure.required === 3)).toBe(true);
  });
});

describe("validateTheme with declared semantic pairs", () => {
  const appTokens = {
    "--app-accent": "#1f5f8b",
    "--app-accent-on-surface": "#173a4a",
    "--app-note-surface": "#fff4c2",
  };
  const appTheme = { ...themes.light, ...appTokens };

  it("passes a custom pair that meets AA and reports a failing custom pair", () => {
    expect(
      validateTheme(appTheme, {
        pairs: [
          {
            bg: ["--app-note-surface"],
            context: "accent text on note surface",
            fg: "--app-accent-on-surface",
          },
        ],
      }).ok,
    ).toBe(true);

    const fail = validateTheme(
      { ...appTheme, "--app-accent": "#9c9884" },
      {
        pairs: [
          {
            bg: ["--app-note-surface"],
            context: "accent on note surface",
            fg: "--app-accent",
          },
        ],
      },
    );
    expect(fail.ok).toBe(false);
    expect(fail.failures[0]?.context).toBe("accent on note surface");
  });

  it("throws on malformed custom pairs or missing custom tokens", () => {
    expect(() =>
      validateTheme(appTheme, {
        pairs: [{ bg: ["--app-note-surface"], context: "typo", fg: "--app-x" }],
      }),
    ).toThrow("--app-x");
    expect(() =>
      validateTheme(appTheme, {
        pairs: [{ bg: [], context: "no surface", fg: "--app-accent" }],
      }),
    ).toThrow("no surface");
    expect(() =>
      validateTheme(appTheme, {
        pairs: [
          {
            bg: ["--app-note-surface"],
            context: "bad ratio",
            fg: "--app-accent",
            required: 0,
          },
        ],
      }),
    ).toThrow("bad ratio");
  });
});

describe("every shipped Design Family satisfies the contrast contract", () => {
  const matrix = FAMILY_NAMES.flatMap((family) =>
    (["light", "dark"] as const).map((mode) => ({ family, mode })),
  );

  it.each(matrix)("$family ($mode) validates clean", ({ family, mode }) => {
    const result = validateTheme(families[family][mode]);
    expect(result.failures).toEqual([]);
    expect(result.ok).toBe(true);
  });
});
