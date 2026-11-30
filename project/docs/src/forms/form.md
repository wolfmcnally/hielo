# Form

<!-- hielo:component Form -->

<!-- hielo:graph begin one-hop Form -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Form">
<div class="cg-viewport" aria-label="Form: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="Form: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Form-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Form" data-to="FieldMessage" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-Form-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Form" data-users="" data-uses="FieldMessage" role="img" aria-label="This component: Form, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">Form</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="FieldMessage" data-users="DateRangePicker FileUpload Form FormField" data-uses="Icon" href="../architecture/internal_components.md#fieldmessage" aria-label="FieldMessage, internal component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42"/><rect class="cg-inner" x="286" y="149" width="164" height="36"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">FieldMessage</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="Form: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Form-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Form" data-to="FieldMessage" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-Form-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Form" data-users="" data-uses="FieldMessage" role="img" aria-label="This component: Form, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">Form</tspan></text></g><a class="cg-node cg-internal cg-implemented" data-name="FieldMessage" data-users="DateRangePicker FileUpload Form FormField" data-uses="Icon" href="../architecture/internal_components.md#fieldmessage" aria-label="FieldMessage, internal component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62"/><rect class="cg-inner" x="121.6" y="169" width="86" height="56"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">Field</tspan><tspan x="164.6" dy="20">Message</tspan></text></a></g></svg>
</div>
<figcaption>Form, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [FieldMessage](../architecture/internal_components.md#fieldmessage).
<!-- hielo:graph end -->

A native `<form>`: every attribute it does not name, such as `action`, `method`, `novalidate`, `onsubmit` and `onreset`, passes through. Validation is the application's: it reads the values on submit and gives each field its `error`.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `header` | snippet | none | Authored heading and optional related content above the fields. |
| `error` | `string` | none | A message about the whole form, shown and announced above the actions. |
| `errorIconAriaLabel` | `string` | localized “Error” | Accessible name for the icon shown with a form-level error. |
| `actions` | snippet | none | Main actions at the inline end of the form footer. |
| `secondaryActions` | snippet | none | Supporting actions at the inline start of the form footer. |
| `children` | snippet | required | The fields. |

The form renders the header before the fields, then the form-level error and footer actions. Give a header button `type="button"` unless it should submit the form.

Supply `errorIconAriaLabel` when it adds meaning, such as “Submission blocked” when the form error appears alongside field errors. Localize the supplied name in your application. Form trims the name and uses the active locale’s error label if the name is omitted or blank.

The footer follows any form-level error. Main actions come first in keyboard order, and supporting actions follow. Use native button types to choose which actions submit the form, reset it, or run independently.

See [FormField and Form](form_field.md) for the shared examples and guidance.

## Page and embedded layouts

Use [ContentLayout](../foundations/content_layout.md) for a page editor. Its header, gutters and width cap apply to the page regions. Use [Container](../foundations/container.md) for an editor in a settings panel. Its header and content share the panel inset, and the application can style the panel surface. Put one Form in the body of either layout. Choose the spacing of the page or panel where you place it.

In both layouts, Form owns the native submission boundary, field order, feedback and actions. Keep submit and reset buttons in the Form’s actions so they retain their native behavior. A page or panel heading can name the form from outside it by matching `Header.headingId` to `Form`’s `aria-labelledby`. Use the Form’s own `header` snippet for a heading that belongs inside the form. If a panel footer needs an external submit button, associate it explicitly using the button’s native `form` attribute and the Form’s `id`. Keep forms separate so each can be submitted independently.

The page and panel use the same editor snippet at `#/primitives/forms` in the playground (start it with `./bin/pnpm run dev`). The page example caps the editor width and adds gutters. The panel example uses Container’s default inset. Submit a different name in each to see the value stay with the form that submitted it.

```svelte
{#snippet editor(headingId: string, save: (name: string) => void)}
  <Form aria-labelledby={headingId} onsubmit={(event) => save(readName(event))}>
    <FormField label={copy('form.name', 'Name')}>
      <Input name="name" required />
    </FormField>
    {#snippet actions()}
      <Button type="submit" variant="primary">
        {copy('layoutFoundations.saveSettings', 'Save settings')}
      </Button>
    {/snippet}
  </Form>
{/snippet}

<ContentLayout padding="inset" maxContentWidth="32rem" data-testid="page-form-layout">
  {#snippet header()}
    <Header level={3} headingId="page-form-title">
      {copy('form.pageSettings', 'Page settings')}
    </Header>
  {/snippet}
  {@render editor('page-form-title', (name) => (pageName = name))}
  <p>{copy('form.submitted', 'Submitted:')} <output>{pageName}</output></p>
</ContentLayout>

<Container data-testid="embedded-form-layout">
  {#snippet header()}
    <Header level={3} headingId="panel-form-title">
      {copy('form.panelSettings', 'Panel settings')}
    </Header>
  {/snippet}
  {@render editor('panel-form-title', (name) => (panelName = name))}
  <p>{copy('form.submitted', 'Submitted:')} <output>{panelName}</output></p>
</Container>
```

The complete example is `project/apps/playground/src/primitives/FormLayoutExample.svelte`.
