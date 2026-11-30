# KeyValuePairs

Labelled values in columns, with an optional copy button for a text value, groups of pairs and an optional name for the whole grid.

<!-- hielo:component KeyValuePairs -->

<!-- hielo:graph begin one-hop KeyValuePairs -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="KeyValuePairs">
<div class="cg-viewport" aria-label="KeyValuePairs: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="KeyValuePairs: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-KeyValuePairs-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="KeyValuePairs" data-to="CopyToClipboard" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-KeyValuePairs-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="KeyValuePairs" data-users="" data-uses="CopyToClipboard" role="img" aria-label="This component: KeyValuePairs, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">KeyValuePairs</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" href="../foundations/copy_to_clipboard.md" aria-label="CopyToClipboard, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">CopyToClipboard</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="KeyValuePairs: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-KeyValuePairs-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="KeyValuePairs" data-to="CopyToClipboard" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-KeyValuePairs-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="KeyValuePairs" data-users="" data-uses="CopyToClipboard" role="img" aria-label="This component: KeyValuePairs, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">KeyValue</tspan><tspan x="107.4" dy="20">Pairs</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="CopyToClipboard" data-users="KeyValuePairs" data-uses="Button Icon LiveRegion StatusIndicator" href="../foundations/copy_to_clipboard.md" aria-label="CopyToClipboard, public component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">CopyTo</tspan><tspan x="164.6" dy="20">Clipboard</tspan></text></a></g></svg>
</div>
<figcaption>KeyValuePairs, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [CopyToClipboard](../foundations/copy_to_clipboard.md).
<!-- hielo:graph end -->

Live example: the playground page `#/details` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { KeyValuePairs, type KeyValuePair, type KeyValuePairGroup } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `items` | `readonly (KeyValuePair \| KeyValuePairGroup)[]` | Each pair's `label`, `value` (text or a snippet) and optional `copy` and `info`, or a group's own `items` (pairs) and optional `title`. |
| `columns` | `1 \| 2 \| 3 \| 4` | The most columns, as in [ColumnLayout](../foundations/column_layout.md); 2 by default. |
| `minColumnWidth` | `string` | Minimum width as a CSS length, such as `9rem`. Defaults to `--hielo-grid-column-min`. The layout can shrink to fit a region narrower than one column. A value that could end its style declaration is ignored, as for [Header](../foundations/header.md)'s `stickyOffset`. |
| `headingLevel` | `2 \| 3 \| 4 \| 5 \| 6` | Heading level for titled groups. Defaults to 3. |
| `ariaLabel` | `string` | Names the grid. |
| `ariaLabelledby` | `string` | Names the grid from the elements with these ids, such as a visible heading. A reference to an element with text takes precedence over `ariaLabel`, which then serves only as a fallback. |
| `class` | `string` | A class added to the grid. |

`copy` shows a [CopyToClipboard](../foundations/copy_to_clipboard.md) inline button beside a text value, named from the catalogue's `navigation.copyValue` ("Copy ARN"); it is ignored for a snippet value.

`info` is a Svelte snippet rendered beside the pair’s label. It works on individual pairs and pairs inside groups. Give any control in the snippet a clear accessible name that identifies its purpose, such as “About Station ID.”

A group fills one column cell, with its pairs stacked below the heading when it has a title. Omit the title for an untitled group. Empty or whitespace-only titles also omit the heading. Groups and individual pairs can share the grid.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
{#snippet stationIdInfo()}
  <Popover
    triggerText={copy('aboutStationId', 'About Station ID')}
    header={copy('stationId', 'Station ID')}
  >
    <p>{copy('stationIdPurpose', 'Use this ID to identify the station.')}</p>
  </Popover>
{/snippet}
```

The Station ID pair uses that snippet and still offers a copy button.

```svelte
      {
        label: copy('stationId', 'Station ID'),
        value: selected.stationId,
        copy: true,
        info: stationIdInfo,
      },
```

The Station tags example shows a plain pair, a titled group, and an untitled group.

```svelte
<Header level={3} headingId="station-tags-heading">{copy('stationTags', 'Station tags')}</Header>
<KeyValuePairs
  ariaLabelledby="station-tags-heading"
  ariaLabel={copy('tagList', 'Tag list')}
  headingLevel={4}
  minColumnWidth="9rem"
  items={[
    { label: copy('environment', 'Environment'), value: 'production', copy: true },
    {
      title: copy('ownership', 'Ownership'),
      items: [
        { label: copy('team', 'Team'), value: 'platform' },
        { label: copy('costCentre', 'Cost centre'), value: '4410', copy: true },
      ],
    },
    {
      items: [{ label: copy('retention', 'Retention'), value: '90 days', copy: true }],
    },
  ]}
/>
```

The complete example is `project/apps/playground/src/details/DetailsExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Enter or Space | On a copy button, copies the value. |
| Tab | Moves to focusable controls in `info` before controls in that pair’s value. |

## Accessibility

- Each label is a `dt` and its value is the following `dd`. The pair-only grid is one description list. In a mixed grid, each group and individual pair has its own description list.
- A titled group's native heading comes before its description list. Set `headingLevel` to fit the page's heading hierarchy.
- Providing `ariaLabel` or `ariaLabelledby` names the entire grid through its surrounding element with the `group` role.
- Each copy button is named after its label, so several are told apart.
