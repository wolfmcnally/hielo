# Selection

Selection follows the controller's policy (ADR-003): `mode` is `none` by default; set `selection={{ mode: 'multiple' }}` or `'single'`.

- **Multiple** has a checkbox per row and a page checkbox in the header, labelled "Select all on this page". It is checked when every selectable row on the page is selected, mixed when some are, and activating it while checked deselects the page's rows; rows on other pages are kept either way. It is disabled when the page has no selectable row.
- **Single** has a radio button per row.
- **Range**: Shift with a click, or Shift+Space, selects every selectable row between the last selected row and this one, in display order.
- **Disabled rows**: the collection controller's `isDisabled` alone decides which rows are disabled, for every selection path and for every view of that collection. A table that creates its own controller disables each row that `rowDisabledReason` gives a reason for. With a supplied `collection`, the controller decides and `rowDisabledReason` only explains the rows it disables; a reason for a row the controller leaves enabled is not shown. A disabled row cannot be selected, activated, edited in place or rearranged, and its own Actions menu lists every action as unavailable. Its selection control stays focusable, shows the reason on hover and focus, and exposes it as its description; activating it changes nothing. The row's activation button, edit buttons and menu items refuse the same way, with the reason, or "Not available" when the table gives none. Bulk actions are not refused by this rule: each action's `isEligible` decides them. Selecting or deselecting the page leaves disabled rows as they are. [ResourceTree](../tree/overview.md) and [Cards](../cards/overview.md) follow the same rule.
- **Loading rows**: a row still shown from an earlier query cannot be selected, with the reason "Loading".
- **Summary**: the toolbar states how many resources are selected, with Clear selection.

Selection survives sorting and paging, so a user can select across pages before acting; by default it clears when the search text or filters change, and that is announced with the new result ("12 matches. Selection cleared."). Selection changes are announced as counts.

Select-all offers the page scope only. Other scopes stay available through the controller. `visible` selects the rows the view shows, the current page's rows and the loaded children of expanded parents, which is what `page` selects (ADR-003).

## Group selection in a controller

For flat local data, supply a classification function with `local.classify` and use `collection.pageGroups` with `togglePageGroup(key)`. The action covers eligible members of the accepted logical page. Other pages keep their selected IDs.

Remote sources can opt into read-only whole-group preview by implementing `previewGroupSelection(request, signal)`. A multiple-selection controller without a client-only `isDisabled` predicate can capture a group with `selectWholeGroup(groupKey)`, record an exclusion with `excludeGroupMember(id)`, and request a bounded preview with `previewSelectedGroup(limit)`. When the selection is controlled, the application must first accept the proposal. Only offer a row exclusion where the provider establishes membership.

Read the outcome from `groupPreview`. Exhaustive targets may include IDs whose records have never loaded. In a partial result, display an exact count only if the provider supplies it. Keep pending, unavailable, expired, and failed previews explicit. An expired snapshot can be cleared and explicitly selected again. Sorting, paging, and collapsing preserve the accepted group intent. A changed search or filter retires it, while the flat selection policy still governs concrete IDs.

### Group controls in ResourceTable

A supplied flat local collection with `local.classify` renders a header for each group on the current page. Groups follow their first appearance in the accepted page, and members keep their relative order within each group. A group checkbox affects only eligible members on that page. Disabled members stay visible. Shift selection can cross groups and follows the displayed resource order. Group headers are reachable by keyboard in virtual tables.

For a capable remote collection, pass `remoteGroup={{ key, label, previewLimit }}` to offer whole-group selection and an explicit read-only target preview. The limit defaults to 100 IDs. Exclusions are available on loaded rows that the provider includes in the current preview. The table shows a partial result and an unknown count explicitly when appropriate. A listed ID can represent an unloaded resource. Existing row and bulk actions still use concrete selection. Preview itself never invokes an action.
