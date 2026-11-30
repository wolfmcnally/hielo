<script lang="ts">
  import Spinner from '../src/lib/primitives/Spinner.svelte';

  let element = $state<SVGSVGElement>();
  let events = $state(0);
</script>

<div style="color: rgb(12, 34, 56); font-size: 16px">
  <Spinner ariaLabel="Loading default" id="default-spinner" />
  <Spinner
    ariaLabel="  Loading records  "
    id="muted-spinner"
    data-probe="muted"
    class="authored"
    size="large"
    tone="muted"
    bind:element
    onpointerenter={() => events++}
  />
  <Spinner tone="on-accent" data-probe="accent" />
  <span data-probe="neutral-reference" style="color: var(--hielo-color-status-neutral)">
    Neutral
  </span>
</div>
<output>{element?.id ?? ''} {events}</output>
