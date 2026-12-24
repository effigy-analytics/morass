# Morass Design Families

Morass ships four predesigned, full-physics Design Families built on a single React component and accessibility contract. Switching `data-m-family` transforms colors, corner silhouettes, border joinery, elevation physics, recessed CSS patterns, metric leader lines, and typography—without changing component JSX.

Every family ships both `light` and `dark` token sets, audited in CI against `REQUIRED_PAIRS` (`4.5:1` text contrast and `3:1` control-boundary and focus-indicator contrast).

## Choosing a family and color mode

Set `data-m-family` and `data-m-theme` on `<html>` (or on any nested subtree):

```html
<!-- Framework zero-config default: mineral family, follows OS light/dark -->
<html>
  <!-- Light-first application default (ignores OS dark until user toggles) -->
  <html data-m-family="playbill" data-m-theme="light">
    <!-- Explicit system preference -->
    <html data-m-family="carpenter" data-m-theme="system">
      <!-- Explicit dark mode -->
      <html data-m-family="neo" data-m-theme="dark"></html>
    </html>
  </html>
</html>
```

Use `<ThemeToggle defaultPreference="light" storageKey="app-theme" />` when you want a light-first initial experience that still lets users switch between `Light`, `Dark`, and `System`.

## Shipped families

| Family                  | `data-m-family` | Visual & structural physics                                                                                                                                                                                                                  |
| ----------------------- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Mineral** _(default)_ | `"mineral"`     | Calm SaaS-adjacent foundation: warm stone (`#f4f2ec`) & obsidian-pine (`#121614`), `8px` soft radii, subtle diffuse elevation, sans typography, rounded pill tags.                                                                           |
| **Carpenter**           | `"carpenter"`   | Workshop & field specification: putty canvas & shop-slate dark, `0px` joined seam grids, `-45deg` architectural hatch on recessed/unfilled tracks, `45°` chamfered monospace tags and buttons, dotted print leader lines on inline `Metric`. |
| **Playbill**            | `"playbill"`    | Creative arts & cultural edition: warm cotton stock & velvet plum-obsidian darks, high-contrast serif display headings, `3px double` header rules, `2px` framed ticket badges, gilt & terracotta accents, dotted print leader lines.         |
| **Neo**                 | `"neo"`         | Gaming & handheld hardware: cool bone & OLED deck-graphite, crisp `2px` borders, `4px 4px 0` solid offset shadows, mechanical keycap travel, `8px` radial dot-matrix recessed tracks, phosphor-emerald & cobalt accents.                     |

## Programmatic access and CI validation

```ts
import {
  FAMILY_NAMES,
  families,
  validateTheme,
} from "@effigy-analytics/morass";

for (const name of FAMILY_NAMES) {
  validateTheme(families[name].light);
  validateTheme(families[name].dark);
}
```
