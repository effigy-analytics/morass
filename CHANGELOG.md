# Changelog

All notable Morass changes should be recorded here before publishing a package version.

## 0.10.1

- **Focus & Browser Presence Subpath (`@effigy-analytics/morass/focus`) + `<FocusSprint />`:** Adds a pure TypeScript focus-session and browser-presence state machine (`startFocusSession`, `pauseFocusSession`, `resumeFocusSession`, `recordFocusVisibility`, `reconcileFocusPresence`, `getFocusSessionSnapshot`, `createFocusCompletionReceipt`, `buildTumbleTimeHref`, `parseTumbleTimeIntentSearch`) alongside the embeddable `<FocusSprint />` React primitive for maintenance rituals (`10m` / `15m` / `20m` presets, `auto-pause` vs `track-only` tab-visibility presence modes, tabular countdown, `document.title` sync, optional `storageKey` persistence, and TumbleTime deep-link handoff).

## 0.10.0

- **Breaking — Design Families & Physics Token Architecture:** Replaces the additive `0.5`–`0.9` craft utilities, metallic fixtures (`Fixture`, `Plaque`, `Medallion`, `Rail`), and `MATERIAL_TREATMENTS` / `STUDIO_TREATMENTS` maps with four predesigned, full-physics **Design Families** (`mineral`, `carpenter`, `playbill`, `neo`) exported via `FAMILY_NAMES` and `families` (`themes` aliases `families.mineral`). Switching `data-m-family` transforms colors, corner geometry, border joinery, elevation, recessed CSS patterns, metric leader lines, and typography on the same component tree. All 8 built-in `(family × mode)` themes pass `validateTheme` at WCAG AA.
- **Orthogonal `system` / `light` / `dark` color modes & `ThemeToggle`:** Adds explicit `data-m-theme="system"` support alongside unset root auto-switching and pinned `data-m-theme="light"` / `data-m-theme="dark"` subtrees. Adds `ThemeToggle` (with `defaultPreference` for light-first or system-default apps) and `applyThemePreference`.
- **New primitives:** Adds `SeamGrid` and `SeamCell` (joined architectural layouts), `Notice` (inline status/callout banner with `live` semantics), `TextareaField`, `ChoiceGroup` and `ChoiceCard` (accessible radio/checkbox option rows), `ProgressBar` (solid fill + `--m-pattern-recessed` capacity track), `Skeleton` (reduced-motion safe), and `CopyField` (polite live region + manual-copy fallback when clipboard access is denied).
- **Upgraded primitives & contracts:** `validateTheme(theme, { pairs })` validates custom application `SemanticPair`s alongside `REQUIRED_PAIRS`. `Card` adds `tone` (`"default" | "accent" | "well"`) with surface-contextual ink inheritance and `titleAs`; `PageHeader` and `EmptyState` add `titleAs`; `Metric` adds `inline` leader-dot layout and `tabular-nums`; `ButtonLink` and `NotFound` add router-delegating `render` / `renderHomeLink` callbacks; `AppFrame` and `ShellLayout` replace the dark `#143330` sidebar slab with a recessed family sidebar and add `sidebarCollapsed` and `maxWidth`; `Modal` isolates background siblings with `inert` and locks `document.body` scroll while open.

## 0.9.0

- Adds the opt-in Studio Workbench foundation without changing existing
  component defaults: pastel-green workbench, sheet and index-card surfaces,
  causal highlighter and torn-end tape treatments, controlled paper-edge
  variants, stacked sheets, and a stateful felt action treatment.
- Exports `STUDIO_TREATMENTS`, a six-role selector map for workbench, sheet,
  index-card, highlight, attachment, and action treatments.
- Extends built-in light/dark themes and `REQUIRED_PAIRS` with the Studio
  Workbench tokens and text combinations. Highlighter, workbench, sheet,
  index-card, and felt-action pairings are gated at WCAG AA.
- Adds semantic-agnostic binder-tab CSS primitives with long-label overflow,
  explicit active/current treatments, visible focus, reduced-motion behavior,
  and forced-colors fallbacks.

## 0.8.0

- Adds `Fixture`, `Plaque`, `Medallion`, and `Rail` as composable structural material primitives. The new brass, patina, inset, and struck-metal tokens support explicit light and dark themes; Plaque and Medallion text join the contrast contract; and forced-colors mode flattens decorative gradients while preserving boundaries and hierarchy.

## 0.7.1

- Fixes release publication under npm 12 by passing the canonical package tarball to `npm publish` as an absolute filesystem path.

## 0.7.0

- Reconciles package, lockfile, changelog, tag, and registry controls around public npmjs as the canonical release source.
- Associates field help and errors with their controls, names Modal dialogs from their visible headings, and gives `Tabs` explicit `tabs` and `selection` modes.
- Enforces 3:1 focus-indicator and form-control-boundary contrast across page, surface, input, sidebar, and Modal-backdrop contexts.

## 0.6.0

- New **`ShellLayout`** — the opinionated Effigy app shell over `AppFrame`.

## 0.5.1

- `Card` gains `subtitle` and `noPadding`.

## 0.5.0

- Craft materialism palette and `PageHeader`, `EmptyState`, and `NotFound` components.

## 0.4.1

- Hardens `validateTheme` channel/alpha bounds, `Modal` focus recapture, and `Tabs` fallback reachability.

## 0.4.0

- Exports `themes` and `validateTheme` WCAG AA contract; adds `Modal` focus trap and `Tabs` roving tabindex.

## 0.3.0

- Adds dark theme, `@layer morass`, `ButtonLink`, `Hero`, and `PageSection`.

## 0.1.1

- Moves package ownership to `@effigy-analytics/morass`.

## 0.1.0

- Initial package foundation.
