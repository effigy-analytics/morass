import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { FAMILY_NAMES, families, themes } from "./themes";

const css = readFileSync(
  fileURLToPath(new URL("./styles.css", import.meta.url)),
  "utf8",
);

export function blockOf(source: string, selector: string): string | null {
  const selectorStart = source.indexOf(selector);
  if (selectorStart === -1) {
    return null;
  }
  const openBrace = source.indexOf("{", selectorStart + selector.length);
  if (openBrace === -1) {
    return null;
  }
  let depth = 1;
  let index = openBrace + 1;
  while (index < source.length && depth > 0) {
    if (source[index] === "{") {
      depth += 1;
    }
    if (source[index] === "}") {
      depth -= 1;
    }
    index += 1;
  }
  return source.slice(openBrace + 1, index - 1);
}

export function recordOf(block: string): Record<string, string> {
  const record: Record<string, string> = {};
  for (const declaration of block.split(";")) {
    const text = declaration
      .replace(/\s+/g, " ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")")
      .trim();
    if (!text) {
      continue;
    }
    const colon = text.indexOf(":");
    record[text.slice(0, colon).trim()] = text.slice(colon + 1).trim();
  }
  return record;
}

describe("styles.css invariants", () => {
  it("keeps every rule inside @layer morass", () => {
    expect(css.trimStart().startsWith("@layer morass {")).toBe(true);
    const outside = css.replace(/@layer morass \{[\s\S]*\}/, "").trim();
    expect(outside).toBe("");
  });

  it("declares raw colors only inside family token blocks", () => {
    const componentMarker = "/* AppFrame & ShellLayout */";
    const markerIndex = css.indexOf(componentMarker);
    expect(markerIndex).toBeGreaterThan(0);
    const componentSection = css.slice(markerIndex);
    const rawColors = componentSection.match(
      /#[0-9a-fA-F]{3,8}\b|rgba?\(|\b(?:white|black)\b/g,
    );
    expect(rawColors).toBeNull();
  });

  it("keeps identical token keys across every family and mode", () => {
    const expectedKeys = Object.keys(families.mineral.light).sort();
    expect(themes).toBe(families.mineral);
    for (const name of FAMILY_NAMES) {
      expect(Object.keys(families[name].light).sort()).toEqual(expectedKeys);
      expect(Object.keys(families[name].dark).sort()).toEqual(expectedKeys);
    }
  });

  it("synchronizes :root and every [data-m-family] light block with themes.ts", () => {
    expect(recordOf(blockOf(css, ":root") ?? "")).toEqual(
      families.mineral.light,
    );
    for (const name of FAMILY_NAMES) {
      expect(recordOf(blockOf(css, `[data-m-family="${name}"]`) ?? "")).toEqual(
        families[name].light,
      );
    }
  });

  it("synchronizes system auto-dark, explicit light, and explicit dark blocks", () => {
    const autoMedia = blockOf(css, "@media (prefers-color-scheme: dark)") ?? "";
    expect(autoMedia).toContain('[data-m-theme="system"]');
    expect(
      recordOf(
        blockOf(
          autoMedia,
          '[data-m-family="mineral"] [data-m-theme="system"]:not([data-m-family])',
        ) ?? "",
      ),
    ).toEqual(families.mineral.dark);

    for (const name of FAMILY_NAMES) {
      expect(
        recordOf(
          blockOf(
            autoMedia,
            `[data-m-family="${name}"] [data-m-theme="system"]:not([data-m-family])`,
          ) ?? "",
        ),
      ).toEqual(families[name].dark);
    }

    for (const name of FAMILY_NAMES.slice(1)) {
      expect(
        recordOf(
          blockOf(css, `[data-m-family="${name}"][data-m-theme="light"],`) ??
            "",
        ),
      ).toEqual(families[name].light);
      expect(
        recordOf(
          blockOf(css, `[data-m-family="${name}"][data-m-theme="dark"],`) ?? "",
        ),
      ).toEqual(families[name].dark);
    }
  });

  it("removes retired 0.5–0.9 craft and metallic fixture selectors", () => {
    for (const retired of [
      ".m-fixture",
      ".m-plaque",
      ".m-medallion",
      ".m-rail",
      ".m-canvas-grid",
      ".m-paper",
      ".m-postit",
      ".m-felt",
      ".m-stitch",
      ".m-workbench",
      ".m-sheet",
      ".m-index-card",
      ".m-binder-tab",
      ".m-highlight",
      ".m-tape",
    ]) {
      expect(css.includes(retired)).toBe(false);
    }
  });

  it("provides visible focus, color-scheme, forced-color, and reduced-motion rules", () => {
    expect(css).toContain('[data-m-theme="light"] {\n    color-scheme: light;');
    expect(css).toContain('[data-m-theme="dark"] {\n    color-scheme: dark;');
    expect(css).toContain(
      '[data-m-theme="system"] {\n      color-scheme: dark;',
    );

    const forcedColors = blockOf(css, "@media (forced-colors: active)") ?? "";
    expect(forcedColors).toContain("ButtonText");
    expect(forcedColors).toContain("Highlight");
    expect(forcedColors).toContain("HighlightText");
    expect(forcedColors).toContain("--m-control-clip: none");
    expect(forcedColors).toContain("--m-pattern-recessed: none");

    const reducedMotion =
      blockOf(css, "@media (prefers-reduced-motion: reduce)") ?? "";
    expect(reducedMotion).toContain("transition: none");
    expect(reducedMotion).toContain("animation: none");
  });
});
