# ProgressBar

How far an operation has got, as a labelled bar with its percentage; once it finishes, its outcome.

<!-- hielo:component ProgressBar -->

<!-- hielo:graph begin one-hop ProgressBar -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ProgressBar">
<div class="cg-viewport" aria-label="ProgressBar: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="ProgressBar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ProgressBar-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ProgressBar" data-to="StatusIndicator" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-ProgressBar-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ProgressBar" data-users="" data-uses="StatusIndicator" role="img" aria-label="This component: ProgressBar, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ProgressBar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="StatusIndicator" data-users="Cards CopyToClipboard ErrorState LoadingState ProgressBar ResourceTable TreeBody" data-uses="Icon Spinner" href="status_indicator.md" aria-label="StatusIndicator, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">StatusIndicator</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="ProgressBar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ProgressBar-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ProgressBar" data-to="StatusIndicator" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-ProgressBar-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ProgressBar" data-users="" data-uses="StatusIndicator" role="img" aria-label="This component: ProgressBar, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">Progress</tspan><tspan x="107.4" dy="20">Bar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="StatusIndicator" data-users="Cards CopyToClipboard ErrorState LoadingState ProgressBar ResourceTable TreeBody" data-uses="Icon Spinner" href="status_indicator.md" aria-label="StatusIndicator, public component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">Status</tspan><tspan x="164.6" dy="20">Indicator</tspan></text></a></g></svg>
</div>
<figcaption>ProgressBar, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [StatusIndicator](status_indicator.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ProgressBar } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `value` | `number` | Percent complete. Values below 0 or above 100 are clamped, and a value that is not a finite number shows as 0. |
| `label` | `string` | What is in progress; it stays visible once the operation finishes. |
| `ariaLabel` | `string` | Optional accessible name for the progress bar or finished result group. The visible label is the default. |
| `ariaLabelledby` | `string` | Optional space-separated IDs that name the progress bar or finished result group. Takes precedence over `ariaLabel`. |
| `describedBy` | `string` | Optional space-separated IDs added after the description and supplemental info during progress and after the result. |
| `description` | `string` | A secondary line under the label. |
| `additionalInfo` | snippet | Supplemental content below the bar or finished result. |
| `variant` | `'standalone' \| 'embedded' \| 'compact'` | `'standalone'` by default. Embedded inherits the host’s foreground. Compact reduces spacing beside the bar. Both emphasize the label. |
| `status` | `'in-progress' \| 'success' \| 'error'` | `'in-progress'` by default. A finished status replaces the bar with a status. |
| `resultText` | `string` | The outcome, shown after the severity's name ("Success: 8 samples frozen"); the severity's name alone by default. |
| `resultAction` | snippet | A follow-up control after the outcome, rendered only for success or error. |
| `class` | `string` | A class added to the progress bar. |

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
  <ProgressBar
    value={progress}
    label={copy('freezing', 'Freezing samples')}
    description={copy('progress', '3 of 8 samples')}
  />
  <ProgressBar
    value={100}
    status="success"
    label={copy('frozen', 'Freezing complete')}
    resultText={copy('samplesFrozen', '8 samples frozen')}
  />
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## Keyboard

The bar and outcome are noninteractive. When a result action is present, Tab reaches it in document order. Give the action an accessible name, such as “Retry import.” Use `type="button"` on a native action button that should not submit an enclosing form.

Use `embedded` inside an [Alert](alert.md) and `compact` in dense content such as [KeyValuePairs](../navigation/key_value_pairs.md). Both presentations keep the same accessible value, status text and result actions.

## Accessibility

- In progress, the bar is a `progressbar` named by its label (or `ariaLabelledby` / `ariaLabel`), described by its description, additional information and external `describedBy` targets when supplied, with its value from 0 to 100 and the percentage, in the locale's own pattern ("42.5%", "%42,5", "42,5 %"), as its value text.
- A finished bar is no longer a progressbar; its root becomes a `group` carrying the same accessible name and supplementary descriptions while its outcome is a status whose text names the severity.
- The progress bar does not announce. Announce that an operation finished through an [announcer](live_region.md).
- The bar's width animates only when reduced motion is not requested.
