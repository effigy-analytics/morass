import type { MorassTheme, MorassTokenName } from "./themes.js";

/** Any CSS custom property name, including application-defined tokens. */
export type ThemeTokenName = `--${string}`;

/** Token values keyed by custom property name; may include non-Morass tokens. */
export type ThemeTokens = Record<ThemeTokenName, string>;

export interface RequiredPair {
  /** Compositing chain, topmost first; the last entry must be opaque. */
  bg: MorassTokenName[];
  /** Where this combination renders. */
  context: string;
  fg: MorassTokenName;
  /** Required contrast ratio. Text defaults to 4.5; non-text pairs use 3. */
  required?: number;
}

/**
 * A foreground/surface pair declared by the caller. Same shape as
 * `RequiredPair`, but the tokens may be any custom property so application
 * semantic colors can be checked against the surface they render on.
 */
export interface SemanticPair {
  /** Compositing chain, topmost first; the last entry must be opaque. */
  bg: readonly ThemeTokenName[];
  /** Where this combination renders; appears in failure reports. */
  context: string;
  fg: ThemeTokenName;
  /** Required contrast ratio. Defaults to 4.5; use 3 for non-text pairs. */
  required?: number;
}

export interface ValidateThemeOptions {
  /**
   * Extra pairs checked alongside `REQUIRED_PAIRS`. Failures are reported in
   * the same `failures` list, in order after the built-in pairs.
   */
  pairs?: readonly SemanticPair[];
}

export interface PairFailure {
  bg: ThemeTokenName[];
  context: string;
  fg: ThemeTokenName;
  ratio: number;
  required: number;
}

export interface ValidationResult {
  failures: PairFailure[];
  ok: boolean;
}

const DEFAULT_REQUIRED = 4.5;

/**
 * The contrast contract: every fg/bg combination the components render as
 * text at WCAG AA 4.5:1 (uniform — no large-text carve-out), plus the
 * programmatically significant control boundary and focus indicator at
 * WCAG non-text contrast 3:1 across every built-in Design Family.
 */
export const REQUIRED_PAIRS: readonly RequiredPair[] = [
  {
    bg: ["--m-color-bg"],
    context: "body text on page bg",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-surface"],
    context: "text on Card/Modal/nav surface",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-surface-well"],
    context: "text on recessed well surface",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-surface-muted"],
    context: "text on muted surface (ghost Button hover)",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-surface-accent"],
    context: "primary text on accent plate",
    fg: "--m-color-surface-accent-on",
  },
  {
    bg: ["--m-color-surface-accent"],
    context: "muted text on accent plate",
    fg: "--m-color-surface-accent-muted",
  },
  {
    bg: ["--m-color-input-bg"],
    context: "TextField/SelectField/TextareaField input text",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-input-bg"],
    context: "form control boundary",
    fg: "--m-color-border-strong",
    required: 3,
  },
  {
    bg: ["--m-color-bg"],
    context: "focus indicator on page bg",
    fg: "--m-focus-ring",
    required: 3,
  },
  {
    bg: ["--m-color-surface"],
    context: "focus indicator on surface",
    fg: "--m-focus-ring",
    required: 3,
  },
  {
    bg: ["--m-color-surface-well"],
    context: "focus indicator on recessed well",
    fg: "--m-focus-ring",
    required: 3,
  },
  {
    bg: ["--m-color-input-bg"],
    context: "focus indicator on input",
    fg: "--m-focus-ring",
    required: 3,
  },
  {
    bg: ["--m-color-sidebar-bg"],
    context: "focus indicator in AppFrame sidebar",
    fg: "--m-focus-ring",
    required: 3,
  },
  {
    bg: ["--m-color-backdrop", "--m-color-bg"],
    context: "Modal panel focus indicator over backdrop",
    fg: "--m-focus-ring-on-backdrop",
    required: 3,
  },
  {
    bg: ["--m-color-header-bg", "--m-color-bg"],
    context: "AppFrame header text over translucent header",
    fg: "--m-color-text",
  },
  {
    bg: ["--m-color-bg"],
    context: "muted text on page bg (ProgressSteps labels)",
    fg: "--m-color-text-muted",
  },
  {
    bg: ["--m-color-surface"],
    context: "muted text on surface (field help, Metric label, Hero lede)",
    fg: "--m-color-text-muted",
  },
  {
    bg: ["--m-color-surface-well"],
    context: "muted text on recessed well (inactive Tabs)",
    fg: "--m-color-text-muted",
  },
  {
    bg: ["--m-color-surface-muted"],
    context: "muted text on muted surface",
    fg: "--m-color-text-muted",
  },
  {
    bg: ["--m-color-step-bg", "--m-color-bg"],
    context: "inactive ProgressSteps number badge",
    fg: "--m-color-text-muted",
  },
  {
    bg: ["--m-color-primary"],
    context: "primary Button label",
    fg: "--m-color-on-primary",
  },
  {
    bg: ["--m-color-primary-strong"],
    context: "primary Button hover label",
    fg: "--m-color-on-primary",
  },
  {
    bg: ["--m-color-danger"],
    context: "danger Button label",
    fg: "--m-color-on-primary",
  },
  {
    bg: ["--m-color-danger-bg", "--m-color-surface", "--m-color-bg"],
    context: "danger StatusPill/Notice",
    fg: "--m-color-danger",
  },
  {
    bg: ["--m-color-warning-bg", "--m-color-surface", "--m-color-bg"],
    context: "warning StatusPill/Notice",
    fg: "--m-color-warning",
  },
  {
    bg: ["--m-color-success-bg", "--m-color-surface", "--m-color-bg"],
    context: "success StatusPill/Notice",
    fg: "--m-color-success",
  },
  {
    bg: ["--m-color-info-bg", "--m-color-surface", "--m-color-bg"],
    context: "info StatusPill/Notice",
    fg: "--m-color-info",
  },
  {
    bg: ["--m-color-neutral-bg", "--m-color-surface", "--m-color-bg"],
    context: "neutral StatusPill/Notice",
    fg: "--m-color-neutral",
  },
  {
    bg: ["--m-color-surface"],
    context: "field error text on Card",
    fg: "--m-color-danger",
  },
  {
    bg: ["--m-color-bg"],
    context: "field error text on page bg",
    fg: "--m-color-danger",
  },
  {
    bg: ["--m-color-sidebar-bg"],
    context: "AppFrame sidebar nav text",
    fg: "--m-color-sidebar-text",
  },
];

type Rgba = [number, number, number, number];

function parseColor(token: ThemeTokenName, value: string): Rgba {
  const [r, g, b, alpha] = parseChannels(token, value);
  const inRange =
    [r, g, b].every(
      (channel) => Number.isFinite(channel) && channel >= 0 && channel <= 255,
    ) &&
    Number.isFinite(alpha) &&
    alpha >= 0 &&
    alpha <= 1;
  if (!inRange) {
    throw new Error(`validateTheme: out-of-range ${token} value "${value}"`);
  }
  return [r, g, b, alpha];
}

function parseChannels(token: ThemeTokenName, value: string): Rgba {
  const text = value.trim();
  const hex = text.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);
  if (hex) {
    const packed = parseInt(hex[1], 16);
    return [
      packed >> 16,
      (packed >> 8) & 0xff,
      packed & 0xff,
      hex[2] === undefined ? 1 : parseInt(hex[2], 16) / 255,
    ];
  }
  const short = text.match(/^#([0-9a-f]{3})$/i);
  if (short) {
    const [r, g, b] = short[1].split("");
    return parseChannels(token, `#${r}${r}${g}${g}${b}${b}`);
  }
  const rgb = text.match(
    /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)(?:\s*[/,]\s*([\d.]+))?\s*\)$/,
  );
  if (rgb) {
    return [
      Number(rgb[1]),
      Number(rgb[2]),
      Number(rgb[3]),
      rgb[4] === undefined ? 1 : Number(rgb[4]),
    ];
  }
  throw new Error(`validateTheme: cannot parse ${token} value "${value}"`);
}

function tokenColor(theme: ThemeTokens, token: ThemeTokenName): Rgba {
  const value = theme[token];
  if (value === undefined) {
    throw new Error(`validateTheme: theme is missing contract token ${token}`);
  }
  return parseColor(token, value);
}

function over(
  top: Rgba,
  base: [number, number, number],
): [number, number, number] {
  const alpha = top[3];
  return [
    top[0] * alpha + base[0] * (1 - alpha),
    top[1] * alpha + base[1] * (1 - alpha),
    top[2] * alpha + base[2] * (1 - alpha),
  ];
}

function luminance([r, g, b]: [number, number, number]): number {
  const channel = (value: number) => {
    const scaled = value / 255;
    return scaled <= 0.04045
      ? scaled / 12.92
      : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(
  fg: [number, number, number],
  bg: [number, number, number],
): number {
  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

function assertValidPair(pair: SemanticPair): void {
  if (pair.bg.length === 0) {
    throw new Error(
      `validateTheme: pair "${pair.context}" must name at least one bg token`,
    );
  }
  if (
    pair.required !== undefined &&
    !(Number.isFinite(pair.required) && pair.required >= 1)
  ) {
    throw new Error(
      `validateTheme: pair "${pair.context}" has an invalid required ratio ${pair.required}`,
    );
  }
}

export function validateTheme(
  theme: MorassTheme | ThemeTokens,
  options: ValidateThemeOptions = {},
): ValidationResult {
  const pairs: readonly (RequiredPair | SemanticPair)[] = [
    ...REQUIRED_PAIRS,
    ...(options.pairs ?? []),
  ];
  const tokens: ThemeTokens = theme;
  const failures: PairFailure[] = [];
  for (const pair of pairs) {
    assertValidPair(pair);
    const required = pair.required ?? DEFAULT_REQUIRED;
    let base = tokenColor(tokens, pair.bg[pair.bg.length - 1]).slice(0, 3) as [
      number,
      number,
      number,
    ];
    for (let index = pair.bg.length - 2; index >= 0; index -= 1) {
      base = over(tokenColor(tokens, pair.bg[index]), base);
    }
    const fg = over(tokenColor(tokens, pair.fg), base);
    const ratio = contrastRatio(fg, base);
    if (ratio < required) {
      failures.push({
        bg: [...pair.bg],
        context: pair.context,
        fg: pair.fg,
        ratio: Math.round(ratio * 100) / 100,
        required,
      });
    }
  }
  return { failures, ok: failures.length === 0 };
}
