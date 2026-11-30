# Accessibility Report

What the automated checks establish about Hielo's accessibility, in which browsers, and what only a person can judge. The first public release cites this page; a manual audit still marked "not yet run" below is an unmet release criterion until it is run or the project's owner waives it.

## Browsers the checks run in

Development runs desktop Chromium locally on macOS. The release profile exercises the matrix below using the builds that locked Playwright 1.65.1 ships: Chromium 159, Firefox 159 and WebKit 27.2. It also runs the playground's separate Chromium touch project. WebKit is the engine behind Safari, not Safari itself, and the Chromium project is not branded Chrome or Edge.

| Check | Chromium | Firefox | WebKit |
|---|---|---|---|
| Functional, keyboard and focus specs | yes | yes | yes |
| Automated accessibility scans (`accessibility.spec.ts`) | yes | yes | yes |
| Server rendering and hydration (`hydration.spec.ts`) | yes | yes | yes |
| Exact rendered-row and DOM-size budgets (`performance.spec.ts`) | yes | yes | yes |
| Screenshot baselines (`visual.spec.ts`) | yes | no | no |
| What the browser forces under forced colours (`badge-category.spec.ts`, `theming.spec.ts`) | yes | yes | no |
| Timing budgets | yes, on a recorded machine profile | printed only | printed only |
| Touch, with a coarse pointer (`touch.spec.ts`) | emulated phone | no | no |

Screenshots stay in one engine because a second and third set of images would triple the baselines without catching a defect the functional specs miss; timings stay in one because they differ more between engines than between versions of Hielo; touch is emulated, so real phones are part of the manual audit below.

## What the automated checks prove

- **Scans** (`accessibility.spec.ts`). axe's WCAG 2.x A and AA rules over the primitives, the table showcase, the custom table, the file browser and the virtualized views, in light and dark themes and comfortable and compact densities, closed and with menus, dialogs, editors, preferences, the property filter and a drag in progress. A scan that ends any other way than a clean report counts as a failure. In Firefox, scans with the file browser's tree on the page run one rule everywhere except over the tree, for the reason below.
- **Keyboard models.** The grid's keys (`table-grid.spec.ts`, `table-custom.spec.ts`), the treegrid's (`treegrid.spec.ts`), the tree's (`tree.spec.ts`), the virtualized views' (`scale.spec.ts`) and the property filter's (`property-filter.spec.ts`), checking where focus lands and what is selected; a native table's ordinary Tab order (`table-grid.spec.ts`, `table-custom.spec.ts`); range selection by Shift+click and Shift+Space (`table-sort-select.spec.ts`).
- **Focus.** A visible ring on the item the keyboard moved to (`tree.spec.ts`), on focused buttons and menu items in each theme (`theming.spec.ts`, `theme.spec.ts`); menus, popovers and dialogs returning focus (`menu.spec.ts`, `dialog-popover.spec.ts`); a table region that overflows taking focus and scrolling by keyboard (`layout.spec.ts`, `file-browser.spec.ts`). The premise of the Tab helper in each engine is `engines.spec.ts`.
- **Preferences** (`theme.spec.ts`, `theming.spec.ts`). More contrast raises the contrast ratio between a control's border and the surface behind it; under forced colours the focus outline is the system highlight colour; reduced motion stills the spinner.
- **Text and locale.** The catalogue reaches every surface (`locale.spec.ts`); the server's numbers and dates survive hydration (`hydration.spec.ts`), except for Safari's own date wording (see [Localization](../foundations/localization.md#dates-in-safari)).

## Browser conventions the specs follow

- **Safari's Tab key.** On macOS, Safari moves Tab only between text fields and elements with a `tabindex` unless "Press Tab to highlight each item" is turned on in Safari's settings or full keyboard access is on in the system; Option+Tab reaches every control. The specs press Option+Tab in WebKit on macOS wherever the browser moves focus, and plain Tab where Hielo handles the key itself. Plain Tab still reaches the table's scroll region, a grid's single tab stop and a tree's active item, which are `tabindex` elements; it passes over buttons, checkboxes and links.
- **Safari's clicks.** A click on a button does not focus it in Safari on macOS, so focus stays where it was. A dialog returns focus to the element that had it when the dialog opened, or to one the application supplies; after a click in Safari that element may be the page rather than the clicked button, so the dialog specs open dialogs from the keyboard to check the return to their opener in every engine.
- **Arrow keys in a scroll region.** WebKit on macOS does not scroll a focused scrolling element with the arrow keys on its own, so a table's region scrolls itself when it has focus: the arrow keys by a line, Page Up and Page Down by a page, Home and End to the top and bottom, in every engine. Keys pressed on the table's own controls or cells are theirs.
- **Forced colours.** Chromium and Firefox force colours when the preference is emulated. WebKit matches the media query, so the theme's own substitutions apply there, but it has no forced-colours mode: authored colours stay as written. The checks of what the browser itself forces therefore run in Chromium and Firefox. A surface that uses the system's highlight pair, such as the Tooltip, is checked for that pair and not for a contrast ratio, because the ratio belongs to the user's palette: the pair Firefox emulates is under 4.5:1.
- **Right-click menus.** macOS and Linux ask for a context menu when the button is pressed, Windows when it is released. Firefox and Safari close a popover that opened during a press when that press ends, so a row's or item's menu opens once the press that asked for it has ended, in every engine (`table-row-activation.spec.ts`, `tree-actions.spec.ts`).
- **Test-tool and engine limits.** Each is reproduced and recorded beside the check it affects:
  - Firefox under Playwright stops the page when `evaluateAll` or `toHaveJSProperty` runs within an element found by its role and name, such as a listbox, a dialog or a form, after a name has been asserted there. Each call passes by itself. Those specs read the same values through the element instead (`choice.spec.ts`, `dates.spec.ts`, `forms.spec.ts`).
  - Firefox under Playwright does not reapply a stylesheet's `prefers-contrast` rules when the preference changes on an open page, so the contrast check opens a page with the preference already set.
  - Firefox under Playwright stops the page when the role lookup finds the table preferences dialog by its name just after a column is picked up by keyboard. The preferences specs find the dialog by its element in every engine, and a separate check proves its name (`table-preferences.spec.ts`).
  - Firefox stops the page when axe's `label-content-name-mismatch` rule runs over the file browser's tree: every time while a failed folder load is shown, and occasionally with a remote branch open, although page script should never be able to stop the browser. Those Firefox scans run every other rule over the whole page, and that rule over everything outside the tree; Chromium and WebKit run it everywhere (`fixtures.ts`).
  - Firefox stops the page when axe's `aria-input-field-name` rule runs over a listbox that has had focus, such as the custom picker's `OptionList`: that scan runs the rule over everything outside listboxes in Firefox, and the spec proves each listbox's name by finding it by name. With a Select's choice list open the rule stops the page even with every listbox and combobox excluded, so the open-list scan does not run in Firefox; Chromium and WebKit run it with every rule (`fixtures.ts`, `choice.spec.ts`).

Reporting these defects to the browser and tool projects is left to the project's owner.

## Manual audit

Automated scans support but do not replace a person using assistive technology. The script for the table is in [Keyboard and Accessibility](../table/keyboard.md#manual-check); the same walk applies to the hierarchical table and file browser on `#/files`, and to the tree. Run each row's combination and record the date, versions and outcome.

1. VoiceOver with Safari on macOS, with and without "Press Tab to highlight each item": the table script, the file browser as tree and as table, rearranging by keyboard and the Move dialog, menus, dialogs and the property filter.
2. NVDA with Firefox, then with Chrome, on Windows: the same walk.
3. A real phone (Safari on iOS and Chrome on Android): scroll the table sideways inside its region, open an item's actions with a long press, drag a folder by its grip and confirm swiping still scrolls.

| Date | Browser and version | Assistive technology | Settings | Device | Outcome |
|---|---|---|---|---|---|
| not yet run | Safari | VoiceOver | full keyboard access off, then on | Mac | not yet run |
| not yet run | Firefox | NVDA | defaults | Windows PC | not yet run |
| not yet run | Chrome | NVDA | defaults | Windows PC | not yet run |
| not yet run | Safari on iOS | VoiceOver and touch | defaults | iPhone | not yet run |
| not yet run | Chrome on Android | TalkBack and touch | defaults | Android phone | not yet run |
