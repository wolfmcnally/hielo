# ControlGroup

<!-- hielo:component ControlGroup -->

<!-- hielo:graph begin one-hop ControlGroup -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ControlGroup">
<div class="cg-viewport" aria-label="ControlGroup: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="ControlGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ControlGroup-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ControlGroup" data-users="" data-uses="" role="img" aria-label="This component: ControlGroup, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ControlGroup</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="ControlGroup: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ControlGroup-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ControlGroup" data-users="" data-uses="" role="img" aria-label="This component: ControlGroup, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Control</tspan><tspan x="136" dy="20">Group</tspan></text></g></g></svg>
</div>
<figcaption>ControlGroup, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Groups controls that carry their own labels, such as [Checkbox](../foundations/checkbox.md)es, so the field's caption names the group and its description and message describe it. Each child submits as itself.

| Prop | Type | Default | Meaning |
|---|---|---|---|
| `children` | snippet | required | The controls. |
| `direction` | `vertical`, `horizontal` or `auto` | `vertical` | Stack the controls, wrap them in a row, or adapt to the group's own width. |
| `joined` | boolean | `false` | Let controls and actions touch within a horizontal row. |
| `action` | snippet | — | Caller-authored action content after the controls, in the same stack or wrapping row. |

The direction affects layout only. Each control keeps its own label, its place in the Tab order and the value it submits, and a horizontal row that does not fit moves its later controls onto a new line.

With `direction="auto"`, controls occupy separate rows below 30rem of available inline space. At 30rem and above they share a wrapping row. Resizing the group preserves focus and reading order.

Use `joined` with horizontal or automatic direction to remove the space between neighboring items on the same row. Wrapped rows and vertical stacks keep their usual spacing. Each control keeps its own outline and keyboard behavior.

Set `inlineLabel` on the enclosing `FormField` to place its caption beside the group when the field has room. The caption stacks above the controls in a narrow field. Each control keeps its own label, and the field's description and warning still describe the group. Help beside the caption keeps its own accessible name.

The action follows the controls in reading order. Focusable action content follows them in the normal Tab order, and native disabled controls are skipped. Give the action its own accessible label and use `type="button"` for a local action inside a form.

## Example

A joined row of checkboxes with a local help action, from the playground:

```svelte
<Checkbox bind:checked={storageLocked} label={copy('locked', 'Locked by policy')} />
<Button onclick={() => (replicas = 5)}>{copy('maxPolicy', 'Apply the policy maximum')}</Button>
<FormField group label={copy('replicaRegions', 'Replica regions')}>
  <ControlGroup direction="horizontal" joined>
    <Checkbox name="replica" value="eu" label={copy('replicateEurope', 'Replicate to Europe')} />
    <Checkbox name="replica" value="us" label={copy('replicateUs', 'Replicate to US')} />
    <Checkbox
      name="replica"
      value="ap"
      label={copy('replicateAsia', 'Replicate to Asia Pacific')}
    />
    {#snippet action()}
      <Button type="button" onclick={() => (showReplicaGuidance = true)}>
        {copy('replicaHelp', 'Replica help')}
      </Button>
    {/snippet}
  </ControlGroup>
</FormField>
{#if showReplicaGuidance}
  <p>{copy('replicaGuidance', 'Choose the regions that should keep a copy of your data.')}</p>
{/if}
```

The complete example is `project/apps/playground/src/primitives/FormExample.svelte`.

The same playground page includes Destination regions, a compact example with help and a group warning.

See [RadioGroup, Toggle and ControlGroup](choice_controls.md) for the shared examples and guidance.
