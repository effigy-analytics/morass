# Morass

Morass is a zero-dependency React UI framework for durable product interfaces: app shells, dense operational ledgers, cultural programs, forms, modal workflows, and library companions.

Morass differentiates on two coupled ideas:

1. **Predesigned Full-Physics Design Families (`mineral`, `carpenter`, `playbill`, `neo`):** Switching `data-m-family` transforms surface colors, corner geometry, border joinery, shadow physics, recessed CSS patterns, metric leader lines, and typography across the exact same React component tree.
2. **Machine-Enforced Visual & Accessibility Contracts:** Every shipped family (`light` and `dark`) is verified in CI by `validateTheme` at WCAG AA `4.5:1` for text and `3:1` for control boundaries and focus indicators, alongside tested keyboard, live-region, reduced-motion, and forced-colors behavior.

## Installation

```bash
npm install @effigy-analytics/morass
```

```tsx
import {
  AppFrame,
  Button,
  Card,
  Metric,
  SeamCell,
  SeamGrid,
  StatusPill,
  ThemeToggle,
} from "@effigy-analytics/morass";
import "@effigy-analytics/morass/styles.css";
```

## Primitives

- **Structure:** `AppFrame`, `ShellLayout`, `SeamGrid`, `SeamCell`, `Hero`, `PageHeader`, `PageSection`
- **Content & feedback:** `Card`, `Notice`, `EmptyState`, `NotFound`, `Skeleton`
- **Actions:** `Button`, `ButtonLink` (with router `render` delegation)
- **Forms:** `TextField`, `TextareaField`, `SelectField`, `ChoiceGroup`, `ChoiceCard`, `CopyField`
- **Data & navigation:** `StatusPill`, `Metric` (stacked or `inline` leader-line), `ProgressSteps`, `ProgressBar`, `FocusSprint`, `Tabs` (`mode="tabs"` or `mode="selection"`), `ThemeToggle`, `Modal`
- **Subpaths:** `@effigy-analytics/morass/reminders` (`DueState`, `getDueStateTone`, `formatRelativeDue`) and `@effigy-analytics/morass/focus` (pure focus-session, browser-presence, and TumbleTime deep-link helpers)

## Design Families & Color Modes

Morass ships four families (`data-m-family`):

- **`mineral`** _(default)_ — Calm stone & botanical pine foundation (`8px` soft radii, subtle diffuse elevation, sans UI).
- **`carpenter`** — Workshop & drafted field spec (`0px` joined seams, `-45deg` architectural hatch on recessed tracks, `45°` chamfered monospace controls, dotted print leader metrics).
- **`playbill`** — Creative arts & cultural program (editorial serif headings, `3px double` rules, cotton ivory & velvet plum-obsidian darks, framed `2px` badges).
- **`neo`** — Gaming & digital hardware (`2px` borders, `4px` hard offset shadows, `8px` dot-matrix recessed tracks, phosphor-emerald & cobalt accents).

Color mode (`data-m-theme`) is orthogonal and cascades on `:root` or any subtree:

```html
<html>
  <!-- mineral + OS system preference -->
  <html data-m-family="playbill" data-m-theme="light">
    <!-- light-first default -->
    <html data-m-family="carpenter" data-m-theme="system">
      <!-- explicit OS preference -->
      <html data-m-family="neo" data-m-theme="dark">
        <!-- pinned dark -->
      </html>
    </html>
  </html>
</html>
```

## Theme Contract (`validateTheme`)

All styles live inside `@layer morass`, so unlayered consumer CSS always wins regardless of import order. Validate custom token overrides and application-specific semantic pairs in CI:

```ts
import { families, validateTheme } from "@effigy-analytics/morass";

const result = validateTheme(
  {
    ...families.playbill.light,
    "--app-pick-bg": "#f4dfdd",
    "--app-pick-on": "#742f35",
  },
  {
    pairs: [
      {
        bg: ["--app-pick-bg"],
        context: "favorite pick badge",
        fg: "--app-pick-on",
      },
    ],
  },
);
```

## Documentation

- [Design Families guide](docs/design-families.md)
- [Public contract](docs/public-contract.md)
- [Migrating to 0.10](docs/migrations/0.10.md)
- [Hosted showcase](https://effigy-analytics.com/morass)

## Development

```bash
npm ci
npm run check
npm run install:check
```

## License

[MIT](LICENSE)
