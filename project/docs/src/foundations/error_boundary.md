# ErrorBoundary

Contains a failure of whatever it wraps: the content is replaced by a fallback and the rest of the page keeps working.

<!-- hielo:component ErrorBoundary -->

<!-- hielo:graph begin one-hop ErrorBoundary -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="ErrorBoundary">
<div class="cg-viewport" aria-label="ErrorBoundary: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 192" width="736" height="192" role="group" aria-label="ErrorBoundary: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ErrorBoundary-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ErrorBoundary" data-to="ErrorState" d="M368,70 L368,146" marker-end="url(#cg-arrow-one-hop-ErrorBoundary-wide)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ErrorBoundary" data-users="" data-uses="ErrorState" role="img" aria-label="This component: ErrorBoundary, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">ErrorBoundary</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="ErrorState" data-users="Cards ErrorBoundary ResourceTable TreeBody" data-uses="Button StateLayout StatusIndicator" href="error_state.md" aria-label="ErrorState, public component, implemented"><rect class="cg-box" x="283" y="146" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="157" r="4"/><text class="cg-name" x="368" y="175"><tspan x="368">ErrorState</tspan></text></a></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 232" width="272" height="232" role="group" aria-label="ErrorBoundary: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-ErrorBoundary-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses</text><g class="cg-edges"><path class="cg-edge" data-from="ErrorBoundary" data-to="ErrorState" d="M120.2,90 L151.8,166" marker-end="url(#cg-arrow-one-hop-ErrorBoundary-narrow)"/></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="ErrorBoundary" data-users="" data-uses="ErrorState" role="img" aria-label="This component: ErrorBoundary, public component, implemented"><rect class="cg-box" x="61.4" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="73.4" cy="39" r="4"/><text class="cg-name" x="107.4" y="57"><tspan x="107.4">Error</tspan><tspan x="107.4" dy="20">Boundary</tspan></text></g><a class="cg-node cg-public cg-implemented" data-name="ErrorState" data-users="Cards ErrorBoundary ResourceTable TreeBody" data-uses="Button StateLayout StatusIndicator" href="error_state.md" aria-label="ErrorState, public component, implemented"><rect class="cg-box" x="118.6" y="166" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="130.6" cy="177" r="4"/><text class="cg-name" x="164.6" y="195"><tspan x="164.6">ErrorState</tspan></text></a></g></svg>
</div>
<figcaption>ErrorBoundary, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: [ErrorState](error_state.md).
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/feedback` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { ErrorBoundary } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `children` | snippet | The content to contain. |
| `fallback` | `Snippet<[error: unknown, reset: () => void]>` | Replaces the default fallback, an [error state](state_views.md) with a **Retry** button. `reset` renders the content again. |
| `onError` | `(error: unknown, boundaryId?: string) => void` | Runs in the browser when this boundary catches an error. |
| `boundaryId` | `string` | Optional identifier passed as the second argument to this boundary's `onError` callback. |
| `suppressNested` | `boolean` | Bypasses descendant boundaries that opt in with `suppressible`. Defaults to false. |
| `suppressible` | `boolean` | Lets the nearest active Hielo boundary bypass this boundary when it sets `suppressNested`. Defaults to false. |

A bypassed boundary renders its children directly. The boundary that catches the failure reports its own identifier and supplies its own fallback and reset. An active boundary chooses the policy for its own descendants.

No Hielo control uses ErrorBoundary; the application places it around the parts it wants to contain.

## Example

Excerpts of the playground example, checked against it by the test suite:

```svelte
<ErrorBoundary
  boundaryId="chart-group"
  suppressNested={reportChartGroup}
  onError={(error, id) => recordChartFailure('group', error, id)}
>
  {#snippet fallback(error, reset)}
    <div data-testid="chart-group-fallback">
      {#if error instanceof Error}<p>{error.message}</p>{/if}
      <Button onclick={reset}>{copy('retry', 'Retry')}</Button>
    </div>
  {/snippet}
  <ErrorBoundary
    boundaryId="temperature-chart"
    suppressible
    onError={(error, id) => recordChartFailure('chart', error, id)}
  >
    <p data-testid="usage-chart">
      {copy('chart', 'Temperature chart:')}
      {broken ? fail() : '−4 °C'}
    </p>
  </ErrorBoundary>
</ErrorBoundary>
```

The complete example is `project/apps/playground/src/primitives/FeedbackExample.svelte`.

## What it catches

ErrorBoundary is Svelte's `<svelte:boundary>`, so it has the same reach:

- In the browser, it catches errors thrown while its content renders or updates and in its effects. Errors in event handlers and in code that runs later, such as a timer or a promise callback, are not caught.
- On the server, an error fails the whole render unless the host passes `transformError` to Svelte's `render`. With it, the fallback renders in place of the content, beside its siblings, and the transformed value (which must be safe to publish and serializable) is embedded for hydration. Retry does nothing in server markup; it works once the page hydrates. `onError` runs only in the browser, including when a page hydrates a boundary that failed on the server.

## Keyboard

The default fallback's **Retry** button takes Tab and Enter or Space.

## Accessibility

- The default fallback is an error state: a status named **Error** with its message. It does not announce itself; announce a failure that matters through an [announcer](live_region.md).
