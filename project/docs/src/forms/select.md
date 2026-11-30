# Select

<!-- hielo:component Select -->

<!-- hielo:graph begin one-hop Select -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Select">
<div class="cg-viewport" aria-label="Select: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="Select: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Select-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Select" data-to="Picker" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-Select-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Select" data-users="" data-uses="Picker" role="img" aria-label="This component: Select, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Select</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="Picker" data-users="Multiselect Select" data-uses="ChoiceResultCount ChoiceStatus Dropdown Icon Listbox" href="../architecture/internal_components.md#picker" aria-label="Picker, internal component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42"/><rect class="cg-inner" x="286" y="149" width="164" height="36"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">Picker</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 192" width="272" height="192" role="group" aria-label="Select: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Select-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Select" data-to="Picker" d="M136,70 L136,146" marker-end="url(#cg-arrow-one-hop-Select-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Select" data-users="" data-uses="Picker" role="img" aria-label="This component: Select, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="42" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Select</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="Picker" data-users="Multiselect Select" data-uses="ChoiceResultCount ChoiceStatus Dropdown Icon Listbox" href="../architecture/internal_components.md#picker" aria-label="Picker, internal component, implemented"><rect class="cg-box" x="90" y="146" width="92" height="42"/><rect class="cg-inner" x="93" y="149" width="86" height="36"/><circle class="cg-glyph" cx="102" cy="157" r="4"/><text class="cg-name" x="136" y="175"><tspan x="136">Picker</tspan></text></a></g></svg>
</div>
<figcaption>Select, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Picker](../architecture/internal_components.md#picker).
<!-- hielo:graph end -->

Chooses one option, inside a [FormField](form_field.md), which labels and describes it. It follows the WAI-ARIA select-only combobox: Down, Up, Enter or Space opens the list on the chosen option; the arrows, Home, End, Page Up and Page Down and typed characters move the active option; Enter or Space chooses it and closes the list; Escape closes it, from the control or from anywhere in the open list such as its Retry button, and focus returns to the control, so inside a [Dialog](../foundations/dialog.md) only the next Escape reaches the dialog's usual dismissal, which a busy or vetoing dialog can refuse; Tab reaches a dropdown header action or Retry when offered. Moving focus outside the picker closes the list without choosing. With `filtering`, the control is a text field instead, where Space types, Home and End move the caret, Page Up and Page Down stay with the text field, and Enter chooses.

Page Up and Page Down use the visible list height, stopping at the first and last options. The fitted dropdown and the windowed list each use the room actually available to them.

The bound `selected` is the option itself, so its label stays while the options shown change. With a `name`, the form submits the chosen value; with nothing chosen, or disabled, it submits nothing. A form reset restores the initial choice.

The chosen label or placeholder in the closed control cannot be highlighted for copying, as in a native select. Content you render with `selectedContent` can.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `options` | `ChoiceEntry[]` | required | Options and groups. |
| `selected` | `ChoiceOption` | none | Bindable: the chosen option, compared by value. |
| `name` | `string` | none | The form field name. |
| `placeholder` | `string` | "Choose an option" | Shown while nothing is chosen. |
| `filtering` | `'none' \| 'auto' \| 'manual'` | `'none'` | `auto` filters the options by label and description; `manual` reports the text through `onfilter` and shows `options` as given, such as server results. |
| `settledQuery` | `string \| null` | none | Enables result-count announcements for manual filtering. Publish the exact input text with its accepted options, or `null` while pending. |
| `disabled` | `boolean` | `false` | Natively disabled. |
| `compact` | `boolean` | `false` | Fits the trigger to its content and available width. |
| `readonly` | `boolean` | `false` | Shows the selected label in a named read-only field. The form still submits the selected value. |
| `status`, `errorText`, `onretry` | | none | Use `loading` or `error` to hide unavailable options, or `loading-more` to keep the accepted options selectable while more load. |
| `dropdownHeader` | `Snippet` | none | A heading or actions before the listbox. |
| `dropdownFooter` | `Snippet` | none | Supplemental noninteractive content after the list status. |
| `optionLabel` | `Snippet<[ChoiceOption]>` | none | Replaces the visual option label. Uses the option’s own label for its accessible name and filtering. |
| `optionMatch` | `Snippet<[ChoiceOption, readonly ChoiceMatchRange[]]>` | none | Presents the option label when the search text matches it. |
| `optionContent` | `Snippet<[ChoiceOption]>` | none | Supplemental visual content for each option. |
| `selectedContent` | `Snippet<[ChoiceOption]>` | none | Visual content for the selection when `filtering="none"`. Keep it noninteractive. The original label remains the accessible value. |
| `virtualization` | `Virtualization` | none | Renders only the options in and near view, in a list of `height` that scrolls itself. Omit it for a short list. |
| `onfilter` | `(text: string) => void` | none | The filter text changed. |
| `onchange` | `(option: ChoiceOption) => void` | none | Called once per change. |

Use `dropdownHeader` to render a semantic heading and an ordinary button or link above the listbox. Open the dropdown and use Tab to reach the action. Shift+Tab from the first action returns to the combobox with the dropdown open. Escape from the action closes the dropdown and returns focus to the combobox. Arrow keys on the combobox still move through options. Keep essential field instructions in the FormField description. See the [shared header example](selection.md#dropdown-header).

For a long list, set `virtualization` to `{ height }`, a CSS length such as `20rem`, and optionally `overscan` and `estimatedRowSize` (see [Virtualization and Large Collections](../table/virtualization.md)). The list then scrolls itself inside the dropdown, which fits it to the room that `dropdownHeader`, `dropdownFooter` and the list status leave, so they stay visible. The list never shrinks below 6rem or its `height`, whichever is less; below that, the dropdown scrolls too. Every key that moves the active option, typed characters included, reveals it even when it was not rendered yet. If updated options move the active row, for example by adding a group heading above it, Select brings it back into view.

The dropdown can grow to fit its content within the available viewport. Its inline start follows the trigger's writing direction.

Automatic filtering announces a localized count while the popup is open. The count includes matching options in every group, including virtualized rows. For manual filtering, publish `settledQuery` with the accepted options and set it to `null` while a request is pending. Retire superseded requests before they can publish, including repeated requests for the same text. Leave `settledQuery` omitted to handle manual announcements yourself.

Use `compact` for a Select that shares a line with adjacent content. Use `readonly` for a fixed value that users can focus and copy. The field uses the selected label and keeps the original value for form submission. Disabled fields submit nothing.

Use `optionLabel` for a noninteractive presentation of the same option label. Keep the meaning equivalent to `option.label`. Selection values, descriptions, disabled reasons and the chosen text stay as supplied.

Automatic filtering ignores case and accents. Use `optionMatch(option, ranges)` to show matches in the original label. Each range is a half-open pair of UTF-16 offsets for `option.label.slice(start, end)`. The snippet only runs for label matches and uses the original label as the accessible name. A blank query or a description-only match uses `optionLabel` if supplied, otherwise the plain label. Keep both snippets noninteractive.

Use `optionContent` for noninteractive decoration such as a redundant badge. It appears after the option label and secondary text and is hidden from assistive technology. Keep information that names or distinguishes an option in its `label` or `description`, which continue to drive search and keyboard navigation. An unavailable option still shows its `disabledReason`.

Set `status="loading-more"` while your application loads an additional page. Keep passing the accepted options and update them when the page arrives. The dropdown says “Loading more options” while those choices remain selectable. Your application controls when to load and how to combine pages.

For application-managed requests, `createChoiceRequests` from `@wolfmcnally/hielo/state` requests one bounded page at a time. Call `refresh()` to start or explicitly retry the current query and `setQuery(text)` when the accepted filter changes. Both replace the old options while loading. Call `loadMore()` to append or retry the next page while retaining accepted options. Pass the controller’s `options` and its `loading`, `loading-more` or `error` status to the control. `refresh()` and a changed `setQuery(text)` retire an in-flight request, so a late response cannot replace or append to the current results. A failed continuation reports `load-more-error` separately so the application can retain those options and offer recovery. Group headings remain in provider order, and pages may repeat headings where they contain different options. Subscribe to the result and call `dispose()` when the request owner goes away.

See [Select, Multiselect, Autosuggest, OptionList and TokenGroup](selection.md) for the shared examples and guidance.
