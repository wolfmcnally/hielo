# Columns

Columns are typed definitions. Each has a stable id, used in queries, preferences and focus, and a value accessor that sorting, filtering and the default cell all read.

## `TableColumn<T>`

| Field | Type | Default | Meaning |
|---|---|---|---|
| `id` | `string` | required | Stable identity. |
| `header` | `string` | required | Header text, and the column's name in labels. |
| `value` | `(value: T) => unknown` | required | The value sorted, filtered and shown. |
| `text` | `(value: T) => string` | the value as text, numbers and dates formatted for the [locale](../foundations/localization.md) | Display text. |
| `cell` | `Snippet<[CollectionRow<T>]>` | the text | Custom cell content. |
| `headerCell` | `Snippet` | the header text | Custom header content. |
| `compare` | `(a, b) => number` | Hielo's order | Orders present values; missing values still sort last. |
| `sortable` | `boolean` | `true` | Offered for sorting when the source sorts. |
| `searchable` | `boolean` | text-valued columns | Included in free-text search. |
| `resizable`, `hideable` | `boolean` | `true` | Allowed in preferences. |
| `rowHeader` | `boolean` | first column | This column names its rows (`<th scope="row">`). |
| `align` | `'start' \| 'end'` | `'start'` | Cell alignment; use `'end'` for numbers. |
| `width`, `minWidth`, `maxWidth` | pixels | auto, 80, 1200 | Initial width and resize bounds. |
| `edit` | `ColumnEdit<T>` | none | Inline editing; see [Editing](editing.md). |

The row-header column and any column with `hideable: false` are always shown, whatever saved preferences say, so rows never lose their names.

## Example

```ts
{
  id: 'size',
  header: t('size', 'Size'),
  value: (v) => v.size,
  text: (v) => formatSize(v.size, locale.format),
  align: 'end',
```

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.

## A consumer-owned local controller

`columnData(columns)` derives a local controller's filter access and sort columns from the same definitions, so the table and the controller cannot disagree:

```ts
const collection = createResourceCollection({
  local: { records: () => records, ...columnData(untrack(() => columns)) },
  query: { initial: { page: { kind: 'offset', index: 1, size: 10 } } },
});
```

The complete example is `project/apps/playground/src/table/ComposedObjects.svelte`.

A table creates or adopts its controller once: key it (`{#key}`) to show a different collection, source or local controller. Records and columns passed to a table that builds its own local controller stay live.
