# Input and Textarea

A single-line text input and a multi-line text area, both native, both labelled and described by their [FormField](form_field.md).

Live example: the playground page `#/primitives/forms` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Input, Textarea } from '@wolfmcnally/hielo';
```

## Input

See [Input](input.md).

## Textarea

See [Textarea](textarea.md).

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Input name="name" bind:value={name} autocomplete="off" />
```

```svelte
<FormField
  label={copy('prefix', 'Object prefix')}
  description={copy('prefixDetail', 'Lists only objects whose keys start with it.')}
  inlineLabel
>
  <Input
    name="prefix"
    bind:value={prefix}
    clearLabel={copy('clearPrefix', 'Clear prefix')}
    onchange={() => (committedPrefix = prefix)}
  />
</FormField>
```

```svelte
<FormField label={copy('notes', 'Notes')} constraint={copy('optional', 'Optional.')}>
  <Textarea name="notes" bind:value={notes} />
</FormField>
```

```svelte
<FormField
  label={copy('stationPolicy', 'Station policy')}
  description={copy('json', 'A JSON document.')}
>
  <Textarea name="policy" rows={6} resize="none" spellcheck={false} />
</FormField>
```

```svelte
<FormField
  label={copy('summary', 'Summary')}
  description={copy('resize', 'Drag the corner to make it wider or taller.')}
>
  <Textarea name="summary" resize="both" />
</FormField>
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

## Edge cases

- A form reset returns the text, and the bound `value`, to what it was when the control was created.
- The Clear button is shown only while the input holds text the user may edit: it is hidden while the input is disabled (by its own attribute or a disabled fieldset), read-only, `hidden` or `inert`. Activating it, by pointer or keyboard, empties the text, dispatches one bubbling `input` event and then one bubbling `change` event on the input (plain events, not an `InputEvent`), and keeps focus in the input. The bound `value`, `oninput` and `onchange` see the empty text at once. An edit the user was typing is not committed first, and leaving the input afterwards commits nothing more until the user edits again. It never submits the form, and a form reset still restores the starting text, and with it the button.
- The Clear button needs scripts: rendered on the server it does nothing until the page hydrates.
- Changing `clearLabel` between blank and non-blank while the input is shown replaces the input element, so its focus and selection are lost.
- A Textarea is the full width of its field unless `resize` is `'horizontal'` or `'both'`. Those start at the `cols` width. No Textarea is ever wider than its container: a drag past the field's edge stops at it, and in a layout narrower than `cols` the control starts at the container's width. A size the user dragged stays when `resize` changes later, so a control widened in `'both'` mode keeps that width (still within its field) in `'vertical'` or `'none'`. A fixed one keeps its `rows` height. Where a platform shows no resize handle, as on most touch screens, `resize` changes nothing. A caller's `class` can still set a height of its own.
