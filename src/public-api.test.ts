import { describe, expect, it } from "vitest";
import * as focus from "./focus";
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
      "FocusSprint",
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

  it("keeps reminder and focus helpers behind their subpaths", () => {
    expect(Object.keys(reminders).sort()).toEqual([
      "formatRelativeDue",
      "getDueStateTone",
    ]);
    expect("formatRelativeDue" in morass).toBe(false);
    expect("startFocusSession" in focus).toBe(true);
    expect("buildTumbleTimeHref" in focus).toBe(true);
    expect("startFocusSession" in morass).toBe(false);
  });
});
