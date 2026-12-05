import { describe, expect, it } from "vitest";
import * as morass from "./index";
import * as reminders from "./reminders";

describe("public runtime exports", () => {
  it("keeps the documented root surface explicit", () => {
    expect(Object.keys(morass).sort()).toEqual([
      "AppFrame",
      "Button",
      "ButtonLink",
      "Card",
      "ChoiceCard",
      "ChoiceGroup",
      "CopyField",
      "EmptyState",
      "FAMILY_NAMES",
      "Hero",
      "Metric",
      "Modal",
      "NotFound",
      "Notice",
      "PageHeader",
      "PageSection",
      "ProgressBar",
      "ProgressSteps",
      "REQUIRED_PAIRS",
      "SeamCell",
      "SeamGrid",
      "SelectField",
      "ShellLayout",
      "Skeleton",
      "StatusPill",
      "Tabs",
      "TextField",
      "TextareaField",
      "ThemeToggle",
      "applyThemePreference",
      "cx",
      "families",
      "themes",
      "toneClass",
      "validateTheme",
    ]);
  });

  it("keeps reminder helpers behind their subpath", () => {
    expect(Object.keys(reminders).sort()).toEqual([
      "formatRelativeDue",
      "getDueStateTone",
    ]);
    expect("formatRelativeDue" in morass).toBe(false);
  });
});
