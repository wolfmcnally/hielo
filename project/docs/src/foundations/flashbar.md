# Flashbar

Page-level notifications stacked in the order the application gives them, each with a severity, optional action, details and dismissal.

<!-- hielo:component Flashbar -->

<!-- hielo:graph begin one-hop Flashbar -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="Flashbar">
<div class="cg-viewport" aria-label="Flashbar: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 193" width="736" height="193" role="group" aria-label="Flashbar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Flashbar-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Flashbar" data-to="Alert" d="M318.6,70 L149.1,146" marker-end="url(#cg-arrow-one-hop-Flashbar-wide)"/><path class="cg-edge" data-from="Flashbar" data-to="Button" d="M412.3,70 L581.5,146" marker-end="url(#cg-arrow-one-hop-Flashbar-wide)"/><path class="cg-edge" data-from="Flashbar" data-to="LiveRegion" d="M365.5,70 L365.3,147" marker-end="url(#cg-arrow-one-hop-Flashbar-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" role="img" aria-label="This component: Flashbar, public component, implemented"><rect class="cg-box" x="280.5" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="292.5" cy="39" r="4"/><text class="cg-name" x="365.5" y="57"><tspan x="365.5">Flashbar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Alert" data-users="Flashbar" data-uses="Button Icon Spinner" href="alert.md" aria-label="Alert, public component, implemented"><rect class="cg-box" x="17.2" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="29.2" cy="157" r="4"/><text class="cg-name" x="102.2" y="175"><tspan x="102.2">Alert</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="543.3" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="555.3" cy="157" r="4"/><text class="cg-name" x="628.3" y="175"><tspan x="628.3">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="280.3" y="147" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="292.3" cy="158" r="4"/><text class="cg-name" x="365.3" y="176"><tspan x="365.3">LiveRegion</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 343" width="272" height="343" role="group" aria-label="Flashbar: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-Flashbar-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="Flashbar" data-to="Alert" d="M152.5,90 L193.4,166" marker-end="url(#cg-arrow-one-hop-Flashbar-narrow)"/><path class="cg-edge" data-from="Flashbar" data-to="Button" d="M119.3,90 L78.6,166" marker-end="url(#cg-arrow-one-hop-Flashbar-narrow)"/><path class="cg-edge" data-from="Flashbar" data-to="LiveRegion" d="M135.9,90 L135.5,276.5" marker-end="url(#cg-arrow-one-hop-Flashbar-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="Flashbar" data-users="" data-uses="Alert Button LiveRegion" role="img" aria-label="This component: Flashbar, public component, implemented"><rect class="cg-box" x="89.9" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="101.9" cy="39" r="4"/><text class="cg-name" x="135.9" y="57"><tspan x="135.9">Flashbar</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="Alert" data-users="Flashbar" data-uses="Button Icon Spinner" href="alert.md" aria-label="Alert, public component, implemented"><rect class="cg-box" x="164" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="176" cy="177" r="4"/><text class="cg-name" x="210" y="195"><tspan x="210">Alert</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="Button" data-users="Alert Autosuggest BreadcrumbGroup ButtonGroup CalendarGrid Cards ChoiceStatus CollectionEmptyState CopyToClipboard DatePicker DateRangePicker Dialog Drawer EditableCell ErrorState FilterChips FilterToken Flashbar Input List MenuCore MoveDialog Multiselect Pagination Popover ResourceTable SplitPanel TablePreferences TextFilter ToggleButton Token TreeBody" data-uses="Spinner" href="button.md" aria-label="Button, public component, implemented"><rect class="cg-box" x="16" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="28" cy="177" r="4"/><text class="cg-name" x="62" y="195"><tspan x="62">Button</tspan></text></a><a class="cg-node cg-public cg-implemented" data-name="LiveRegion" data-users="Cards ChoiceResultCount CopyToClipboard Flashbar List Pagination PropertyFilter ResourceTable TablePreferences TreeBody" data-uses="" href="live_region.md" aria-label="LiveRegion, public component, implemented"><rect class="cg-box" x="89.5" y="276.5" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="101.5" cy="287.5" r="4"/><text class="cg-name" x="135.5" y="305.5"><tspan x="135.5">Live</tspan><tspan x="135.5" dy="20">Region</tspan></text></a></g></svg>
</div>
<figcaption>Flashbar, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [Alert](alert.md), [Button](button.md), [LiveRegion](live_region.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { Flashbar, type FlashbarItem } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `items` | `readonly FlashbarItem[]` | The notifications, top first. The application owns the list: it adds items and removes them in `onDismiss`. |
| `collapsible` | `boolean` | Adds a stack disclosure when more than one notice is present. Defaults to `false`. |
| `ariaLabel` | `string` | The region's name; the catalogue's `feedback.notifications` by default. |
| `class` | `string` | A class added to the region. |

A `FlashbarItem` has:

| Field | Type | Meaning |
|---|---|---|
| `id` | `string` | Unique among the items; a notification is announced once per id. |
| `type` | `'success' \| 'error' \| 'warning' \| 'info' \| 'in-progress'` | The severity; `'info'` by default. `'in-progress'` shows a spinner. |
| `header`, `content` | `string` | The message, as text so it can be announced exactly. |
| `details` | `string` | Longer text behind a collapsed **Details** disclosure. |
| `action` | `{ label: string; onClick: () => void }` | A button beside the message. |
| `onDismiss` | `() => void` | Shows the dismiss button; remove the item here. |

Render the flashbar from the start, even with no items, so its live regions exist before the first notification arrives.

Use `collapsible` when notices can accumulate above other controls. The stack starts expanded. **Show fewer** leaves the first notice in application order visible, and **Show N more** reveals the rest with their details where the user left them. New notices still announce while the stack is collapsed.

## Presentation

Pass a caller class to size or position the whole region. Set public [theme tokens](theming.md) on that class to change the palette within the stack. Choose colors for each supported theme and let the browser use the system palette in forced colors. Keep each notice's `type` tied to what happened so the icon, its accessible name, and its announcement still convey the right severity.

## Example

Excerpts of the playground example, checked against it by the test suite. A notification the application adds and removes:

```svelte
  const items = $derived<FlashbarItem[]>(
    notices.map((notice) => {
      const { type, header, content } = definitions[notice.kind];
      const dismiss = () => (notices = notices.filter(({ id }) => id !== notice.id));
      return {
        id: notice.id,
        type,
        header: 'number' in notice ? header.replace('{number}', String(notice.number)) : header,
        content,
        onDismiss: dismiss,
        ...(notice.kind === 'error'
          ? {
              details: copy('stationDenied', 'The station is not authorized to submit readings.'),
              action: { label: copy('retry', 'Retry'), onClick: dismiss },
            }
          : {}),
      };
    }),
  );
```

```svelte
<Flashbar {items} collapsible class="storm-notifications" />
```

The caller caps the stack width and gives errors a local color in light and dark themes. The Svelte stylesheet uses `:global()` because the class is applied inside the child component.

```css
  :global(.storm-notifications) {
    max-inline-size: 48rem;
  }

  @media (forced-colors: none) {
    :global(.storm-notifications) {
      --hielo-color-status-error: #941e55;
    }

    :global([data-hielo-theme='dark'] .storm-notifications) {
      --hielo-color-status-error: #ff9bc4;
    }
  }
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the stack disclosure when present, then through the visible notifications' details, action and dismiss buttons. |
| Enter or Space | On **Details**, expands or collapses them; on a button, presses it. |

When a focused notification is removed or hidden, focus moves to the visible notification now in its place, the visible one before it, the stack disclosure, or the flashbar itself. Focus the application moved elsewhere stays where it is.

## Accessibility

- The flashbar is a region named **Notifications** holding a list (with an explicit list role, which Safari otherwise drops from an unmarked list); each notification's icon is named with its severity, so colour is never the only signal.
- A notification added after the first render is announced once: an error assertively, every other severity politely, as "Severity: header. content". Notifications present at the first render are page content and are not announced, and reordering announces nothing. Arrivals close together are announced together, and a steady stream of them is announced in batches rather than held back until it stops.
- Details use a native disclosure, collapsed at first.
