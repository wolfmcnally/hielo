# Theming

Hielo's components draw their colours, type, spacing, sizes and motion from CSS custom properties named `--hielo-*`; only fixed details such as hairlines and drag indicators are not tokens. The default theme defines them; nothing else in Hielo styles your page, and it needs no reset. This page is the catalog of those properties: the public tokens an application may set, what each one does, its defaults and where it applies.

## Import

Import the stylesheet once, before any component renders:

```ts
import '@wolfmcnally/hielo/theme.css';
```

The package marks CSS files as side effects, so bundlers keep the import while tree-shaking JavaScript. The theme is required: components read its tokens without fallbacks.

For server-rendered pages, include the stylesheet in the initial document and set any theme or density attributes in the rendered HTML. The default palette and nested overrides apply before JavaScript runs, including when scripting is disabled.

## Theme and density

Two attributes choose the theme and the density for an element and everything inside it:

| Attribute | Values | Default |
|---|---|---|
| `data-hielo-theme` | `light`, `dark` | `light` |
| `data-hielo-density` | `comfortable`, `compact` | `comfortable` |

Set them on `<html>` for the whole page, or on any container for one region. Hielo does not follow the operating system's colour scheme by itself; to do so, set the attribute from `prefers-color-scheme`:

```ts
const dark = matchMedia('(prefers-color-scheme: dark)');
const apply = () => (document.documentElement.dataset.hieloTheme = dark.matches ? 'dark' : 'light');
dark.addEventListener('change', apply);
apply();
```

The playground's settings bar, on every page, has switches for both.

## Maintaining the default stylesheet

In the Hielo workspace, edit the paired default colours in `project/scripts/theme.mjs`. Edit selectors, density and the other CSS rules in `project/scripts/theme.template.css`. Regenerate the checked-in `project/packages/svelte/src/lib/theme.css` from the repository root:

```sh
./bin/node project/scripts/theme.mjs
```

Update the catalog below for any intentional public token change. The workspace build and release pack check the generated stylesheet for freshness. Applications use the resulting CSS through `@wolfmcnally/hielo/theme.css`.

## Tokens

Each token has one of three scopes:

- **Theme** tokens have a light and a dark value, set by the nearest element with `data-hielo-theme` (or `:root`).
- **Density** tokens have a comfortable and a compact value, set by the nearest element with `data-hielo-density` (or `:root`).
- **Global** tokens have one value, set on `:root`; no attribute changes them.

Value is the CSS type a token accepts: a colour, a length, a duration, a number, a font list, a shadow, or the `light` and `dark` keywords. "Adjusted by" lists the values an accessibility preference substitutes, described under [Accessibility preferences](#accessibility-preferences).

Text meets WCAG 2.2 AA contrast (4.5:1) on every surface it is drawn on, and control borders, state colours and the focus ring meet 3:1, in both themes; a test checks each pair, and checks that this page lists exactly the tokens and defaults the stylesheet declares.

### Theme tokens

| Token | Purpose | Value | Light | Dark | Adjusted by |
|---|---|---|---|---|---|
| `--hielo-color-scheme` | The colour scheme form controls and scrollbars follow, set as `color-scheme` on overlay and control roots | scheme | `light` | `dark` |  |
| `--hielo-color-background` | The page behind surfaces | colour | `#f4f7fa` | `#0e1620` |  |
| `--hielo-color-surface` | Content surfaces: table regions, filters and inputs; the tree is transparent and shows its host's background | colour | `#ffffff` | `#16212d` |  |
| `--hielo-color-surface-raised` | Header rows, menus, popovers, dialogs and the drag label | colour | `#ffffff` | `#1d2a38` |  |
| `--hielo-color-surface-hover` | A hovered, selected or active row, item or option | colour | `#eaf1f8` | `#223243` |  |
| `--hielo-color-text` | Body text and icons | colour | `#0e1a27` | `#e7eef5` |  |
| `--hielo-color-text-secondary` | Headings of table columns, hints and supporting text | colour | `#4b5b6c` | `#a6b4c2` |  |
| `--hielo-color-text-on-accent` | Text and icons on an accent background | colour | `#ffffff` | `#0a1a29` | forced colours: `HighlightText` |
| `--hielo-color-border` | Hairlines between rows, around regions and overlays | colour | `#d3dce5` | `#2f3f50` | more contrast: `var(--hielo-color-text-secondary)`; forced colours: `CanvasText` |
| `--hielo-color-border-control` | The boundary of a control: buttons, checkboxes, inputs | colour | `#7a8a9b` | `#7f90a2` | more contrast: `var(--hielo-color-text)`; forced colours: `ButtonText` |
| `--hielo-color-accent` | Primary buttons, checked controls, the current page, and link-style text | colour | `#0a6bb3` | `#6cc0ff` | forced colours: `Highlight` |
| `--hielo-color-accent-hover` | A hovered primary button | colour | `#085a97` | `#93d1ff` | forced colours: `Highlight` |
| `--hielo-color-focus-ring` | The keyboard focus outline and drop-target indicator | colour | `#0a6bb3` | `#6cc0ff` | forced colours: `Highlight` |
| `--hielo-color-backdrop` | The dimming behind a modal dialog | colour | `rgb(14 26 39 / 45%)` | `rgb(4 8 12 / 65%)` |  |
| `--hielo-color-status-success` | Success status text and icons | colour | `#1d7a37` | `#5fd07f` |  |
| `--hielo-color-status-error` | Error status text, icons, messages and invalid-field borders | colour | `#c0262d` | `#ff7b7b` |  |
| `--hielo-color-status-warning` | Warning status text and icons | colour | `#8a5a00` | `#f2b84b` |  |
| `--hielo-color-status-info` | Information and in-progress status text and icons | colour | `#0a6bb3` | `#6cc0ff` |  |
| `--hielo-color-status-neutral` | Neutral or stopped status text and icons | colour | `#5b6876` | `#a6b4c2` |  |
| `--hielo-shadow-overlay` | The elevation of menus, popovers and dialogs | shadow | `0 4px 20px rgb(14 26 39 / 18%), 0 1px 4px rgb(14 26 39 / 12%)` | `0 4px 24px rgb(0 0 0 / 50%), 0 1px 4px rgb(0 0 0 / 40%)` |  |

### Density tokens

| Token | Purpose | Value | Comfortable | Compact |
|---|---|---|---|---|
| `--hielo-space-1` | Spacing step 1, the smallest | length | `2px` | `2px` |
| `--hielo-space-2` | Spacing step 2 | length | `4px` | `2px` |
| `--hielo-space-3` | Spacing step 3: most cell and control padding | length | `8px` | `6px` |
| `--hielo-space-4` | Spacing step 4 | length | `12px` | `8px` |
| `--hielo-space-5` | Spacing step 5 | length | `16px` | `12px` |
| `--hielo-space-6` | Spacing step 6, the largest | length | `24px` | `16px` |
| `--hielo-control-height` | The height of buttons, inputs and other controls | length | `32px` | `26px` |
| `--hielo-row-height` | The height of a table row or tree item | length | `40px` | `30px` |
| `--hielo-tree-indent` | The indent of each hierarchy level in a tree or hierarchical table | length | `24px` | `16px` |

### Global tokens

| Token | Purpose | Value | Default | Adjusted by |
|---|---|---|---|---|
| `--hielo-font-family` | Every component's text | font list | `system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif` |  |
| `--hielo-font-size-1` | Small text: hints, counts and status details | length | `0.8125rem` |  |
| `--hielo-font-size-2` | Body text in controls, cells and menus | length | `0.875rem` |  |
| `--hielo-font-size-3` | The largest size: titles | length | `1.125rem` |  |
| `--hielo-line-height` | The line height of component text, as a multiplier | number | `1.43` |  |
| `--hielo-font-weight-normal` | Ordinary text, including row headers | number | `400` |  |
| `--hielo-font-weight-strong` | Column headings, button labels and titles | number | `650` |  |
| `--hielo-radius-1` | Small corners: inputs, filter tokens, selection boxes, placeholders and the drag label | length | `4px` |  |
| `--hielo-radius-2` | Large corners: buttons, menus, popovers and dialogs | length | `8px` |  |
| `--hielo-focus-ring-width` | The width of the keyboard focus outline; inset outlines follow it | length | `2px` |  |
| `--hielo-grid-column-min` | The narrowest a `Grid` column may be before the Grid drops to fewer columns; a Grid's `minColumnWidth` overrides it for that Grid alone | length | `14rem` |  |
| `--hielo-motion-duration` | The duration of transitions and the base of spinner and placeholder animation; never overrides reduced motion | duration | `160ms` | reduced motion: `0ms` |
| `--hielo-target-min` | The smallest pointer target: selection boxes and drag grips grow to at least this size, and resize handles to at least this width | length | `0px` | coarse pointer: `24px` |

Properties spelled `--_hielo-*` are private: components set them for their own layout and they are not part of the catalog. Set only the tokens above.

## Overriding tokens

An application may set any token on any element, after importing the theme, and the new value applies to that element's subtree. Three rules decide how far it reaches:

- **A theme or density boundary resets its own tokens.** An element with `data-hielo-theme` declares every theme token again, and an element with `data-hielo-density` every density token, so an ancestor's override of those tokens stops at it. Global tokens pass through both.
- **A value that differs by theme goes on the theme boundary.** Write it on the element that carries `data-hielo-theme`, with both your class and the attribute, such as `.brand[data-hielo-theme='dark']`, or `:root[data-hielo-theme='dark']` for the whole page. On that element it outranks the theme's own rule whatever the stylesheet order. A descendant selector such as `[data-hielo-theme='dark'] .brand` does not work: it still matches below a nested light boundary, where it would put dark colours on light surfaces.
- **An override on an element without the attribute is one value for every theme.** That suits global and density tokens, and colours you mean to keep in both themes.
- **Colour overrides yield to forced colours only if you let them.** Under `forced-colors: active` the theme maps focus ring, borders and accent to system colours on `:root` and every theme boundary; an override on the boundary outranks that mapping. Put colour overrides inside `@media (forced-colors: none)`, as the example below does.

### More contrast

Under `prefers-contrast: more`, two tokens are derived at each theme boundary: `--hielo-color-border-control` takes `--hielo-color-text`, and `--hielo-color-border` takes `--hielo-color-text-secondary`. An override of those text colours on the boundary flows into both. On an element without the attribute it does not, so repeat the derivation there:

```css
@media (prefers-contrast: more) {
  .notes {
    --hielo-color-border-control: var(--hielo-color-text);
    --hielo-color-border: var(--hielo-color-text-secondary);
  }
}
```

An unconditional override of either border token replaces the strengthened border, so set border tokens inside `@media (prefers-contrast: no-preference)` if you change them.

### Motion

`--hielo-motion-duration` sets the speed of Hielo's transitions; it never turns motion back on. Every transition runs only under `prefers-reduced-motion: no-preference`, and the spinner and loading placeholders stop under `reduce`, whatever the token says.

## Stability

*Proposed, awaiting the owner's ruling.* Token names, their scopes and the types they accept are public API: they freeze at 1.0.0 under [ADR-012](../architecture/adr/adr_012_public_api_and_releases.md), and until then follow the 0.x preview rules in [Versioning](../architecture/versioning.md). Default values are design choices and may be tuned in later releases, provided the contrast, focus, motion and target-size requirements on this page still hold. Private `--_hielo-*` properties and internal class names carry no promise.

## Example

The playground's Theming example restyles one "Harbour" region with its own accent, surfaces and large corners, in both themes, and leaves the rest of the page alone. The region carries the page's `data-hielo-theme`, so its theme-specific values sit on that boundary. They sit inside `@media (forced-colors: none)` too: on the boundary they would otherwise outrank the theme's forced-colours substitutions, and a forced-colours user would lose the system colours for focus and accent.

```css
@media (forced-colors: none) {
  .hielo-example-brand[data-hielo-theme='light'] {
    --hielo-color-accent: #0b6e69;
    --hielo-color-accent-hover: #095a56;
    --hielo-color-focus-ring: #0b6e69;
    --hielo-color-text-on-accent: #ffffff;
    --hielo-color-surface: #fbfdfc;
    --hielo-color-surface-raised: #ffffff;
    --hielo-color-surface-hover: #e2f0ee;
  }

  .hielo-example-brand[data-hielo-theme='dark'] {
    --hielo-color-accent: #5fd3c6;
    --hielo-color-accent-hover: #8ae0d6;
    --hielo-color-focus-ring: #5fd3c6;
    --hielo-color-text-on-accent: #06201d;
    --hielo-color-surface: #132321;
    --hielo-color-surface-raised: #1a2e2b;
    --hielo-color-surface-hover: #223d39;
  }
}
```

The radius is a global token, the same in both themes, so it goes on the class alone and survives the region's nested compact panel:

```css
.hielo-example-brand {
  --hielo-radius-2: 14px;
}
```

The Harbour palette meets the same contrast bars as the default one; the contrast test checks it. The complete example is `project/apps/playground/src/primitives/theming-example.css`.

Component roots carry a stable class (`hielo-button`, `hielo-menu`, `hielo-dialog` and so on), and the components whose chapters list a `class` prop accept one. Change appearance through tokens and those hooks rather than internal selectors, which may change.

## Accessibility preferences

- **Forced colours** (Windows High Contrast): focus ring, borders and accent map to system colours, and focus is always drawn with an outline, so it stays visible.
- **More contrast** (`prefers-contrast: more`): control borders take the text colour and other borders the secondary text colour; see [More contrast](#more-contrast).
- **Reduced motion**: `--hielo-motion-duration` becomes zero, transitions stop, the loading spinner stops rotating while staying visible, and loading placeholders stop pulsing.
- **Coarse pointer**: `--hielo-target-min` becomes 24 pixels, so selection boxes, resize handles and drag grips are at least 24 by 24.

Screenshot baselines lock both themes and densities; see [Visual Baselines](../architecture/visual_baselines.md).
