# Filtering

The toolbar has a search box and, when the table has `filters`, structured filter chips. Both apply to the whole collection and return to the first page.

## Search

The search box proposes the query's free text. Local text applies as you type. Remote text applies after a 300 ms pause. If you use an input method editor (IME), the search waits for composition to finish before applying the text or starting the pause. A query change from elsewhere (Clear filters, a page, a chip, the application) cancels a pending update. The box holds what the user typed while the query holds what applies: when an application controlling the query declines the text, leaving the box shows the applied text again, and a late acceptance of earlier text never replaces newer typing. When the count is known, the box shows how many resources match, and the result is announced once it has settled. The box appears only when the source declares text search.

## Property filter

When the table has `filters`, the toolbar has a property filter: a text box that builds filter tokens from a property, an operator and a value. Type a phrase such as `Size in bytes >= 1000` or `Type is not csv` and press Enter, or choose each step from the list under the box: first the property, then the operator, then the value. Operators are typed as symbols (`=`, `!=`, `<`, `<=`, `>`, `>=`, `:` for contains) or as words (is, is not, less than, at most, more than, at least, contains); words count only when they are complete, so `is notes` reads as "is" and "notes". Choosing an operator writes its symbol, so a value that starts with a word such as "not" keeps its meaning. A number property needs a number, and an option property one of its options, typed by its label or its value; an operator the property does not offer is refused rather than read as a shorter one (`<=` is never `<`), and spaces between operator words do not matter. When a phrase cannot become a token the box keeps it and says why. For a free value, the list offers "Use" with the typed value, so a pointer alone can finish a token.

Each token can be removed, or edited in place: activating it opens its property, operator and value, and Apply replaces that token alone; Apply with nothing changed changes nothing, and if the filter changes while the form is open, the form closes. Tokens combine with one join, "and" or "or", shown before every token after the first; changing any of them changes the whole filter. With one token the chosen join is kept for the next one, and Clear filters returns it to "and". The join follows the filter that applies: when the application declines a change, neither the filter nor the join for the next token changes. "Clear filters" removes the search text and every token. Active tokens and Clear filters show whenever a filter applies, even without `filters` to add from. A change is announced once, when its result settles: "Filter added: Type is csv. 12 matches", or "Results updated" when the source does not count matches.

Free text is the search box's: text that names no property is not a token. Unsupported expressions, including NOT, free text inside the filter, and empty nested groups, show as one removable "Custom filter" token. The input explains why adding is unavailable. A comparison the editor cannot show exactly remains read-only. Flat filters can still remove individual comparisons and change their join.

### Suggested values

A text property may give `loadOptions(request, signal)` to suggest values as the user types. The native `AbortSignal` can be passed to `fetch`. The request carries the exact `property`, `operator`, and `text`, an optional continuation `cursor`, and a page `limit` of 50 values. Return `{ options, nextCursor? }` with unique string values and string labels. The first request starts after a 300 ms pause in typing. Changing the phrase or loader, closing the list, or removing the filter aborts superseded work. Typing a suggestion's label commits the same value as choosing it.

Long suggestion lists render the options in and near view, plus the active option. Use the arrow keys to reach every suggestion while focus stays in the input. A request shows whether it is loading the first page or loading more values. **Load more values** appends another page while keeping accepted suggestions and the active value available. **Retry loading values** retries the failed request with the same phrase and cursor, if any. An invalid page leaves accepted suggestions and the draft available. Use the arrow keys and Enter to reach either command without leaving the input. A completed search with no values says so and still lets you commit a valid typed value.

## `FilterProperty`

| Field | Type | Meaning |
|---|---|---|
| `property` | `string` | The column id or record property compared. |
| `label` | `string` | Shown in suggestions and on tokens, and typed to name the property; unique within the list. |
| `kind` | `'text' \| 'number' \| 'option'` | How the value is entered and converted. |
| `options` | `{ value, label }[]` | The choices of an `option` property. |
| `operators` | operator list | Defaults: text `=`, `!=`, contains; number `=`, `!=`, `<`, `<=`, `>`, `>=`; option `=`, `!=`. |
| `loadOptions` | `(request, signal) => Promise<FilterOptionPage>` | Suggested values of a `text` property. |

## Grouped comparison projection

Core consumers can use `projectGroupedComparisons` on an accepted tree of nonempty AND and OR groups with comparison leaves. Each path index selects an operand of its containing group, so equal tokens in different positions remain distinct. Explicit singleton joins stay intact.

`replaceGroupedComparison` checks the captured expression against the current accepted filter before proposing a replacement at a path. A structurally equal copy is accepted. A changed sibling or reordered group makes the edit stale. The caller still owns acceptance of the proposal.

The core `removeGroupedComparison` uses the same accepted-snapshot and occurrence checks. It proposes removal when the containing join retains at least one operand, preserving its explicit structure. It refuses to empty a subgroup or the root. An explicit empty AND matches everything, while an empty OR matches nothing. Deleting either subgroup from its parent can change the result.

The core `createComparisonGroup` wraps a nonempty contiguous span of direct comparisons under an existing AND or OR root. It keeps their order and preserves untouched operands. Use the root's join to preserve matching results, or explicitly choose a different join to change how the selected comparisons combine. `removeComparisonGroup` removes one explicit subgroup by occurrence while retaining at least one operand in its parent, including an explicit singleton join. Both operations check the accepted expression before proposing changes.

The core `ungroupComparisonGroup` replaces a subgroup with its ordered operands in the parent group. The subgroup must use the parent's join, so matching results stay the same. The operation checks the captured accepted expression and keeps the explicit parent join and all other operands.

The core `moveGroupedOperand` moves a comparison or group by one place among its siblings. The move keeps the join and matching results. An edge or a structurally equal neighbor produces no change. `changeComparisonJoin` changes the root join at an empty path or a subgroup join at its occurrence path, keeping every operand in order. A changed join can change matching results. Both use the captured accepted expression.

When the filter contains a supported group, open **Edit group order and joins** to move an operand **Earlier** or **Later** among its siblings or choose the root or a subgroup join. Moves keep the same matching resources. Join changes can change the matches. In a controlled collection the application decides whether to accept each proposal. Focus follows an accepted move, and a join choice made after its captured expression changes is refused.

PropertyFilter displays nested AND and OR groups and numbers each heading by its position within the tree. Open a comparison to replace that exact occurrence. If the application declines the proposal, the comparison remains unchanged. If the accepted filter changes while an editor is open, the editor closes and returns focus when it still owns focus. Remove a comparison when its group will still contain another operand. Use a group heading's remove button to delete that whole group. At least one operand must remain in the containing group, which keeps its join. After acceptance, if the remove button still owns focus, focus moves to the next sibling or the previous one if needed. Removing a comparison directly under the root focuses a surviving root comparison or **Clear filters**. Use **Clear filters** to clear the entire expression. With `groupCreation` set on ResourceTable, PropertyFilter or FilterChips (it is off by default) and an explicit AND or OR root, **Create filter group** lets you choose a starting and ending comparison and a join. The span stops at an existing subgroup. The default join matches the root, preserving results. Choose a different join to change how the selected comparisons combine. If the accepted filter changes while the form is open, reopen it to choose from the current comparisons. Reordering remains outside this editing mode.

With `groupCreation` enabled, choose **Ungroup** in a group heading to move that group's operands into its parent in the same order. This action is available for groups that use their parent's join and preserves the matching resources. If the application declines the proposal, the group and focus stay in place. After acceptance, focus follows the first moved operand if the Ungroup button still owns focus.

With `groupCreation` enabled on ResourceTable or PropertyFilter, enter a comparison in the property filter to add it at the end of a supported grouped expression. The outer AND or OR combines it with the existing items, including any subgroups. Their order and contents stay intact. In a controlled collection, the application decides whether to accept the new expression and return to the first page. With `groupCreation` off, clear the grouped expression before adding a comparison.

## Group presentation

Set `groupPresentation` on standalone `PropertyFilter` or `FilterChips` to choose how an applied grouped comparison filter appears.

- `expanded` shows the groups and their controls in keyboard order.
- `collapsed` starts each subgroup closed. Its disclosure shows the group number and join. Use Enter or Space to open it, then Tab to its operations and values. Opening or closing a subgroup leaves the applied filter as it was.
- `read-only` shows group numbers, joins, and comparisons as text. While a grouped filter is applied, the property filter hides the composer and both components withhold group editing and **Clear filters**. The application can still set the applied filter through its collection.

The default is `expanded`. Flat and custom filters keep their usual presentation in all three modes. To try the modes in the playground, open **Composed objects**, apply **Apply nested type and size groups**, and choose **Filter group presentation**. In **Collapsed**, open the first group, then its nested OR group to see the CSV and PNG comparisons. In **Read-only**, inspect the same comparisons and the JSON sibling. The applied expression printed below the controls stays the same.

## Editing a nested expression by address

Use `replaceFilterExpressionAt` from `@wolfmcnally/hielo-core` when an application edits a nested filter directly. Capture the immutable filter root and the path when opening the edit. The empty path addresses the root. Each number selects a zero-based operand of an AND or OR, and `'operand'` enters a NOT. Two equal operands at different positions have different paths.

```ts
import { replaceFilterExpressionAt } from '@wolfmcnally/hielo-core';
import type { FilterExpression, FilterExpressionAddress } from '@wolfmcnally/hielo-core';

const ready = { kind: 'compare', property: 'ready', operator: '=', value: true } as const;
const caption = { kind: 'text', text: 'report' } as const;
const basis: FilterExpression = {
  kind: 'and',
  operands: [
    ready,
    { kind: 'not', operand: { kind: 'or', operands: [ready, caption] } },
  ],
};
const address: FilterExpressionAddress = { basis, path: [1, 'operand', 0] };
const edit = replaceFilterExpressionAt(basis, address, { ...ready, value: null });

if (edit.status === 'proposed') {
  // The first comparison and the text operand retain their original references.
  // Only the comparison inside the NOT changes. Submitting again against this root is stale.
  const repeat = replaceFilterExpressionAt(edit.filter, address, ready);
  console.log(repeat.status); // stale
}
```

Pass the current accepted expression as the first argument when submitting an edit. A replacement or cleared root returns `stale`, even if the new root is structurally equal to the captured one. Publish edits as new roots and capture a fresh address when reopening an edit. A path the captured tree cannot resolve returns `invalid-path`. Passing the addressed node itself as the replacement returns `unchanged`. For a proposal, the application decides whether to accept the returned filter.

## Example

```ts
const filters: FilterProperty[] = $derived([
  {
    property: 'name',
    label: t('name', 'Name'),
    kind: 'text',
    ...(kind === 'remote' ? { loadOptions: loadNames } : {}),
  },
  {
    property: 'type',
    label: t('type', 'Type'),
    kind: 'option',
    options: ['csv', 'json', 'log', 'parquet', 'png'].map((t) => ({ value: t, label: t })),
  },
  { property: 'size', label: t('size-bytes', 'Size in bytes'), kind: 'number' },
```

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.

## Standalone parts

`TextFilter`, `PropertyFilter` and `FilterChips` (the token list alone, which `PropertyFilter` includes) are exported for a toolbar of the application's own, over the same controller:

```svelte
<TextFilter {collection} label={t('search-objects', 'Search objects')} />
<PropertyFilter
  {collection}
  properties={filters}
  label={t('filter-objects', 'Filter objects')}
  groupCreation
  {groupPresentation}
/>
```

Without an `onChange` handler, `PropertyFilter` announces settled results itself. With one, it calls `onChange(describe, filter)`: `describe()` words the change in the catalogue in effect when it is called, so call it when you announce, and `filter` is the expression it proposed. The complete example is `project/apps/playground/src/table/ComposedObjects.svelte`.

### TextFilter

See [TextFilter](text_filter.md).

### PropertyFilter

See [PropertyFilter](property_filter.md).

### FilterChips

See [FilterChips](filter_chips.md).

## Application-authored free-text predicates

Use a separate search box for text that must match every result. Use a standalone text predicate inside a structured filter when text should be one alternative or should apply only within a group. Compose the existing expression nodes directly:

```ts
const smallCsv: FilterExpression = {
  kind: 'and',
  operands: [
    { kind: 'compare', property: 'type', operator: '=', value: 'csv' },
    { kind: 'compare', property: 'size', operator: '<', value: 250_000 },
  ],
};

const reportsOrSmallCsv: FilterExpression = {
  kind: 'or',
  operands: [{ kind: 'text', text: 'report' }, smallCsv],
};
```

This matches reports of any size or type, plus CSV files smaller than 250,000 bytes. Nesting sets the evaluation order. A `not` node negates its one child, including a whole group when that group is the child. The top-level search box text (`query.text`) is an additional AND condition on the entire filter. Locally, a text predicate uses the same case- and accent-insensitive token matching as the search box over the configured searchable strings. Blank text matches every row locally, so omit blank optional text when building an expression. Property operands retain their types. For example, pass the number `250_000` for a numeric byte count. A string is a different type and cannot be ordered against the number. Text inside a `text` node is always a string, so `"250000"` searches for those characters.

If the application disables standalone text predicates, offer only supported expressions and choose an explicit replacement for an existing mixed filter. The composed example offers `smallCsv` alone as its property-only preset. Substituting a blank text predicate can turn an entire OR group into a match for every row. An application that authors structured text predicates owns that choice. The comparison editor displays a text-bearing expression as one removable Custom filter.

For remote sources, `textSearch: false` disables the standard search box and the coordinator refuses nonempty `query.text`. The separate `filtering` capability gates `query.filter` as a whole. The provider owns support and matching for text nodes within that filter, so offer them only when the provider supports them.

Open **Composed objects** in the playground. Choose **Reports or small CSV files**, then search for `snapshot` to match only a small CSV from that filter. Clear the search and choose **Small CSV files only** to see the property-only preset.

The complete example is `project/apps/playground/src/table/ComposedObjects.svelte`.
