# Morass 0.10 — Design Families & Physics Token Architecture

**Date:** 2026-12-05  
**Status:** Ratified design direction for the `0.10.0` pre-1.0 milestone  
**Scope:** Multi-PR architectural shift replacing the additive `0.5`–`0.9` craft/fixture layers with parameterized Design Families (`mineral`, `carpenter`, `playbill`, `neo`), orthogonal `system` / `light` / `dark` color-mode resolution, and consumer-proven structural primitives.

---

## 1. Context & Problem

Between `0.1.0` and `0.9.0`, Morass accumulated four visual layers inside `src/styles.css`:

1. **`0.1`–`0.4` operational base:** Accessible React primitives, `@layer morass`, and `validateTheme` WCAG enforcement, styled as rounded teal SaaS cards with a dark `#143330` sidebar.
2. **`0.5`–`0.7` craft utilities:** Opt-in `.m-canvas-grid`, `.m-paper--taped`, `.m-postit`, `.m-felt--*`, and `.m-stitch` classes.
3. **`0.8` structural metal fixtures:** `Fixture`, `Plaque`, `Medallion`, and `Rail` with multi-stop brass/silver/bronze radial gradients.
4. **`0.9` Studio Workbench utilities:** Opt-in `.m-workbench`, `.m-sheet`, `.m-index-card`, `.m-binder-tabs`, `.m-highlight`, `.m-tape`, and `.m-felt-action` selectors.

This additive layering created two problems:

- **Internal split personality:** Default React components still rendered as generic rounded SaaS boxes unless consumers composed parallel utility classes and dozens of local CSS overrides, while the literal stationery/brass props (masking tape, tilted post-its, sewing stitches, corner rivets, ruled index cards) felt too aggressive and literal for general product interfaces.
- **Ecosystem sameness:** In most React UI libraries, "theming" only swaps hex colors and border-radius values over an identical rounded-box wireframe. A single subdued palette alone looks indistinguishable from a customized SaaS starter kit.

---

## 2. Core Thesis — Predesigned Full-Physics Design Families

Morass `0.10.0` differentiates on two coupled guarantees:

1. **Predesigned Design Families (`data-m-family`):** Morass ships a curated collection of distinct, modern design families—not mere color swaps. Switching `data-m-family` transforms **surface colors, corner silhouettes, border joinery, elevation physics, recessed CSS patterns, metric leader lines, and typography** across the **exact same React component tree** with zero JSX changes.
2. **Machine-Enforced Contracts Across Every Family:** Components never fork CSS selectors per family. Every family is a pure token set (`light` and `dark`), and `validateTheme` audits all `N families × 2 color modes` in CI at WCAG AA `4.5:1` for text and `3:1` for control boundaries and focus indicators.

---

## 3. Orthogonal Family & Color-Mode Resolution

Family identity (`data-m-family`) and brightness mode (`data-m-theme`) are independent attributes that work at `:root` or on any nested DOM subtree.

### 3.1 Family Selection (`data-m-family`)

- `<html data-m-family="mineral">` (or no `data-m-family` attribute): Calm modern stone & botanical pine foundation (**default**).
- `<html data-m-family="carpenter">`: Drafted workshop & field-manual utility.
- `<html data-m-family="playbill">`: Editorial & cultural evening program.
- `<html data-m-family="neo">`: Crisp neo-deck & gaming hardware.

Because families are pure `--m-*` custom property blocks, any subtree can scope a different family (for example, rendering all four families side-by-side in an interactive showcase).

### 3.2 Color-Mode Selection (`data-m-theme`) — System Default & Light-First Pinning

Morass supports both automatic operating-system color adaptation (as the zero-config framework default) and explicit light-first application defaults:

| Markup                         | Behavior                                                                                                                                                                      | Intended Use                                                                                                                        |
| :----------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| `<html>` _(no `data-m-theme`)_ | **Framework default (`system`):** Uses the active family's `light` tokens by default and switches to that family's `dark` tokens under `@media (prefers-color-scheme: dark)`. | Zero-configuration consumers that want OS-following behavior out of the box.                                                        |
| `<html data-m-theme="system">` | **Explicit `system`:** Identical to omitting `data-m-theme` (fixes the `0.9` gap where setting `"system"` suppressed `:root:not([data-m-theme])`).                            | Persisting a user's explicit "Follow system" choice in `ThemeToggle`.                                                               |
| `<html data-m-theme="light">`  | **Pinned `light`:** Forces the active family's complete `light` token set and `color-scheme: light`, ignoring OS dark mode and resetting any dark ancestor.                   | **Recommended for light-first applications** that prefer a crisp daylight presentation until the user explicitly chooses dark mode. |
| `<html data-m-theme="dark">`   | **Pinned `dark`:** Forces the active family's `dark` token set and `color-scheme: dark` on `:root` or any subtree.                                                            | Dark-first routes or user-selected dark mode.                                                                                       |

Morass `0.10.0` also exports a `ThemeToggle` control (and `ThemePreference = "light" | "dark" | "system"`) with a configurable `defaultPreference` prop (`"system"` by default; apps that prefer light-first pass `defaultPreference="light"` and set `data-m-theme="light"` on `<html>`).

---

## 4. Zero-Branching Token Architecture

Components in `@layer morass` read **zero family-specific class names** and **zero raw colors**. Every visual difference between families is parameterized through two token groups (~40 tokens total, down from 88 in `0.9.0`).

### 4.1 Semantic Color Tokens (~26 tokens, `validateTheme` audited)

- **Surfaces:**
  - `--m-color-bg` — Page ground
  - `--m-color-surface` — Primary card, modal, and raised sheet surface
  - `--m-color-surface-well` — Recessed tray, unfilled meter track, and muted grouping surface
  - `--m-color-surface-accent` — Proportional accent plate (soft mineral tint in light mode; lifted tonal plate in dark mode—never a jarring black hole in light mode)
  - `--m-color-surface-accent-on` — Primary ink on `--m-color-surface-accent`
  - `--m-color-surface-accent-muted` — Secondary ink on `--m-color-surface-accent`
  - `--m-color-input-bg` — Form control background
  - `--m-color-header-bg` — Translucent or solid sticky header surface
  - `--m-color-sidebar-bg` / `--m-color-sidebar-text` — Recessed `AppFrame` sidebar surface and foreground (replaces the hardcoded `#143330` dark slab)
  - `--m-color-backdrop` — Modal scrim
- **Ink & Borders:**
  - `--m-color-text` / `--m-color-text-muted`
  - `--m-color-border` / `--m-color-border-strong`
  - `--m-focus-ring` / `--m-focus-ring-on-backdrop`
- **Actions & Semantic Tones:**
  - `--m-color-primary` / `--m-color-primary-strong` / `--m-color-on-primary`
  - Paired foreground + background tokens for `neutral`, `info`, `success`, `warning`, and `danger` (`--m-color-{tone}` + `--m-color-{tone}-bg`).

**Surface-contextual ink inheritance:** Placing controls, muted labels, or pills inside `.m-card--accent` (`--m-color-surface-accent`) automatically remaps local `--m-color-text` and `--m-color-text-muted` to `--m-color-surface-accent-on` and `--m-color-surface-accent-muted`, eliminating manual per-surface dark-mode overrides in consumers.

### 4.2 Structural Physics & Typography Tokens (~14 tokens)

| Token                                | Role Across Families                                                                                                                                                                      |
| :----------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--m-font-display`                   | Heading & title voice (clean sans in `mineral`/`carpenter`/`neo`; high-contrast editorial serif in `playbill`)                                                                            |
| `--m-font-sans`                      | Body copy and form input stack                                                                                                                                                            |
| `--m-font-mono`                      | Tabular figures, code, and technical identifiers                                                                                                                                          |
| `--m-font-tag`                       | `StatusPill`, badge, and action typography (`sans` in `mineral`/`playbill`; `mono` in `carpenter`/`neo`)                                                                                  |
| `--m-title-tracking`                 | Display heading letter-spacing (`-0.01em` to `-0.035em`)                                                                                                                                  |
| `--m-radius`                         | Container border radius (`8px` `mineral`, `0px` `carpenter`, `2px` `playbill`, `6px` `neo`)                                                                                               |
| `--m-radius-control`                 | Button and input border radius (`6px` `mineral`, `0px` `carpenter`, `2px` `playbill`, `5px` `neo`)                                                                                        |
| `--m-radius-pill`                    | `StatusPill` and meter radius (`999px` `mineral`, `0px` `carpenter`, `2px` `playbill`, `4px` `neo`)                                                                                       |
| `--m-border-width`                   | Primary structural border thickness (`1px` `mineral`/`carpenter`/`playbill`, `2px` `neo`)                                                                                                 |
| `--m-header-rule`                    | Card/section header bottom rule (`1px solid` `mineral`/`carpenter`, `3px double` `playbill`, `2px solid` `neo`)                                                                           |
| `--m-shadow` / `--m-shadow-modal`    | Card and dialog elevation (soft diffuse in `mineral`/`playbill`; `3px 3px 0` drafted offset in `carpenter`; `4px 4px 0` solid ink offset in `neo`)                                        |
| `--m-control-shadow`                 | Primary button keycap ledge (`0 1px 2px` `mineral`, `none` `carpenter`, `inset 0 1px 0` `playbill`, `2px 2px 0` / `0 3px 0` `neo`)                                                        |
| `--m-control-clip` / `--m-pill-clip` | Geometric corner silhouette (`none` vs `45°` `4px–5px` chamfer polygon in `carpenter`)                                                                                                    |
| `--m-pattern-recessed`               | Procedural CSS background image on unfilled meter tracks and pending rows (`none` in `mineral`/`playbill`; `-45deg` architectural hatch in `carpenter`; `8px` radial dot matrix in `neo`) |
| `--m-leader-display`                 | Controls dotted print leader lines inside `Metric` rows (`none` in `mineral`/`neo`; `block` in `carpenter`/`playbill`)                                                                    |

---

## 5. The Four Shipped Design Families

### 5.1 `mineral` (Default — Calm Modern Baseline)

- **Intended character:** High-trust, SaaS-adjacent restraint. Warm limestone (`#f4f2ec`) and crisp ivory (`#fcfbf8`) in light mode; deep obsidian-pine (`#121614` / `#191f1c`) in dark mode; botanical forest primary (`#1f5c4b` / `#4db093`).
- **Physics:** `8px` container radius, `6px` controls, `999px` pills, `1px` hairlines, quiet diffuse shadows, no hatch patterns, clean system sans-serif throughout.
- **Fit:** Company hubs, financial snapshots, settings, and external adopters wanting an approachable starting point that avoids cold Tailwind slate-blue clichés.

### 5.2 `carpenter` (Workshop & Field-Manual Utility)

- **Intended character:** Honest blue-collar drafted specification. Putty/canvas (`#eae5da` / `#f8f6f0`) in light mode; shop-slate (`#121617` / `#191f21`) in dark mode; workwear pine (`#234f46` / `#58b09c`) and safety ochre (`#7c4a15` / `#f0bc79`).
- **Physics:** `0px` square seam-joined panels, `3px 3px 0` drafted shadow, `45°` `4px–5px` chamfered buttons and status tags in monospace type, `-45deg` `1px` architectural hatching on recessed/pending zones, and dotted print leader lines (`······`) connecting `Metric` labels to `tabular-nums` values.
- **Restraint rule:** Sequence numbers appear only on genuinely ordered steps; avoid `[A]`/`[B]` row prefixes or decorative corner crosshairs.
- **Fit:** Household maintenance/ops ledgers, infrastructure/runtime inspectors, and developer/homelab dashboards.

### 5.3 `playbill` (Creative Arts & Cultural Program)

- **Intended character:** Refined evening ceremony & editorial print. Cotton stock (`#f6f1e7` / `#fffdf9`) with blush-sand accent plates (`#f2e6dc`) in light mode; velvet plum-obsidian (`#131016` / `#1c1821`) with gilt gold (`#e0b865`), slate-fjord, and vermilion-rose accents in dark mode.
- **Physics:** High-contrast serif display headings (`Iowan Old Style`, `Palatino Linotype`, `Georgia`), `3px double` header rules, `2px` tailored corners, `1px` framed ticket-style status badges, and dotted print leader metrics.
- **Fit:** Award-show ballots, cultural rankings, publishing, and curated editorial experiences.

### 5.4 `neo` (Gaming & Digital Hardware)

- **Intended character:** Tactile handheld-deck & modern indie-game energy. Cool bone (`#eef2f0` / `#ffffff`) in light mode; deep OLED deck-graphite (`#0c1014` / `#141b22`) in dark mode; phosphor-emerald (`#0f765e` / `#2dd4aa`) and cobalt accents.
- **Physics:** Crisp `2px` high-contrast borders, punchy `4px 4px 0` solid offset shadows, tactile `2px`-travel keycap buttons, monospace bordered status tags, and an `8px` radial dot-matrix fill inside recessed meter tracks.
- **Fit:** Game library companions, studio storefronts, and interactive entertainment tools.

---

## 6. Surface Pruning (Retiring `0.5`–`0.9` Craft & Brass Layers)

Because Morass is pre-`1.0`, `0.10.0` cleanly removes the superseded literal craft and metallic-gradient surfaces rather than carrying dead CSS weight forward into `1.0.0`:

- **Removed components:** `Fixture`, `Plaque`, `Medallion`, `Rail` (replaced by `Card` `tone="accent"`, `SeamGrid`, and `StatusPill`).
- **Removed maps & types:** `MATERIAL_TREATMENTS`, `MaterialRole`, `STUDIO_TREATMENTS`, `StudioTreatmentRole`.
- **Removed CSS utilities & tokens:** `.m-canvas-grid`, `.m-paper`, `.m-paper--taped`, `.m-postit`, `.m-felt*`, `.m-stitch`, `.m-workbench`, `.m-sheet*`, `.m-index-card*`, `.m-binder-tab*`, `.m-highlight*`, `.m-tape*`, `.m-felt-action`, and their ~45 dedicated `--m-fixture-*`, `--m-medallion-*`, `--m-felt-*`, `--m-postit-*`, and `--m-workbench-*` tokens.
- **Forced-colors & reduced-motion:** Preserved and simplified to cover all four families' clip-paths, borders, patterns, and transitions (`forced-colors: active` flattens `--m-pattern-recessed` to `none` and ensures `1px solid ButtonText` boundaries even when `clip-path` is active).

`docs/migrations/0.10.md` will document exact mechanical replacements for each retired symbol.

---

## 7. Component Upgrades & Consumer-Proven Primitives

Morass remains deliberately small—not a widget race with Radix or Shadcn. Only capabilities independently duplicated across multiple applications enter the root export:

1. **Already on `main` (shipping in `0.10.0`):**
   - `CopyField` (#106) with polite live-region feedback and clipboard-denial fallback.
   - `validateTheme(theme, { pairs })` (#105) for consumer-defined semantic pairs.
2. **Upgrades to existing primitives:**
   - `Card`: add `tone?: "default" | "accent" | "well"` and `titleAs?: "h1" | "h2" | "h3" | "h4"`.
   - `PageHeader` & `EmptyState`: add `titleAs` so consumers never violate heading hierarchy.
   - `Metric`: add `inline?: boolean` (horizontal row with optional `--m-leader-display` dotted leader line) and `font-variant-numeric: tabular-nums`.
   - `ButtonLink` & `NotFound`: add router-agnostic `render` / `asChild` support so SPA routers preserve client navigation without custom wrapper files.
   - `AppFrame` & `ShellLayout`: replace dark `#143330` sidebar default with `--m-color-sidebar-bg` recessed surface; add `sidebarCollapsed?: boolean` and `maxWidth?: string` hooks; update `ShellLayout` non-prod `environment` pill to use `StatusPill tone="warning"` instead of `.m-felt.m-stitch`.
   - `Modal`: back with native `<dialog>` (or sibling `inert` + scroll lock) so screen-reader virtual cursors cannot walk background content while open.
3. **New focused primitives:**
   - `SeamGrid` (`<SeamGrid columns={...}>` + `SeamCell`): shared-border architectural container that joins cells along `1px` seams in `carpenter`/`playbill` and spaces cleanly in `mineral`/`neo`.
   - `Notice`: inline status/callout banner (`tone?: Tone`, optional `title` and `action`, explicit `role="status"` / `role="alert"` opt-in).
   - `TextareaField`: multi-line counterpart to `TextField` sharing identical label/help/error ARIA wiring.
   - `ChoiceGroup` / `ChoiceCard`: accessible radio and checkbox option rows with selected accent edge and description slot.
   - `ProgressBar`: accessible progress/capacity bar pairing solid `--m-color-primary` committed fill with `--m-pattern-recessed` unfilled capacity.
   - `Skeleton`: minimal reduced-motion-safe loading placeholder.
   - `ThemeToggle`: accessible light/dark/system (or two-state light/dark) switcher with `defaultPreference?: "system" | "light" | "dark"`.

---

## 8. Machine-Enforced Verification Contract

1. **`themes.ts` Export Shape:**
   - Export `families: Record<MorassFamilyName, { light: MorassTheme; dark: MorassTheme }>` (`MorassFamilyName = "mineral" | "carpenter" | "playbill" | "neo"`).
   - Keep `themes = families.mineral` as a backward-compatible alias for single-theme callers.
2. **8-Way Contrast Gate (`contract.test.ts`):**
   - Run `validateTheme` across every `(family, mode)` pair (`8` total themes).
   - Expand `REQUIRED_PAIRS` to cover `--m-color-surface-accent-on` and `--m-color-surface-accent-muted` over `--m-color-surface-accent`, text and muted text over `--m-color-surface-well`, `--m-color-sidebar-text` over `--m-color-sidebar-bg`, and `3:1` control/focus contrast on all surfaces.
3. **Stylesheet Invariants (`styles.test.ts`):**
   - Assert every family declares the exact same token keys as `families.mineral.light`.
   - Assert `[data-m-theme="dark"]` and `@media (prefers-color-scheme: dark)` blocks match for every family, covering both `:root:not([data-m-theme])` and `[data-m-theme="system"]`.
   - Assert `[data-m-theme="light"]` completely resets all tokens when nested inside a dark ancestor.
   - Assert zero raw hex/rgb color literals exist outside declared family token blocks.

---

## 9. Phased Execution Plan

1. **PR 1 — Token Physics & Four Design Families (`morass`):**
   - Implement the 40-token schema, `families` (`mineral`, `carpenter`, `playbill`, `neo`), orthogonal `data-m-family` × `data-m-theme` (`system` / `light` / `dark`) CSS generation/sync tests, 8-theme `validateTheme` gate, and retirement of `0.5`–`0.9` craft/fixture symbols + `docs/migrations/0.10.md`.
2. **PR 2 — Primitives, Accessibility Hardening & `0.10.0` Release (`morass`):**
   - Ship `SeamGrid`, `Notice`, `TextareaField`, `ChoiceGroup`, `ProgressBar`, `Skeleton`, `ThemeToggle` (`defaultPreference`), `Card`/`Metric`/`AppFrame`/`ButtonLink`/`Modal` upgrades, React 18 & 19 tarball install checks, and `docs/public-contract.md` update.
3. **PR 3+ — Showcase & Consumer Convergence (Downstream Repos):**
   - Upgrade `/morass` showcase with a live 4-family × light/dark/system interactive switcher; align each consuming application to its target family (`mineral`, `carpenter`, `playbill`, or `neo`) with `data-m-theme="light"` on light-first properties, deleting legacy per-app CSS workarounds.
