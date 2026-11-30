# Release Notes

Draft notes for 0.1.0, generated from the unreleased changesets by `./bin/pnpm run release:docs`. The changelog itself is written by changesets when the operator releases.

## adaptive-form-and-choice-controls

Packages: @wolfmcnally/hielo (minor).

Add finite local bulk selection, authored Autosuggest headers, optional token padding, alternate date formats, adaptive control groups, and authored form headers. Preserve native slider behavior with measured track geometry, restore keyed toolbar focus, wrap popover trigger labels, and adapt twelve-column spans to their grid's own width.

## agua-authored-values

Packages: @wolfmcnally/hielo (minor).

Accept Agua IString values in Tooltip and TruncatedText. Resolve authored text with the active HieloLocale, keeping mounted descriptions and their placement current. Accept Agua Color and AdaptiveColor values in Menu trigger swatches and Menu and Menubar item swatches.

## authored-body-span-navigation

Packages: @wolfmcnally/hielo (patch).

Use native rowspans when navigating the cells of a complete authored table body by keyboard.

## autosuggest-dropdown-footer-leaf

Packages: @wolfmcnally/hielo (minor).

Autosuggest accepts a dropdown footer for caller-owned actions such as refreshing suggestions. Keyboard navigation can reach the action and return to the field with the typed value intact.

## autosuggest-empty-text-leaf

Packages: @wolfmcnally/hielo (minor).

Autosuggest accepts optional no-match text for the supplied suggestions. The localized default and existing loading, error and free-text behavior are preserved.

## autosuggest-entered-leaf

Packages: @wolfmcnally/hielo (minor).

Autosuggest: `enteredTextLabel` offers the typed text as the first option while the list is idle, unless the text is blank or exactly a supplied option's value; picking it keeps the text and calls `onselect` with `{ value, label }`. Autosuggest's `onselect` type no longer intersects the native input `select` event.

## autosuggest-option-window-leaf

Packages: @wolfmcnally/hielo (minor).

Autosuggest can window a large suggestion list through the existing `virtualization` option type. Keyboard navigation keeps the active suggestion visible while the field retains free-text entry.

## available-width-leaf

Packages: @wolfmcnally/hielo (patch).

Split panels, breadcrumb groups and cards no longer raise a ResizeObserver loop error when first laid out in a narrow region.

## avatar-image-leaf

Packages: @wolfmcnally/hielo (minor).

Avatar takes an optional `src`: the picture fills the circle, cropped to it, in place of the initials. The initials or the person glyph stand in when the address is absent, blank or fails to load, including before hydration, and a changed address is tried again. `ariaLabel` stays the avatar's one name; the picture has an empty `alt`.

## box-display-none-leaf

Packages: @wolfmcnally/hielo (minor).

Add display="none" to Box and the matching plain layout class.

## box-logical-float-leaf

Packages: @wolfmcnally/hielo (minor).

Add logical start and end floats to Box and its plain stylesheet classes.

## box3-leaf

Packages: @wolfmcnally/hielo (minor).

Box takes an optional `display` of `block`, `inline` or `inline-block`, with the plain classes `hielo-box--display-block`, `-inline` and `-inline-block`. Omitting it keeps the element's own display, and the native `hidden` attribute still hides the box.

## browser-matrix

Packages: @wolfmcnally/hielo (patch).

Fixes found by running the browser suite in Playwright's Firefox and WebKit as well as Chromium. A menu closes when its trigger is clicked again in WebKit; a table that scrolls sideways always joins the tab order and scrolls itself with the arrow, Page and Home and End keys when it has focus; the focus ring shows in Firefox when the arrow keys move focus after a click; Shift+Space selects a range in Firefox. In every browser, a menu or popover opened from the keyboard for an element scrolled out of view brings it back into view, so it no longer opens out of sight with focus inside it.

## button-leaf

Packages: @wolfmcnally/hielo (minor).

Button gains an opt-in `fullWidth` prop that fills its container and lets an unbroken label break inside it; buttons that do not opt in keep their layout. The manual documents native form association (`form`, `name`, `value`, `formaction` and related attributes).

## button2-leaf

Packages: @wolfmcnally/hielo (minor).

Button: opt-in `noWrap` keeps the label on one line; the button grows to fit it and default buttons are unchanged.

## button3-leaf

Packages: @wolfmcnally/hielo (patch).

Button labels opt out of text selection, so a selection that starts on a label no longer highlights it; the rest of the button and the page keep their selection behaviour.

## buttongroup-items-leaf

Packages: @wolfmcnally/hielo (minor).

ButtonGroup can mix icon actions and caller-controlled toggles. A toggle can supply a separate pressed icon.

## calendar-rtl-navigation

Packages: @wolfmcnally/hielo (patch).

Make horizontal calendar arrows move to the visible neighboring day in right-to-left layouts.

## card-collection-views

Packages: @wolfmcnally/hielo (minor).

Adds `ItemCard`, a standalone resource card with a heading, sections, selection and actions, and `Cards`, which shows a collection controller's page as item cards with the table's search, filtering, selection, preferences and pagination. `TablePreferences` takes an optional `itemsLabel` for its visibility list.

## cards-open-ended-pagination

Packages: @wolfmcnally/hielo (patch).

Add optional paginationOpenEnd to Cards for confirmed page numbers and continuation when a remote offset source omits its total.

## choice-async-retry

Packages: @wolfmcnally/hielo (patch).

Return focus to the open choice control when background recovery removes its focused Retry button.

## choice-dropdown-controls

Packages: @wolfmcnally/hielo (minor).

Adds `Select`, `Multiselect`, `Autosuggest`, `OptionList` and `TokenGroup`: value-selection controls with grouped options, exact option identity, disabled reasons, loading, error and no-match states, and removable tokens.

## choice-option-language-index

Packages: @wolfmcnally/hielo (minor).

Set `lang` on a choice option to declare the language of its label and secondary text. Active-option lookup and typeahead use the current option order through indexed values and labels, including after a refresh.

## choice-popup-behavior

Packages: @wolfmcnally/hielo (minor).

Choice popups use the available viewport in both writing directions. Searches announce settled option counts, and continuation loads have separate feedback. Select and Multiselect can put keyboard-accessible actions in a dropdown header. Select adds compact and read-only presentations.

## coherent-disabled-rows-and-contracts

Packages: @wolfmcnally/hielo-core (patch), @wolfmcnally/hielo (patch).

Give disabled rows one rule in ResourceTable, ResourceTree and Cards: the collection controller's `isDisabled` alone decides which rows are disabled, and each view's reason only explains them. A disabled row now also refuses row activation, inline editing and its own row actions in ResourceTable, as it already refused them in ResourceTree. With a supplied collection, a ResourceTree reason no longer disables an item the controller leaves enabled.

Make `SourceCapabilities.selectAllMatching` optional, and refuse `selectAllScope: 'allMatching'` by returning the selection unchanged where `selectAll` used to throw.

Check every CSS length prop the same way before it is declared: `Grid`, `ColumnLayout`, `ContentLayout`, `KeyValuePairs`, `Cards`, `TableRoot`, `ResourceTable` and virtualized regions now ignore a value that could end its style declaration, as `Header` and `Container` did.

Match property filter suggestions with the same locale-aware case folding that reads the typed phrase.

Require `capabilities` in `createGroupedRequestCoordinator` and refuse an unsupported query with `UnsupportedQueryError`, as `createRequestCoordinator` does. ResourceTree and Cards now refuse a grouped collection with a `TypeError`.

## collection-and-control-parity

Packages: @wolfmcnally/hielo (minor), @wolfmcnally/hielo-core (minor).

Add inline Multiselect tokens, paged Autosuggest results, custom relative date ranges, numeric Input, joined ControlGroup rows, and Slider reference labels. Extend Menu disclosures, ButtonGroup menus, Dialog and Drawer dismissal and backdrop options, ContentLayout padding, disclosure names, label help, Alert dismissal, and file-token names. Add ResourceTable row activation, saved text wrapping, ResourceTree branch guides, and ItemCard artwork and region padding.

## collection-controller

Packages: @wolfmcnally/hielo (minor).

Add `@wolfmcnally/hielo/state` with `createResourceCollection`, a Svelte 5 controller over local records or a remote source: reactive rows, load state, counts and a view revision; owned or controlled query, selection and expansion with typed change callbacks; paging; and a counted `connect()` that loads only in the browser.

## collection-controls-and-layout-composition

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add nested filter group editing, additive table sort controls, persisted table striping, searchable menus and match highlighting. Extend date pickers, file-picker toolbar actions, Drawer and Dialog layout, and sticky Container headers. Document working compositions for layout, counts, icons and card activation, and the boundary for spanning cells in a windowed table.

## collection-engine

Packages: @wolfmcnally/hielo-core (minor).

Add the local collection engine: `projectCollection` (validation, ancestor-retaining filtering with search-derived expansion, stable sibling-local sorting, one-based root pagination, flattening, `matchingIds`), text normalization and token matching, `evaluateFilter` and `filterEquals`, deterministic comparators, selection policies (`select`, `deselect`, `selectAll`, `selectRange`, `retainOnQueryChange`), cursor page navigation and the version 1 `parsePreferences` schema.

## component-interaction-and-layout-options

Packages: @wolfmcnally/hielo (minor).

Add optional Multiselect closing, localized time display, year navigation and date availability, inline form labels, and a uniform slider track. Extend keyboard grids, split menus, dialogs, and drawer focus return. Add responsive layout details, disclosure accessories, semantic key-value groups, list reordering, responsive Avatar images, nested error handling, supplemental tooltip text, and settled pagination announcements.

## container-fitted-side-no-body-leaf

Packages: @wolfmcnally/hielo (patch).

A fitted side-media Container with no body keeps its header and footer at their natural heights and clips oversized media.

## container2-leaf

Packages: @wolfmcnally/hielo (minor).

Add full-bleed side media to Container. Set `mediaPosition="side"` to place media beside the other regions at the inline start, and use `mediaWidth` to set the column width as a CSS length or percentage. Media appears above the other regions by default.

## content-layout-secondary-leaf

Packages: @wolfmcnally/hielo (minor).

ContentLayout accepts an optional secondaryHeader snippet in its own grid region between the main header and body. It follows the existing width and gap and also works without a main header.

## controlgroup-action-leaf

Packages: @wolfmcnally/hielo (minor).

Let ControlGroup render a caller-authored action after its controls.

## controlgroup-leaf

Packages: @wolfmcnally/hielo (minor).

ControlGroup takes `direction`: `vertical` (the default, unchanged) stacks the controls, and `horizontal` lays them out in a row that wraps when it does not fit. Each control keeps its own label, Tab order and submitted value.

## copy-inline-long-value-leaf

Packages: @wolfmcnally/hielo (patch).

CopyToClipboard wraps long uninterrupted inline values in narrow containers and keeps the original clipboard text intact.

## copy-result-events-leaf

Packages: @wolfmcnally/hielo (minor).

CopyToClipboard can report the result of an automatic clipboard write through `onCopyResult`. A successful result includes the text that was copied.

## cross-engine-menu-sticky-file-picker

Packages: @wolfmcnally/hielo (patch).

Fix three behaviours in Firefox and Safari. A right click now opens a table row's or tree item's Actions menu and leaves it open: the menu opened on the press and the release of the same click closed it. A sticky `Container` header nested inside another sticky `Container` with `stickyHeaderOffset` now pins at its own offset in Safari instead of its ancestor's. A `ButtonGroup` file-picker item now opens the file chooser in Safari.

## date-only-calendar-month

Packages: @wolfmcnally/hielo (patch).

Committing an available date-only range start now shows its month in the calendar without moving focus, changing the end date, or applying the draft.

## date-range-selection

Packages: @wolfmcnally/hielo (minor).

Adds `DateInput`, `TimeInput`, `DatePicker` and `DateRangePicker`: typed ISO dates and 24-hour times, a keyboard calendar, and absolute or relative date ranges in an explicit time zone, with invalid input explained on its field.

## date-range-timed-start-month

Packages: @wolfmcnally/hielo (patch).

Show the month of a valid typed start date when it commits in a timed DateRangePicker, keeping the times and end date in the draft.

## dateinput-format-leaf

Packages: @wolfmcnally/hielo (minor).

DateInput takes `granularity="month"` to edit a month as `YYYY-MM`: a typed month commits normalized (`2026-3` becomes `2026-03`), reports through `onchange` (`''` when empty, `null` when not a month) and submits natively. Its default placeholder is the new locale catalogue entry `dates.monthFormat`. Day entry stays the default.

## dateinput-full-width

Packages: @wolfmcnally/hielo (patch).

Accept full-width digits and hyphens when entering dates or months. Successful commits still use the canonical ISO value.

## dialog-dismissal-leaf

Packages: @wolfmcnally/hielo (minor).

Dialog can refuse or redirect a dismissal. While `dismissDisabledReason` is set, Escape, the close button and a backdrop click all leave the dialog open and report nothing; the close button stays focusable, is disabled, and shows the reason. `onDismissRequest` is asked before each allowed dismissal, with its reason; calling `request.preventDefault()` keeps the dialog open, so the caller can confirm first and then close by setting `open` to false. A dialog with either prop handles Escape itself, so a held or repeated Escape cannot close it, and it leaves Escape to an open popover, a nested dialog, a search field with text, or text composition. Closing by setting `open` to false is never refused, and `requestClose()` follows the Escape route. Dialogs with neither prop behave exactly as before. A new `DismissRequest` type is exported.

## dropdown-wheel-reveal

Packages: @wolfmcnally/hielo (patch).

Keep the active suggestion visible when switching from wheel scrolling to arrow-key navigation in a short dropdown.

## dropdown2-leaf

Packages: @wolfmcnally/hielo (minor).

Adds opt-in `virtualization` to `Select`: a long list renders only the options in and near view, scrolls itself inside the dropdown, which fits it beside the dropdown header and footer, and reveals the active option on every key, typed characters included, and when new options move it.

## empty-state-named-region-leaf

Packages: @wolfmcnally/hielo (minor).

Let EmptyState opt into a region named by its heading.

## emptystate-leaf

Packages: @wolfmcnally/hielo (minor).

EmptyState accepts children: explanatory content such as a link or a list of next steps, shown after the description and before the action with the description's styling. Markup without children is unchanged.

## emptystate2-leaf

Packages: @wolfmcnally/hielo (minor).

EmptyState accepts an optional decorative `icon`: a glyph name drawn large above the heading in the secondary text colour and hidden from assistive technology. Markup without an icon is unchanged.

## escape-race-leaf

Packages: @wolfmcnally/hielo (patch).

Popover closes on Escape or its dismiss button even when the key arrives before the panel's opening toggle event; previously the panel could stay open.

## expandable-header-leaf

Packages: @wolfmcnally/hielo (minor).

ExpandableSection gains `headerDescription` and `headerActions` snippets. The description sits beneath the heading and is the disclosure button's accessible description; the actions sit at the header's inline end and wrap beneath it when narrow. Both stay outside the button, so its name remains the header text and the actions work without showing or hiding the content. A section without them is unchanged.

## feedback-and-copy

Packages: @wolfmcnally/hielo (minor).

Adds `Flashbar`, `Alert`, `Badge`, `ProgressBar`, `CopyToClipboard` and `ErrorBoundary`: page-level notifications announced once at their severity with focus kept on dismissal, alerts, badges, locale-formatted progress, copy with an inline confirmation and a manual-copy fallback, and a boundary that contains a component failure. Adds `Formatters.percent` and the `feedback` message group.

## file-intake-components

Packages: @wolfmcnally/hielo (minor).

Adds file intake: `FileInput`, `FileDropzone`, `FileTokenGroup` and `FileUpload`. Files stay `File[]` with no network; `FileUpload` checks declared accept, size and count limits per file, shows each problem on its file, announces them and blocks native submission until they are removed, and the form submits exactly the listed files. `Formatters` gain `fileSize` and the catalogue a `files` group.

## file-token-alignment-leaf

Packages: @wolfmcnally/hielo (minor).

FileTokenGroup accepts vertical alignment for file review. The default still wraps tokens in document order.

## file-upload-authored-error-leaf

Packages: @wolfmcnally/hielo (minor).

FileUpload can show a caller-provided error on an individual file token through `fileError`. Built-in file limits retain control of native validity.

## file-upload-token-alignment

Packages: @wolfmcnally/hielo (minor).

FileUpload accepts horizontal or vertical token alignment. The existing attachments review uses a vertical list when the application rejects a draft.

## flashbar-disclosure-leaf

Packages: @wolfmcnally/hielo (minor).

Flashbar accepts an optional stack disclosure. Readers can show the first notice or the whole list, while new notices continue to be announced.

## form-error-icon-label-leaf

Packages: @wolfmcnally/hielo (minor).

Form accepts an optional accessible name for its whole-form error icon. Blank names use the localized default.

## form-field-controls

Packages: @wolfmcnally/hielo (minor).

Adds `FormField`, `Form`, `Input`, `Textarea`, `RadioGroup`, `Toggle`, `Slider` and `ControlGroup`, labelled and described through one field contract, submitting natively and following form reset under a strict content security policy. `Checkbox` now follows form reset, and the catalogue gains a `fields` group (error, warning).

## grid-leaf

Packages: @wolfmcnally/hielo (minor).

Grid accepts gap="none" (and the hielo-grid--no-gap class) to set its column and row gaps to zero, overriding any size step; gap="normal" or omitting it keeps the existing spacing.

## grid2-leaf

Packages: @wolfmcnally/hielo (minor).

Grid gains an opt-in twelve-column mode (`twelveColumns`) whose items span, offset, push and pull with the new `gridItemClass` helper.

## grouped-filter-typed-append

Packages: @wolfmcnally/hielo (patch).

Allow a typed comparison to be added to the outer join of a supported grouped filter when grouped authoring is enabled.

## grouped-offset-page-frontier

Packages: @wolfmcnally/hielo (patch).

Number confirmed top-level group pages in open-ended offset pagination when the source omits a group count.

## header-leaf

Packages: @wolfmcnally/hielo (minor).

Header: add `fontSize` (1, 2 or 3) to size the heading with the font-size and strong-weight tokens independently of its `level`.

## header-sticky-offset-leaf

Packages: @wolfmcnally/hielo (patch).

Reject malformed Header sticky offsets while preserving the caller’s styles and valid CSS lengths.

## header2-leaf

Packages: @wolfmcnally/hielo (minor).

Header gains `sticky` and `stickyOffset`, which keep it at an offset from its scrollport's block start through CSS sticky positioning.

## hidden-text-leaf

Packages: @wolfmcnally/hielo (patch).

Internal consolidation: BreadcrumbGroup, Picker, the filter token, Skeleton and PropertyFilter now share the library's one visually hidden rule instead of private copies. No visible or accessible change.

## hierarchy-tree

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add hierarchy. `@wolfmcnally/hielo-core` gains `hierarchyPositions`, `validateMove` and `nextTreeItem`, an `expandable` and `expanded` fact on every projected row, and `cancelChildren` on the request coordinator. `@wolfmcnally/hielo` gains `ResourceTree`, the WAI-ARIA tree view over the shared collection controller, `MoveDialog`, and a `hierarchical` `ResourceTable`, a treegrid with the treegrid keyboard model; `TableRoot` takes `treegrid` and `TableRow` its level, position and expanded state. `TableAction` is renamed `ResourceAction`. Local records expand only when they have child records, revealed branches stay open while a search applies, and collapsing a parent cancels its children's load.

## icon-leaf

Packages: @wolfmcnally/hielo (minor).

Icon accepts an optional `tone` (success, error, warning, info, neutral) that draws it in the theme's status colour, and gives the tone up under forced colours. A new exported `StatusTone` type is shared by Icon, StatusIndicator and Badge.

## icon2-leaf

Packages: @wolfmcnally/hielo (minor).

Icon accepts a per-instance `glyph` (an `IconGlyph`) in place of a `name`; `IconProps` now requires exactly one of the two.

## input-adornments-leaf

Packages: @wolfmcnally/hielo (minor).

Add optional authored prefix and suffix content to Input fields.

## input-leaf

Packages: @wolfmcnally/hielo (minor).

Input accepts an optional `clearLabel` that adds a localized Clear button while the input holds editable text; clearing reports one input and one change, keeps focus in the input and never submits the form.

## keyboard-logic

Packages: @wolfmcnally/hielo-core (minor).

Add `nextRovingIndex` and `createTypeahead`: the keyboard decisions of one-dimensional composites (arrow keys, Home and End, wrapping, disabled items, type-to-find) as pure functions with no DOM.

## kvp-groups-leaf

Packages: @wolfmcnally/hielo (minor).

KeyValuePairs accepts titled groups (`KeyValuePairGroup`: a `title` and its own `items`) beside plain pairs; each group fills one column cell with its pairs stacked beneath its title. New `ariaLabel` and `ariaLabelledby` name the whole list through a surrounding `group`; a list without either keeps its element structure.

## layout-and-collection-parity

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add occurrence-based replacement for nested filter expressions, with stale-address rejection and structural sharing. Extend Menu item presentation, Drawer controls, Avatar loading fallback, and resource collection interactions. Document and demonstrate composition for layout, typography, navigation, image icons, and feedback surfaces.

## layout-icon-foundations

Packages: @wolfmcnally/hielo (minor).

Adds the layout components `ColumnLayout`, `Container`, `Header`, `ContentLayout` and `Divider`, with their classes in `@wolfmcnally/hielo/layout.css`, and makes `Icon`, `IconProvider` and `Spinner` public: an `IconProvider` supplies named glyph sets to the icons inside it, falling back to its parent provider and then to the stock glyphs.

## list-item-dividers-leaf

Packages: @wolfmcnally/hielo (minor).

Add opt-in item dividers to authored and keyed Lists.

## list-item-padding-leaf

Packages: @wolfmcnally/hielo (minor).

Add opt-in logical block padding for direct List items.

## list-labels-leaf

Packages: @wolfmcnally/hielo (minor).

List can take its items as data: `items`, a `key` for each item's identity, and `content`, `secondary`, `icon` and `actions` snippets of the item. Each item stays a native `li` and keeps its marker; its icon is decorative and hidden from assistive technology, its actions sit at the end of the content row and wrap beneath it when they do not fit, and its secondary content sits below. A region an item leaves empty takes no space. The stylesheet path gets the same layout through the `hielo-list-item` classes. Lists of the application's own `li` elements are unchanged.

## listbox-leaf

Packages: @wolfmcnally/hielo (minor).

OptionList accepts `virtualization` to render only the options in and near view for long lists, keeping every key, the chosen value and group-relative positions for assistive technology.

## listbox2-leaf

Packages: @wolfmcnally/hielo (minor).

Page Up and Page Down move the active option by the visible list height in OptionList and in Select and Multiselect without filtering. They stop at the first and last options. Filtering text fields and Autosuggest keep the keys.

## liveregion-leaf

Packages: @wolfmcnally/hielo (minor).

LiveRegion renders supplied content in one always-present live region, polite and visible by default, with `assertive`, `visuallyHidden` and `tag` (`div` or `span`) options; passing an `announcer` keeps the existing two hidden regions.

## liveregion2-leaf

Packages: @wolfmcnally/hielo (minor).

LiveRegion's supplied-content mode now pairs the content with a separate region, replacing the single live region described for the earlier supplied-content release note: the content is shown in place, and its plain text, with each element boundary as a word break, is written 100 ms after mount and after each change to a visually hidden live region that is present and empty from the first render, including server markup. Changes within that delay collapse to the last text, emptying the content clears the region and withdraws a waiting write, and the two elements render with no whitespace between them. `visuallyHidden` now hides the content natively and makes it inert, even under a class that sets a display, leaving only its text to reach the region; `tag` applies to both elements, and `class` applies to the content. Announcer mode is unchanged.

## locale-packs

Packages: @wolfmcnally/hielo (minor).

Export eleven optional locale packs for Hielo’s built-in strings. Import only the locale packs an application needs and pass them to `HieloLocale`. English remains the default; the application still supplies its own copy.

## menu-decoration-leaf

Packages: @wolfmcnally/hielo (minor).

Menu and Menubar items can show a decorative `icon` (a glyph name) or colour `swatch` before their text, and display-only `shortcut` text such as "Ctrl+Z" after it. Neither is part of the item's accessible name or its typeahead match. The shortcut ends the item's accessible description, and the application binds the key. A checkbox or radio item keeps its check first. A long shortcut wraps within 40% of the space beside the check and icon, and a long label wraps rather than run under it. Items without decoration render the same DOM as before.

## menu-kinds-leaf

Packages: @wolfmcnally/hielo (minor).

Menu and Menubar items can be checkbox or radio items: `kind: 'checkbox' | 'radio'` with a caller-controlled `checked`, shown with a decorative check. Enter or a click changes the item and closes the menu; Space changes it in place, once per press, with the menu open and focus kept. A `MenuGroup` without `text` is set off from its neighbours by separators. Adds the `check` glyph.

## menu-logical-anchor

Packages: @wolfmcnally/hielo (patch).

Align menus to the trigger’s inline start in both left-to-right and right-to-left layouts.

## menu-modified-arrows

Packages: @wolfmcnally/hielo (patch).

Menu and Menubar leave Control-, Alt-, and Meta-modified arrow keys to the host. Plain arrow keys still open and navigate menus.

## menu-trigger-leaf

Packages: @wolfmcnally/hielo (minor).

A Menu's trigger can show only a glyph (`icon`, a name as Icon takes it) or only a square of colour (`swatch`, any CSS colour) instead of its text, in Button's square icon-only shape without a chevron. Its required `label` is then not drawn but names the trigger and the menu; `ariaLabel` replaces it when given. `variant` applies to text triggers only. Text triggers are unchanged.

## menubar-switching-leaf

Packages: @wolfmcnally/hielo (patch).

Menubar: while a menu is open, moving the mouse onto another menubar item opens its menu and makes that item the tab stop; the first click there keeps it open. Hover never opens a menu when none is open, while a typeahead prefix is being typed, or for touch and pen. Left and Right Arrow, on the bar and in an open menu, now follow the menubar's text direction, read on each press.

## multiselect-option-window-leaf

Packages: @wolfmcnally/hielo (minor).

Multiselect accepts opt-in option windowing for long lists, using the same settings as Select. Selection, tokens and submitted values still use the full list.

## narrow-table-wrapping

Packages: @wolfmcnally/hielo (patch).

On a narrow screen, tables scroll sideways inside their region instead of squeezing columns until words break mid-word. A table with set column widths is kept at least as wide as its columns' widths and minimum widths, so its unsized columns no longer shrink to a sliver.

## native-rowindex-leaf

Packages: @wolfmcnally/hielo (minor).

TableRoot `rowCount` and TableRow `rowIndex` now render `aria-rowcount` and `aria-rowindex` in native tables too, so a native table showing a window of a larger set reports each row's place in the whole set. ResourceTable states them only in grid and treegrid mode, as before.

## native-table-columns-leaf

Packages: @wolfmcnally/hielo (minor).

Expose logical column counts and cell positions in authored native tables.

## navigablegroup-leaf

Packages: @wolfmcnally/hielo (minor).

NavigableGroup: in a horizontal group laid out right to left, Left Arrow moves to the next control and Right Arrow to the previous one; Home and End keep document order, and the direction is read on each key press.

## navigation-detail-views

Packages: @wolfmcnally/hielo (minor).

Adds `BreadcrumbGroup`, `SplitPanel`, a non-modal `Drawer`, `Tabs`, `ExpandableSection` and `KeyValuePairs`: navigation and detail views that work by keyboard. The split panel resizes by keyboard and pointer and keeps its size across collapse, and breadcrumbs collapse to fit their region.

## option-list-content

Packages: @wolfmcnally/hielo (minor).

Add an optional `optionContent` snippet to OptionList for non-interactive decoration. Option records still supply accessible names, typeahead labels and selection state.

## optionlist-inventory-reveal

Packages: @wolfmcnally/hielo (patch).

Reveal the focused active option when its index changes during a windowed OptionList inventory refresh.

## optionlist-retry-focus

Packages: @wolfmcnally/hielo (patch).

Return keyboard focus to a standalone OptionList when its focused Retry button is removed during recovery.

## pagination-button-leaf

Packages: @wolfmcnally/hielo (minor).

Button gains `narrow` for short text such as page or step numbers: a square minimum and tighter padding, keeping a `noWrap` label inside its border. A Button marked `aria-disabled="true"` stays focusable and cancels its click, like one disabled with a reason. Pagination renders Previous, Next, its page numbers and the jump button as Buttons, with the current page in the accent colour on hover and while disabled; their look follows Button (weight, radius, focus offset and one disabled look). The jump control is a FormField with an Input: its error is the field message, announced politely, an empty `invalidMessage` shows the localized "Error", Go reads the field's current value, and a form reset clears its validation.

## pagination2-leaf

Packages: @wolfmcnally/hielo (minor).

Pagination numbers remote offset listings of unknown count with `openEnd`, from the collection's new `pageFrontier`: confirmed pages only, a continuation note until the end is known, and Next shut at a known end.

## parsed-enter-leaf

Packages: @wolfmcnally/hielo (patch).

DateInput, TimeInput and DatePicker's typed field now submit normalized text in Firefox when Enter submits the form: a valid typed value is written to the field before the form reads it. Invalid text is still submitted as typed.

## picker-disable

Packages: @wolfmcnally/hielo (patch).

Close Select and Multiselect when disabled while open, preserving the saved selection for re-enable.

## picker-escape-leaf

Packages: @wolfmcnally/hielo (patch).

Escape pressed anywhere in an open Select, Multiselect or Autosuggest list, such as on its Retry button after a failed load, now closes only the list and returns focus to the control; inside a Dialog the next Escape reaches the dialog's usual dismissal.

## picker-grouped-refresh-reveal

Packages: @wolfmcnally/hielo (patch).

Keep the active option visible when a windowed Select or Multiselect refresh adds a group heading without changing the active option’s position in option order.

## picker-ime

Packages: @wolfmcnally/hielo (patch).

Wait for input method composition before filtering Select and Multiselect options.

## progress-bar-result-context

Packages: @wolfmcnally/hielo (patch).

Preserve the accessible name and descriptions of a progress bar when it becomes a result.

## property-filter

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add the property filter. `PropertyFilter` builds filter tokens from a property, an operator and a value, typed or chosen from its suggestions by keyboard or pointer, joined by one "and" or "or"; `ResourceTable` shows it for `filters`. `FilterChips` becomes its token list, with tokens edited in place, read-only tokens for comparisons it cannot show, and the join; its Add filter popover is removed. `FilterProperty` (now with `FilterOption`) gains `loadOptions` for suggested values of a text property. `@wolfmcnally/hielo-core`'s `chipsToFilter` takes a join, and `filterToChips` returns `FilterTokens` (the chips and their `FilterJoin`), reading an OR of comparisons as tokens.

## public-package-names

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Publish the packages as `@wolfmcnally/hielo` (the Svelte components, formerly `hielo`) and `@wolfmcnally/hielo-core` (the collection engine, formerly `@hielo/core`). Import from the new names; the entry points and subpaths are unchanged.

## published-agua-packages

Packages: @wolfmcnally/hielo (patch).

Depend on the published Agua packages `@wolfmcnally/istring` and `@wolfmcnally/color` 0.1.0 from the npm registry. Import Agua values from `@wolfmcnally/istring`, `@wolfmcnally/color` and `@wolfmcnally/numeric`.

## radio-group-control-id-leaf

Packages: @wolfmcnally/hielo (minor).

FormField applies its existing controlId to RadioGroup and ControlGroup in group mode. Captions, descriptions and individual input IDs keep their own relationships.

## radio-group-standalone-id-leaf

Packages: @wolfmcnally/hielo (minor).

Give a named standalone RadioGroup a native root ID for fragment links and ID references. FormField still owns the ID of a group inside a field.

## radiogroup-leaf

Packages: @wolfmcnally/hielo (minor).

RadioGroup gains `readonly`, which keeps the chosen radio focusable and submitted while every other radio is unavailable, exposes `aria-readonly` and drops `required`, and `ariaControls`, which sets `aria-controls` on the group.

## radiogroup2-leaf

Packages: @wolfmcnally/hielo (minor).

RadioGroup takes `ariaLabel`, a nonblank name for a standalone group with no visible caption, outside any FormField. The name is checked whenever it changes: a standalone group whose name becomes blank or is removed, or a group inside a FormField given an `ariaLabel`, refuses to render. Default output is unchanged.

## request-coordinator

Packages: @wolfmcnally/hielo-core (minor).

Add the remote request coordinator: `createRequestCoordinator` with per-target generations that retire superseded loads, cancellation through an injected abort-controller factory, per-node load and error state with query provenance, stale marking and invalidation, cursor continuations, refusal of undeclared query parts (`checkQuery`, `UnsupportedQueryError`), and `projectLoaded` for loaded remote rows in source order.

## resource-model

Packages: @wolfmcnally/hielo-core (minor).

Add the resource model: `ResourceRecord` with tri-state `hasChildren`, the query model (`CollectionQuery`, `SortRule`, `PageRequest` with one-based offset pages and cursor pages), a serializable `FilterExpression` carrier, provider contracts (`ResourceSource`, `CollectionPage`, `SourceCapabilities`, `AbortSignalLike`) and `validateHierarchy`, which reports invalid entries, duplicate identities, missing parents, cycles and contradicted `hasChildren` independent of input order.

Breaking: `findDuplicateId` is removed; `validateHierarchy` reports duplicate identities with their counts. `ResourceRecord` fields are now `readonly`: records are values the engine never mutates, and a consumer changes one by replacing it.

## resource-table-open-ended-pagination

Packages: @wolfmcnally/hielo (patch).

Add an optional paginationOpenEnd prop to ResourceTable to number confirmed pages from a remote offset source with an unknown count.

## resource-table-page-jump

Packages: @wolfmcnally/hielo (patch).

Allow ResourceTable footers to opt into the existing page-jump field for offset listings with a known page count.

## resource-table

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add `ResourceTable`, a flat resource-management table with typed columns, sorting (optionally on several columns), search and structured filter chips, pagination, selection with ranges and page select-all, row and bulk actions, preferences with column visibility, order and resizing, opt-in inline editing and an ARIA grid keyboard model, plus its exported toolbar parts `TextFilter`, `FilterChips`, `Pagination` and `TablePreferences` and the helpers `columnData` and `queryFromPreferences`. The collection controller gains `kind`, `policy`, `pageIndex`, a remote offset page count, `goToPage`, `isDisabled`, `selectPage` and `deselectPage`; `@wolfmcnally/hielo-core` gains `toggleSort`, `pageWindow`, `nextGridCell`, filter-chip conversion and exact-id selection. `Menu` takes an `ariaLabel`, and a `Dialog`'s `returnFocus` may be a function.

## row-measure-leaf

Packages: @wolfmcnally/hielo (patch).

Virtual trees and option lists measure the rows they render first as soon as they mount, so the first scroll places every row at its measured position instead of the size estimate.

## segmented-icons-leaf

Packages: @wolfmcnally/hielo (minor).

SegmentedControl segments can show an icon (a glyph name) before their text, or an icon alone. An icon-only segment takes a required `ariaLabel` as its accessible name; a segment with text is named by its text, and its option type refuses an `ariaLabel`. Icons are decorative. Selection, the tab stop and arrow keys are unchanged, and text-only segments render the same elements as before.

## segmented-visible-label-leaf

Packages: @wolfmcnally/hielo (minor).

SegmentedControl accepts `ariaLabelledby` to use an existing visible caption for the group name.

## selection-audit-leaf

Packages: @wolfmcnally/hielo (patch).

Control text is no longer highlighted by a pointer drag: tab and segment labels, menubar names and command menu items, Pagination's buttons, gap and open-ended continuation, and the closed Select/Multiselect trigger text. Button's label uses the same private rule. Messages, status text, link items, field labels and caller content stay selectable.

## slider-leaf

Packages: @wolfmcnally/hielo (minor).

Slider: add `readonly`. A read-only slider stays focusable and submitted, exposes `aria-readonly`, and holds its value against keyboard, pointer and assistive-technology changes, which stop at the range; its bound value and a form reset still change it, and `disabled` takes precedence.

## slider-marks-leaf

Packages: @wolfmcnally/hielo (minor).

Slider takes an optional `tickMarks`, which draws the browser's native tick mark at every step from `min` to `max`, up to 1,001 of them; a grid that cannot be stated exactly gets none, and a slider without tick marks renders as before. FormField's field context exposes `idPrefix`, its generated id, for elements a control owns.

## slider-refid-leaf

Packages: @wolfmcnally/hielo (patch).

Slider's reference text id now includes the field's generated id, so it cannot collide with another field's control id.

## spacing-box-grid

Packages: @wolfmcnally/hielo (minor).

Adds `SpaceBetween`, `Box` and `Grid`, on the spacing steps and the `--hielo-grid-column-min` token, and `@wolfmcnally/hielo/layout.css`, whose classes a page that Svelte does not render can use directly. SpaceBetween spaces its children without wrapping them, Box renders only non-landmark elements, and Grid reflows from its own width. The table's and tree's toolbar, alert and footer rows now use these classes, with unchanged spacing.

## split-panel-recovery

Packages: @wolfmcnally/hielo (patch).

Preserve the preferred SplitPanel width through temporary narrowing and stacking.

## states-and-locale

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add localization and richer states. `@wolfmcnally/hielo` gains `HieloLocale`, which supplies a typed message catalogue (`HieloMessages`, merged group by group over English, with `englishMessages`, `mergeMessages` and `pseudoMessages`) and a locale to every component inside it; `useHieloLocale` and `createFormatters` give the same catalogue and `Intl` formatters (dates in UTC) to application code. Every string the components render comes from the catalogue, and counts, page numbers and the default text of number and date cells are formatted for the locale (`en-US` without a provider). `Pagination`'s, `TextFilter`'s and `MoveDialog`'s labels are now optional, as are the state views' default texts. Both views show placeholder rows while the first page loads, and `ResourceTree` gains the table's no-matches state with Clear filters and its empty-later-page state with Previous page; a source's `UnsupportedQueryError` is shown in the catalogue's words, also over kept rows, without a Retry that could only fail again. `FilterChips`' and `PropertyFilter`'s `onChange` now receives a `describe()` function that words the change in the current catalogue. In `@wolfmcnally/hielo-core`, `selectAll` with the `visible` scope now selects what `page` selects instead of refusing.

## status-indicator-wrapping

Packages: @wolfmcnally/hielo (patch).

Keep ordinary status words intact where space allows and wrap long identifiers in constrained layouts.

## sticky-rearrange-touch

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add sticky regions, grouped column headers, rearranging and touch support. `ResourceTable` gains `stickyHeader`, `stickyColumns` (`{ first, last }`) and `columnGroups`, with a column's `group`; the table primitives gain `sticky` (a `StickyPlace`, exported), `colspan` and group headers, and `TableRoot` gains `stickyHeader`. `ResourceTree` and a hierarchical `ResourceTable` gain `rearrange` (`Rearrange`, exported with `MoveRules`): drag to move, optional drag to reorder, and a built-in Move…, Move up and Move down. The Preferences dialog's columns gain a drag handle with pointer, touch and keyboard dragging. Coarse pointers get targets of at least 24 by 24 pixels and a long press on a table row opens its actions. `@wolfmcnally/hielo-core` adds `validatePlacement` and `Placement`, and `MoveRefusal` gains `other-parent` and `invalid-anchor`.

## surveyed-functionality-parity

Packages: @wolfmcnally/hielo (minor).

Closes surveyed functionality gaps across the existing components, each an opt-in addition that keeps the default unchanged; the Component Functionality Backlog's delivered ledger lists every slice. Highlights: grouped PropertyFilter editing (edit, remove, reorder and join accepted groups, and propose a new group, now opt-in through `groupCreation` on `FilterChips`, `PropertyFilter` and `ResourceTable`); nested and spanned ResourceTable headers with sticky leaves, grouped action confirmation, custom root errors, counts and initial loading; ResourceTree inline-control keyboard navigation; richer choice options, chosen-trigger presentation, supplemental dropdown content and incremental loading; date-only and validated DateRangePicker drafts, shortcuts and week-start override; Drawer, SplitPanel, Tabs, Menu and BreadcrumbGroup placement, focus and navigation options; Cards layout, sticky toolbar and announcements; FileUpload warnings and thumbnails; and status, progress, badge, spinner, pagination, divider and form-field presentation options.

## table-preferences-recovery

Packages: @wolfmcnally/hielo (patch).

Return focus to the Preferences button after dismissal when pointer activation left focus on the page.

## table-primitives

Packages: @wolfmcnally/hielo (minor).

Add the public table primitives `TableRoot`, `TableHead`, `TableBody`, `TableRow`, `TableHeaderCell` and `TableBodyCell`, with their prop types, for composing an application's own native table or keyboard grid. `ResourceTable` is now composed from them; its props, events, keyboard model and markup are unchanged except that the visually hidden sort summary's id ends in `-description`.

## table-row-leaf

Packages: @wolfmcnally/hielo (minor).

TableRow gains `shaded`, which gives a body row a shaded background for alternating row colours. A selected row shows its selection instead, a sticky cell in a shaded row keeps the shade, and head rows ignore it.

## tabs-fit-height-leaf

Packages: @wolfmcnally/hielo (minor).

Let Tabs fill a bounded host while the active panel scrolls below its controls.

## tabs-leaf

Packages: @wolfmcnally/hielo (minor).

Tabs accepts an optional `actions` snippet shown at the end of the tab list's row, outside the tab list. The actions follow the tab list in Tab order and wrap beneath the tabs, at the row's end, when both no longer fit. Tabs without actions are unchanged.

## tabs-padding-leaf

Packages: @wolfmcnally/hielo (minor).

Let Tabs omit its own panel padding with panelPadding="none".

## tabs-rtl-arrows

Packages: @wolfmcnally/hielo (patch).

Match Tabs left and right arrow navigation to the inherited text direction.

## text-foundations

Packages: @wolfmcnally/hielo (minor).

Adds `Avatar`, `Link`, `List` and `TextContent`: an initials or person-glyph avatar, a native link that describes external and new-tab links, a native list with plain and spacing options, and a container that styles unclassed native prose. Adds the `external` and `user` stock glyphs and the `links` locale messages.

## textarea-leaf

Packages: @wolfmcnally/hielo (minor).

Textarea accepts resize="none" to keep its rows height without a drag handle; the default stays vertically resizable. Native spellcheck is documented as its spell-check control.

## textarea-resize-leaf

Packages: @wolfmcnally/hielo (minor).

Textarea's `resize` also accepts `'horizontal'` and `'both'`. They start at the native `cols` width rather than the field's full width and let the user drag the width (and, for `'both'`, the height). No Textarea is ever wider than its container: a drag past the field stops at its edge, and a size the user dragged persists across `resize` changes within that cap.

## textfilter-ime

Packages: @wolfmcnally/hielo (patch).

Wait for input method composition to finish before applying TextFilter search text.

## theme-token-contract

Packages: @wolfmcnally/hielo (patch).

The theme's custom properties are now a documented public contract: the Theming page catalogs every token with its purpose, type, defaults per theme and density, scope and preference adjustments, and explains how to override tokens for one region in both themes. Components' internal properties are renamed `--_hielo-*`. Tree error messages use the error colour, the expand arrow follows `--hielo-motion-duration`, button transitions no longer run under reduced motion whatever the duration, inset focus rings follow `--hielo-focus-ring-width`, drag grips follow `--hielo-target-min`, and the floating drag label keeps its region's theme.

## time-input-hour-cycle-leaf

Packages: @wolfmcnally/hielo (minor).

TimeInput accepts typed AM or PM with `acceptAmPm`. Committed values and native submission after commit retain the 24-hour HH:MM format.

## timeinput-day-period

Packages: @wolfmcnally/hielo (patch).

With AM/PM entry enabled, TimeInput accepts the active locale's day-period marker and commits the same canonical 24-hour value.

## timeinput-full-width

Packages: @wolfmcnally/hielo (patch).

Accept full-width digits and colons in TimeInput and commit valid times as canonical 24-hour values.

## tooltip-compact-controls

Packages: @wolfmcnally/hielo (minor).

Adds `Tooltip`, `NavigableGroup`, `ButtonGroup`, `SegmentedControl`, `ToggleButton`, `TruncatedText` and `Menubar`. Tooltips, menus and popovers share one overlay surface; `Menu` keeps its API.

## tooltip-leaf

Packages: @wolfmcnally/hielo (minor).

Tooltip: add `placement` to prefer a side of its control (`block-start`, `block-end`, `inline-start`, `inline-end`, relative to the reading direction), as Popover does. The tooltip changes sides to stay in view; omitted, it opens above as before. A change applies the next time it opens.

## tooltip-live-anchor-leaf

Packages: @wolfmcnally/hielo (patch).

Keep an open Tooltip positioned against the current positioning anchor, including when it returns to the trigger wrapper.

## tooltip-position-anchor-leaf

Packages: @wolfmcnally/hielo (minor).

Let Tooltip position against a separate element while its trigger owns interaction.

## tooltip2-leaf

Packages: @wolfmcnally/hielo (minor).

Tooltip: `onescape` is called each time Escape hides the shown tooltip.

## tree-create-leaf

Packages: @wolfmcnally/hielo (minor).

ResourceTree gains inline create. Give it `create` (a `TreeCreate` with optional `validate(value, parent)` and `submit(parent, value)`, which resolves with the new resource's id) and call the tree's `startCreate(parent)` from the application's own button or action. A name field opens in place, first among the parent's children or first at the top level, or in place of an empty tree's empty state. Enter validates the name and calls `submit` once, for the parent chosen when the field opened. The field stays read-only until the command settles, then hands over to the new item, which the application publishes before resolving. Focus moves to the new item only if it was still in the field. A rejection keeps the field editable with its message, and Escape or leaving the field cancels it. Rename and create share one field, and while that field shows it is the tree's one Tab stop: in a rename, Shift+Tab from the field no longer stops on its own item.

## tree-inline-availability

Packages: @wolfmcnally/hielo (patch).

Keep the ResourceTree inline-controls shortcut in sync when mounted controls are hidden or shown by class or inline style.

## tree-selection-leaf

Packages: @wolfmcnally/hielo (minor).

ResourceTree acts on the whole selection from a selection menu. In multiple selection, when an action is placed `'both'` or `'bulk'` or `rearrange` is given, the tree's toolbar shows the selected count and a second Actions menu named "Actions for N selected". It acts on every selected item wherever focus is. Its actions receive the `scope: 'selection'` event ResourceTable's bulk menu sends: every selected id, the loaded records among them, and `complete`.
- **Snapshot:** the menu fixes the selection when it opens. Any change while it is open, even one that is put back, refuses every item until it is reopened. Invocation checks again. The menu holds while its action or move is pending.
- **Move…:** with `rearrange`, it moves the selection, leaving out resources inside a selected ancestor, in one `onMove` call. It is judged from the current query's records, shown or not, when offered and again at commit. It is refused when a selected resource is not loaded or is kept only from an earlier search.
- **Item menu (breaking):** it now always acts on its own item. Its Move…, Move up and Move down no longer follow the selection; dragging still does. Bulk-only actions stay out of it, and a tree with only bulk actions has no item menu.
- **Collections:** collections gain `currentRecords()`, the records of the current query, shown or not.

## truncated-text-leaf

Packages: @wolfmcnally/hielo (minor).

TruncatedText accepts authored inline content as `children` in place of `text`. The content is cut short with an ellipsis on one line like a string, and while it is cut short it is a tab stop whose tooltip repeats the content. Children are rendered twice, so they must be passive inline formatting: no ids, nothing interactive or focusable, no live regions. TruncatedText is now remeasured on any change inside its content.

## ui-primitives

Packages: @wolfmcnally/hielo (minor).

Add the default theme (`@wolfmcnally/hielo/theme.css`, light and dark, comfortable and compact) and the accessible primitives Button, Checkbox, Menu, Dialog, Popover, StatusIndicator, LoadingState, EmptyState, ErrorState and LiveRegion, with `createAnnouncer`, `createRovingFocus`, `captureFocus` and `firstFocusable`.

## ungroup-comparison-group

Packages: @wolfmcnally/hielo-core (patch), @wolfmcnally/hielo (patch).

Allow a same-join filter group to be ungrouped without dropping matches or changing comparison order.

## virtualized-collections

Packages: @wolfmcnally/hielo-core (minor), @wolfmcnally/hielo (minor).

Add opt-in row virtualization to `ResourceTable` and `ResourceTree` (`virtualization: { height, overscan?, estimatedRowSize? }`): only rows in and near view render, every row stays reachable by keyboard, a virtualized table is a grid or treegrid, and a virtualized tree keeps its group structure by rendering each item with its ancestors. Add bounded `expandAll`, `expandSiblings` and `collapseAll` to the collection controller, `planExpansion` in `@wolfmcnally/hielo-core`, and `*` in the tree. The grid's focus now falls back to where its row was last seen.
