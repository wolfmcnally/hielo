# ExpandableSection

A section whose content the user shows and hides.

<!-- hielo:component ExpandableSection -->

<!-- hielo:graph begin one-hop ExpandableSection -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ExpandableSection">
<div class="cg-viewport" aria-label="ExpandableSection: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 232" width="736" height="232" role="group" aria-label="ExpandableSection: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ExpandableSection-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ExpandableSection" data-to="Header" d="M340.9,90 L268.4,166" marker-end="url(#cg-arrow-one-hop-ExpandableSection-wide)"/><path class="cg-edge" data-from="ExpandableSection" data-to="Icon" d="M399.9,90 L472.4,166" marker-end="url(#cg-arrow-one-hop-ExpandableSection-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ExpandableSection" data-users="" data-uses="Header Icon" role="img" aria-label="This component: ExpandableSection, public component, implemented"><rect class="cg-box" x="285.4" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="297.4" cy="39" r="4"/><text class="cg-name" x="370.4" y="57"><tspan x="370.4">Expandable</tspan><tspan x="370.4" dy="20">Section</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" href="../foundations/header.md" aria-label="Header, public component, implemented"><rect class="cg-box" x="153.9" y="166" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="165.9" cy="177" r="4"/><text class="cg-name" x="238.9" y="195"><tspan x="238.9">Header</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="../foundations/icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="416.9" y="166" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="428.9" cy="177" r="4"/><text class="cg-name" x="501.9" y="195"><tspan x="501.9">Icon</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 272" width="272" height="272" role="group" aria-label="ExpandableSection: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ExpandableSection-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="173">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ExpandableSection" data-to="Header" d="M155.2,110 L190.8,186" marker-end="url(#cg-arrow-one-hop-ExpandableSection-narrow)"/><path class="cg-edge" data-from="ExpandableSection" data-to="Icon" d="M116.8,110 L81.2,186" marker-end="url(#cg-arrow-one-hop-ExpandableSection-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ExpandableSection" data-users="" data-uses="Header Icon" role="img" aria-label="This component: ExpandableSection, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Expand-</tspan><tspan x="136" dy="20">able</tspan><tspan x="136" dy="20">Section</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" href="../foundations/header.md" aria-label="Header, public component, implemented"><rect class="cg-box" x="164" y="186" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="197" r="4"/><text class="cg-name" x="210" y="215"><tspan x="210">Header</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Icon" data-users="Alert Avatar ButtonGroup Cards CopyToClipboard Dialog Drawer EditableCell EmptyState ExpandToggle ExpandableSection FieldMessage FileTokenGroup FilterChips Link List MenuCore Picker Popover ResourceTable SegmentedControl SplitPanel StatusIndicator TablePreferences Token TreeBody" data-uses="" href="../foundations/icon.md" aria-label="Icon, public component, implemented"><rect class="cg-box" x="16" y="186" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="197" r="4"/><text class="cg-name" x="62" y="215"><tspan x="62">Icon</tspan></text></a></g></svg>
</div>
<figcaption>ExpandableSection, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Header](../foundations/header.md), [Icon](../foundations/icon.md).
<!-- hielo:graph end -->

Live example: the playground page `#/details` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ExpandableSection } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `header` | `string` | The header's text. |
| `ariaLabel` | `string` | Accessible name for the disclosure button. Defaults to the header text. |
| `expanded` | `boolean` | Whether the content is shown; bindable, `false` by default. |
| `level` | `1`–`6` | The header's heading level; 3 by default. |
| `headerCounter` | `Snippet` | Text count after the disclosure button, inside the heading. |
| `headerInfo` | `Snippet` | Info link or control beside the heading. |
| `headerSecondaryContent` | `Snippet` | Supplemental content beside the heading, after the info region when present. |
| `headerDescription` | `Snippet` | Text or phrasing content beneath the heading, outside the button, shown while the section is collapsed. It is the button's accessible description. |
| `headerActions` | `Snippet` | Controls at the header's inline end, outside the heading and button; they wrap beneath the heading and description when the row is too narrow. Using one never shows or hides the content. |
| `children` | `Snippet` | The content. |
| `class` | `string` | A class added to the root. |

## Example

The Notes disclosure includes the selected station in its accessible name. The visible heading still reads Notes.

```svelte
<ExpandableSection header={notes} ariaLabel={`${notes} (${selected.name})`}>
```

A section with a live count and independent header controls:

```svelte
<ExpandableSection header={copy('rules', 'Retention rules')}>
  {#snippet headerCounter()}({ruleCount}){/snippet}
  {#snippet headerInfo()}
    <Button aria-pressed={showRuleInfo} onclick={() => (showRuleInfo = !showRuleInfo)}>
      {copy('learn', 'Learn more')}
    </Button>
  {/snippet}
  {#snippet headerSecondaryContent()}
    <Button onclick={() => (ruleCount = 0)}>{copy('resetRules', 'Reset')}</Button>
  {/snippet}
  {#snippet headerDescription()}
    {copy('rulesDescription', 'Older readings are deleted by these rules.')}
    {#if showRuleInfo}
      {copy('rulesInfo', 'These rules apply to all stations.')}
    {/if}
  {/snippet}
  {#snippet headerActions()}
    <Button onclick={() => (ruleCount += 1)}>{copy('addRule', 'Add rule')}</Button>
  {/snippet}
```

The complete example is `project/apps/playground/src/details/DetailsExample.svelte`.

## Layout and padding

Use an inline disclosure for optional information within an existing layout. To give the whole section a shared inset, place it in a [Container](../foundations/container.md). Give the group its own [Header](../foundations/header.md) if it needs a title that stays visible, and set the disclosure's heading level to fit beneath that title.

To inset just the revealed body, put Container inside the disclosure. The retention rules example keeps the heading and actions at the surrounding layout's edges and insets the list and field when expanded.

```svelte
    <Container data-testid="rules-body-container">
      <ul class="details-list">
        {#each Array.from({ length: ruleCount }, (_, index) => index + 1) as number (number)}<li>
            {copy('rule', 'Rule {number}').replace('{number}', String(number))}
          </li>{/each}
      </ul>
      <label>{copy('ruleName', 'Rule name')} <input /></label>
    </Container>
```

Use `contentPadding="none"` on that Container to bring its single content region to the edges. The disclosure still supplies its normal space above and below the revealed content.

Keep controls that must work while collapsed in the disclosure's header snippets or beside the section. Keep content that should hide together inside the disclosure's children so the disclosure can retain its state and remove hidden controls from the tab order.

## Keyboard

| Key | Action |
|---|---|
| Enter or Space | On the header, shows or hides the content. |
| Tab | From the disclosure, moves through controls in the info region, secondary content, description and actions in that order. The body participates while expanded. |

## Accessibility

- The WAI-ARIA disclosure pattern: a button inside a heading, with `aria-expanded` and `aria-controls` naming the content.
- The button takes its accessible name from the header text by default. If you supply `ariaLabel`, include the visible header text in the name so people can still use that text with voice control. The counter contributes to the heading. A header description is the button's accessible description. The info region, secondary content and actions can contain independent controls.
- Hidden content stays in the page with the `hidden` attribute, so what the user typed in it survives hiding and showing.
