# Editing

A column becomes editable with an `edit` setting. An editable cell shows its value and an edit button named for the column and row ("Edit Name of q3.csv"); a table with an editable column is a grid (ADR-006).

## `ColumnEdit<T>`

| Field | Type | Meaning |
|---|---|---|
| `input` | `'text' \| 'number'` | The editor's input type; text by default. |
| `validate` | `(value, record) => string \| undefined` | A message when the value is invalid. |
| `submit` | `(record, value) => Promise<void>` | Saves the value. |

The editor starts from the column's raw `value` as text, never from its formatted display ("12345", not "12 KB"), and `validate` and `submit` always receive the entered text as a string, a number input included; converting it is the consumer's choice.

`submit` owns persistence: it must update the canonical record (or reload a remote source) before it resolves, because the table shows the record's value once the save succeeds.

## Behaviour

- Activating the edit button, or Enter or F2 on the cell in the grid, opens the editor with focus in its input; Tab moves between the input, Save and Cancel.
- Enter or Save submits; Escape, Cancel or a click outside cancel and return focus to the cell.
- A validation message appears under the input, marks it invalid, is announced, and blocks saving.
- While the save runs, the editor shows the submitted value read-only with a spinner; Escape, clicks outside and a second submit do nothing.
- Success closes the editor and returns focus to the cell. A rejection is announced and keeps the editor open with the error message and focus in the input; Cancel then shows the unchanged value.
- The table has one current edit. Starting another closes an editor not yet submitted; a save already submitted keeps running. If the user has moved on (another page, another edit) when a save fails, the editor does not reopen or take focus; the failure is still announced.
- A row still loading for a new query cannot be edited: its edit button is disabled with the reason "Loading".
- A [disabled row](selection.md) cannot be edited: its edit buttons are disabled with the row's reason.

## Example

```ts
edit: {
  validate: (value: string) =>
    value.trim() === '' ? t('enter-name', 'Enter a name') : undefined,
  submit: (record: ResourceRecord<StoredObject>, value: string) =>
    save(() => update(new Set([record.id]), { name: value }), 'name', value),
},
```

A number editor receives text too, and converts it itself:

```ts
edit: {
  input: 'number' as const,
  validate: (value: string) =>
    /^\d+$/.test(value)
      ? undefined
      : t('whole-byte-count', 'Enter a whole number of bytes'),
  submit: (record: ResourceRecord<StoredObject>, value: string) =>
    save(() => update(new Set([record.id]), { size: Number(value) }), 'size', value),
},
```

The complete example is `project/apps/playground/src/table/TableShowcase.svelte`.
