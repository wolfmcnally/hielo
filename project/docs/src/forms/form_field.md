# FormField and Form

`FormField` gives the control inside it a visible label that names it, and optionally a description, a constraint and an error or warning when the application finds something wrong, with their accessibility wiring, the same way for every control. `Form` gathers fields into a native form that submits and resets with or without scripts.

Live example: the playground page `#/primitives/forms` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Form, FormField } from '@wolfmcnally/hielo';
```

## FormField

See [FormField](form_field_component.md).

## Form

See [Form](form.md).

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<Form
  aria-labelledby="station-form-heading"
  method="get"
  onsubmit={submit}
  onreset={() => (invalidName = false)}
  error={invalidName
    ? copy('formError', 'Fix the highlighted field to add the station.')
    : undefined}
  errorIconAriaLabel={copy('submissionBlocked', 'Submission blocked')}
>
  {#snippet header()}
    <Header level={2} headingId="station-form-heading">{copy('addStation', 'Add station')}</Header>
  {/snippet}
  <FormField
    label={copy('station', 'Station')}
    description={copy('unique', 'Unique within your account.')}
    constraint={copy('nameConstraint', '3 to 63 lowercase letters, digits or hyphens.')}
    error={invalidName
      ? copy('nameError', 'Use 3 to 63 lowercase letters, digits or hyphens')
      : undefined}
    warning={nameWarning}
  >
    <Input name="name" bind:value={name} autocomplete="off" />
  </FormField>
```

```svelte
  {#snippet actions()}
    <Button type="reset">{copy('reset', 'Reset')}</Button>
    <Button type="submit" variant="primary">{copy('addStation', 'Add station')}</Button>
  {/snippet}
</Form>
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

## Accessibility

- The control's description lists, in order, the description, the constraint and the message, naming only the ones shown. An error sets `aria-invalid`; a warning does not.
- The message sits in a polite live region that is present, empty, from the start. A new or changed message is announced once; validating again with the same message announces nothing, and a message that clears and returns is announced again. An icon named "Error" or "Warning" (the `fields` entries of the [catalogue](../foundations/localization.md)) and the text, not colour alone, say which it is, to sight and to assistive technology.
- The field names its primary control by its visible caption. A control outside a `FormField`, or of the other kind than the field (`group` or not), refuses to render, naming the problem, rather than render unlabelled or mislabelled. The one exception is a standalone [`RadioGroup`](radio_group.md#naming-required-state-and-id), one with no visible caption, which goes outside any field and is named by a nonblank `ariaLabel`.

## Edge cases

- Without scripts the form submits natively: each control has a `name`, and the browser sends exactly the values a native form would.
- A strict content security policy (`style-src 'self'; script-src 'self'`) needs no relaxation: no field or control uses an inline style or script.
