<script module lang="ts">
  export const englishLabels = {
    readingState: 'Reading state',
    thawBeforeUse: 'Thaw deep-frozen samples before analysis.',
    gotIt: 'Got it',
    nextToPopover: 'Next to the popover',
    open: 'Open:',
    readingNote: 'Reading note',
    stateMayChange: 'The reading state can change after collection.',
  };
</script>

<script lang="ts">
  import { CopyToClipboard, Popover, SpaceBetween } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  let open = $state(false);
</script>

<SpaceBetween direction="horizontal" align="center" class="row">
  <Popover bind:open triggerText={copy.readingState} header={copy.readingState}>
    <p>{copy.thawBeforeUse}</p>
    <button type="button" class="plain" onclick={() => (open = false)}>{copy.gotIt}</button>
  </Popover>
  <button type="button" class="plain">{copy.nextToPopover}</button>
</SpaceBetween>
<p>{copy.open} <span data-testid="popover-open">{open}</span></p>

<Popover triggerText={copy.readingNote} header={copy.readingNote} dismissButton={false}>
  <p>{copy.stateMayChange}</p>
</Popover>

<div class="mounting-example">
  <div class="clipping-host" data-testid="wrapping-popover">
    <Popover triggerText={copy.thawBeforeUse} header={copy.readingState} placement="block-end">
      <p>{copy.stateMayChange}</p>
      <CopyToClipboard text="north-ridge.csv" />
    </Popover>
  </div>
  <div class="stacking-sibling" data-testid="popover-stacking-sibling" aria-hidden="true"></div>
</div>

<style>
  .mounting-example {
    isolation: isolate;
    inline-size: min(100%, 22rem);
  }

  .clipping-host {
    position: relative;
    z-index: 0;
    overflow: hidden;
    transform: translate(0);
  }

  .stacking-sibling {
    position: relative;
    z-index: 1;
    block-size: 10rem;
    background: var(--hielo-color-surface-raised);
    border: 1px solid var(--hielo-color-border);
  }
</style>
