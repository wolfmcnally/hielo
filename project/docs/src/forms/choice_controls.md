# RadioGroup, Toggle and ControlGroup

Controls for choosing: one option of several, a setting that is on or off, and a set of related checkboxes under one caption. Each is labelled and described by its [FormField](form_field.md); the two groups need a field with `group`.

Live example: the playground page `#/primitives/forms` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ControlGroup, RadioGroup, Toggle, type RadioOption } from '@wolfmcnally/hielo';
```

## RadioGroup

See [RadioGroup](radio_group.md).

## Toggle

See [Toggle](toggle.md).

## ControlGroup

See [ControlGroup](control_group.md).

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<FormField group controlId="station-region-choices" label={copy('region', 'Region')}>
  <RadioGroup name="region" options={regions} bind:value={region} />
</FormField>
<FormField
  group
  label={copy('protection', 'Protection')}
  description={copy('canChange', 'Both can be changed later.')}
>
  <ControlGroup>
    <Checkbox
      name="versioning"
      value="on"
      checked
      label={copy('keepVersions', 'Keep every version')}
    />
```

```svelte
<FormField
  label={copy('public', 'Public access')}
  description={copy('anyone', 'Anyone with a link can read objects.')}
>
  <Toggle name="public" bind:checked={publicAccess} />
</FormField>
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the chosen radio (or the first, when none is chosen), then to the next control. |
| Arrow keys | Move between radios and choose the one reached. |
| Space | Flips a toggle, or checks a checkbox. |

## Edge cases

- A form reset returns the choice, the toggle and each checkbox to where they started, and their bound values with them.
- A disabled option is skipped by the arrow keys and never submitted.
- A read-only group with no chosen option has no available radio, so it is not reached by Tab and submits nothing.
- An option's own `disabled` still applies when it is the chosen one: a read-only group whose chosen option is disabled shows that choice but neither focuses nor submits it, as when it is editable.
- Changing the bound value of a read-only group moves the choice and the one available radio together. A form reset returns to the initial choice, which becomes the available radio.
- `disabled` takes precedence over `readonly`: every radio is unavailable and the group is not announced as read-only.
