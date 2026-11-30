# Header

A heading at the level the caller chooses, with an optional description beneath it and optional actions beside it. The actions wrap beneath the heading when the row is too narrow. A sticky Header stays in view while the rest of its scrolling column passes beneath it.

<!-- hielo:component Header -->

<!-- hielo:graph begin one-hop Header -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Header">
<div class="cg-viewport" aria-label="Header: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 342" width="736" height="342" role="group" aria-label="Header: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Header-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="353">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ItemCard" data-to="Header" d="M149,177.8 L226.8,228" marker-end="url(#cg-arrow-one-hop-Header-wide)"/><path class="cg-edge" data-from="Drawer" data-to="Header" d="M282.5,90 L276.2,228" marker-end="url(#cg-arrow-one-hop-Header-wide)"/><path class="cg-edge" data-from="ExpandableSection" data-to="Header" d="M616.9,90 L580.7,152.2 C565.5,178.3 543.9,194.7 515.9,201.4 L359.8,238.7" marker-end="url(#cg-arrow-one-hop-Header-wide)"/><path class="cg-edge" data-from="SplitPanel" data-to="Header" d="M408.9,180 L327.4,228" marker-end="url(#cg-arrow-one-hop-Header-wide)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Drawer" data-users="" data-uses="Button Header Icon" href="../navigation/drawer.md" aria-label="Drawer, public component, implemented"><rect class="cg-box" x="198.9" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="210.9" cy="39" r="4"/><text class="cg-name" x="283.9" y="57"><tspan x="283.9">Drawer</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ExpandableSection" data-users="" data-uses="Header Icon" href="../navigation/expandable_section.md" aria-label="ExpandableSection, public component, implemented"><rect class="cg-box" x="550" y="28" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="562" cy="39" r="4"/><text class="cg-name" x="635" y="57"><tspan x="635">Expandable</tspan><tspan x="635" dy="20">Section</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ItemCard" data-users="Cards" data-uses="Header SelectionControl" href="../cards/item_card.md" aria-label="ItemCard, public component, implemented"><rect class="cg-box" x="16" y="115.8" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="126.8" r="4"/><text class="cg-name" x="101" y="144.8"><tspan x="101">ItemCard</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="SplitPanel" data-users="" data-uses="Button Header Icon" href="../navigation/split_panel.md" aria-label="SplitPanel, public component, implemented"><rect class="cg-box" x="376.5" y="118" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="388.5" cy="129" r="4"/><text class="cg-name" x="461.5" y="147"><tspan x="461.5">SplitPanel</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" role="img" aria-label="This component: Header, public component, implemented"><rect class="cg-box" x="189.8" y="228" width="170" height="62" rx="10"/><circle class="cg-glyph" cx="201.8" cy="239" r="4"/><text class="cg-name" x="274.8" y="257"><tspan x="274.8">Header</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 488" width="272" height="488" role="group" aria-label="Header: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Header-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by</text><text class="cg-heading" x="0" y="498.7">Uses: none</text><g class="cg-edges"><path class="cg-edge" data-from="ItemCard" data-to="Header" d="M96.1,305.7 L135.9,353.7" marker-end="url(#cg-arrow-one-hop-Header-narrow)"/><path class="cg-edge" data-from="Drawer" data-to="Header" d="M85.7,150.1 C113.5,202.3 133.7,252.9 146.2,302 L159.5,353.7" marker-end="url(#cg-arrow-one-hop-Header-narrow)"/><path class="cg-edge" data-from="ExpandableSection" data-to="Header" d="M186.8,110 C161.9,157.4 149.5,195.6 149.5,224.6 C149.5,254.6 154,297.7 163,353.7" marker-end="url(#cg-arrow-one-hop-Header-narrow)"/><path class="cg-edge" data-from="SplitPanel" data-to="Header" d="M200.4,265.6 L179.6,353.7" marker-end="url(#cg-arrow-one-hop-Header-narrow)"/></g><g class="cg-nodes"><a class="cg-node cg-public cg-implemented" data-name="Drawer" data-users="" data-uses="Button Header Icon" href="../navigation/drawer.md" aria-label="Drawer, public component, implemented"><rect class="cg-box" x="16.4" y="68.1" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28.4" cy="79.1" r="4"/><text class="cg-name" x="62.4" y="97.1"><tspan x="62.4">Drawer</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ExpandableSection" data-users="" data-uses="Header Icon" href="../navigation/expandable_section.md" aria-label="ExpandableSection, public component, implemented"><rect class="cg-box" x="164" y="28" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="39" r="4"/><text class="cg-name" x="210" y="57"><tspan x="210">Expand-</tspan><tspan x="210" dy="20">able</tspan><tspan x="210" dy="20">Section</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="ItemCard" data-users="Cards" data-uses="Header SelectionControl" href="../cards/item_card.md" aria-label="ItemCard, public component, implemented"><rect class="cg-box" x="16" y="223.7" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="28" cy="234.7" r="4"/><text class="cg-name" x="62" y="252.7"><tspan x="62">ItemCard</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="SplitPanel" data-users="" data-uses="Button Header Icon" href="../navigation/split_panel.md" aria-label="SplitPanel, public component, implemented"><rect class="cg-box" x="164" y="183.6" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="176" cy="194.6" r="4"/><text class="cg-name" x="210" y="212.6"><tspan x="210">SplitPanel</tspan></text></a><g class="cg-node cg-public cg-implemented cg-centre" data-name="Header" data-users="Drawer ExpandableSection ItemCard SplitPanel" data-uses="" role="img" aria-label="This component: Header, public component, implemented"><rect class="cg-box" x="124" y="353.7" width="92" height="82" rx="10"/><circle class="cg-glyph" cx="136" cy="364.7" r="4"/><text class="cg-name" x="170" y="382.7"><tspan x="170">Header</tspan></text></g></g></svg>
</div>
<figcaption>Header, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: [Drawer](../navigation/drawer.md), [ExpandableSection](../navigation/expandable_section.md), [ItemCard](../cards/item_card.md), [SplitPanel](../navigation/split_panel.md).
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/layout-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Header, type HeaderProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `level` | `1 \| 2 \| 3 \| 4 \| 5 \| 6` | The heading's level, `h1` to `h6`; 2 by default. Any other value throws. |
| `fontSize` | `1 \| 2 \| 3` | A font-size step for the heading, `--hielo-font-size-1` to `--hielo-font-size-3`, in `--hielo-font-weight-strong`. It changes only the look: the tag still follows `level`. Absent by default, leaving the heading's typography to the page. Any other value throws. |
| `sticky` | boolean | Keep the Header at the block start of its nearest scrollport while the rest of its column scrolls beneath it; false by default. See [Sticky](#sticky). |
| `stickyOffset` | string | A CSS length or percentage, such as `3rem` or `calc(…)`, between the scrollport's block start and a sticky Header; 0 by default. Ignored unless `sticky`. A value that is empty, is not a length or percentage, has unbalanced parentheses, or contains `;`, `{`, `}`, `[`, `]`, `!`, `'`, `"`, `\` or `/*`, gives 0. |
| `headingId` | string | The heading element's own `id`, for a caller's `aria-labelledby`. |
| `children` | snippet | The heading's text. |
| `counter` | snippet | Optional text count after the title, included in the heading’s accessible name. |
| `info` | snippet | An optional link or control beside the title, outside the heading. |
| `secondaryContent` | snippet | Optional supplemental content beside the title, after the info control when present. Stays outside the heading’s accessible name. |
| `description` | snippet | Text beneath the heading; absent by default. |
| `actions` | snippet | Controls beside the heading, such as buttons; absent by default. |

Every other attribute, an `id` included, goes on the root element, not the heading.

## Counts for filtered and remote collections

Give each count a label that explains what it measures. For an ordinary remote collection, `collection.counts.totalCount` is the source's declared total for the collection, and `collection.counts.matchingCount` is the source's count for the active search and filters, across all pages. A source can omit either count. Show an unavailable count as unknown or omit its label, and display a reported zero as zero. After a query change, wait for counts for the new scope. The controller can retain earlier rows while the request is pending.

For the number of records held by the consumer, read `collection.loadedRecords().length`. A paged flat list can use that number as its loaded page count. In a tree, this method also includes loaded child listings, so use the rendered rows if the label means ‘shown’. For local filtering, `matchingCount` counts matches across the collection, including matches at depth and excluding rows present only as context. For provider-grouped data, `matchingGroupCount` measures groups.

The remote objects playground at `/?header-counts#/table/remote` puts the declared total and match count in the [`counter`](#props) snippet, which is read as part of the heading. It puts the loaded count in the description. With default preferences, the source reports 120 total and 120 matches while the first page loads 20 records. Choose **Custom filter** to see 120 total, 48 matching and 20 loaded. Page 3 of that result loads eight records while the reported counts stay the same. Uncheck **Report counts** to see both reported counts marked unknown while the loaded count continues to reflect the page.

The count sources fit in two derived values in the remote example:

```svelte
  const remoteCounts = $derived(remote?.collection.counts);
  const loadedCount = $derived(remote?.collection.loadedRecords().length ?? 0);
```

Use an explicit `undefined` check before formatting either reported count so that zero stays visible.

## Layout

The heading row and description stack with spacing step 2. Info and secondary content appear beside the title and wrap when the row is too narrow. The actions sit at the inline end, spaced by step 2, and wrap beneath the title group, with step 3 between them, when the row is too narrow. Heading and description margins are reset so the spacing is the component's; their typography is the page's unless `fontSize` sizes the heading.

## Sticky

`sticky` uses the browser's own sticky positioning, with no script. The Header stays `stickyOffset` below the block start of its scrollport. That is its nearest ancestor scroll container, or the viewport when it has none. An ancestor whose computed `overflow` is `auto`, `scroll` or `hidden` is a scroll container; one with `clip` is not. Its background is the page background (`--hielo-color-background`) so the content passing beneath it does not show through; give it a `class` with another background when it sits on a surface. While pinned, the title appears smaller in browsers that support CSS scroll-state queries. The heading keeps its level and its space in the layout. The description, accessories and actions keep their normal size.

The browser's sticky rules decide where it can stick:

- It stays inside its containing block, its parent, whatever the scrollport. Put it directly in the scrolling column, followed by the content that passes beneath it. Inside a region that ends where the Header ends, such as ContentLayout's or Container's header region, it has no room to stick.
- An `auto`, `scroll` or `hidden` ancestor between the Header and the element you mean to scroll becomes its scrollport. If that ancestor does not itself scroll, the Header never sticks.
- Each sticky Header measures its own offset, so a Header nested in another sticky Header's scrolling column does not inherit that Header's offset.
- Other sticky elements sharing the same scrollport do not know about the Header, for example a [Cards](../cards/overview.md) toolbar or a [ResourceTable](../table/sticky_and_groups.md) head. Set their `stickyHeaderOffset` to clear the Header plus its `stickyOffset`, and keep the stacking consistent: the Header uses `z-index: 2`, as the Cards toolbar does. With the real sticky elements in place, move keyboard focus forwards and backwards through the content and check that nothing lands beneath them.

The heading's look does not change while it is stuck.

## Example

Excerpts of the playground example, checked against it by the test suite. A page heading with a description and two actions:

```svelte
<Header level={4} headingId="foundations-title" class="station-header-surface">
  {copy('stationSettings', 'Station settings')}
  {#snippet description()}{copy(
      'stationAccess',
      'Readings and access for harbour-station',
    )}{/snippet}
  {#snippet actions()}<Button>{copy('edit', 'Edit')}</Button><Button>
      {copy('delete', 'Delete')}
    </Button>{/snippet}
</Header>
```

On the stylesheet path:

```svelte
<div class="hielo-header station-header-surface">
  <div class="hielo-header__title-group">
    <h4 id="foundations-title-classes" class="hielo-header__heading">
      {copy('stationSettings', 'Station settings')}
    </h4>
    <p class="hielo-header__description">
      {copy('stationAccess', 'Readings and access for harbour-station')}
    </p>
  </div>
  <div class="hielo-header__actions">
    <Button>{copy('edit', 'Edit')}</Button><Button>{copy('delete', 'Delete')}</Button>
  </div>
</div>
```

A level-5 heading, one below the page header it follows, sized with the largest step:

```svelte
{#snippet header()}<Header level={4}>{copy('usage', 'Usage by station')}</Header>{/snippet}
{#snippet secondaryHeader()}
  <Header level={5} fontSize={3} data-testid="foundations-heading-size">
    {copy('monthly', 'Monthly totals')}
  </Header>
{/snippet}
<p>26</p>
```

The activity panel leaves space above its Header. Scroll the panel to see its title get smaller at the pin position, `calc(0.25rem + 4px)` (8px) from the top by default. The offset field and the checkbox change the sticky behavior live:

```svelte
<div
  class="scrollport activity-scrollport"
  role="region"
  aria-labelledby="foundations-activity"
  tabindex="0"
  data-testid="foundations-sticky"
>
  <Header
    level={4}
    headingId="foundations-activity"
    sticky={stickyActivity}
    stickyOffset={activityOffset}
    data-testid="foundations-activity-header"
  >
```

The complete example is `project/apps/playground/src/primitives/LayoutFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then write the structure above with any heading element:

| Class | Element |
|---|---|
| `hielo-header` | The root: the title group and the actions. |
| `hielo-header__title-group` | The heading and its description. |
| `hielo-header--sticky` | On the root, for a sticky Header at the scrollport's block start. Set `inset-block-start` on the root for an offset. The title gets the same pinned treatment. |
| `hielo-header__heading` | The `h1`…`h6`. Add `hielo-box--font-size-N hielo-box--font-weight-strong`, as [Box](box.md) does, for the `fontSize` step. |
| `hielo-header__description` | The description `p`. |
| `hielo-header__actions` | The actions, after the title group. |

## Accessibility

- Choose `level` from the page's outline: one below the heading of the region the Header sits in. Header never picks a level for you.
- `fontSize` never changes the outline: size a heading for the design and keep `level` for its place in the page.
- The root is a neutral `div`, so a Header never becomes a page banner.
- Use text for the counter and controls in the info or actions snippets. The description and controls stay outside the heading’s accessible name. An info control comes before the description and actions in reading order, and before actions in focus order, even when they wrap.
- A sticky Header covers whatever scrolls beneath it, including a focused control (WCAG 2.4.11, Focus Not Obscured). Give the scrollport clearance for the Header's height plus its offset, for example `scroll-padding-block-start` on the scrolling element, so the browser scrolls focused content clear of it.
- On a short viewport or with enlarged text, a sticky Header can take much of the visible height. Drop `sticky` there, for example from a `matchMedia('(max-height: 30rem)')` check, so the Header scrolls with the page.
- To name a region by its heading, give the Header a `headingId` and the region `aria-labelledby` with the same value.
