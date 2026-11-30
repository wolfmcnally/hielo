<script lang="ts">
  import { Button, Icon, Link, SpaceBetween, type Announcer } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.button');

  let { announcer }: { announcer: Announcer } = $props();
  let saves = $state(0);
  let submits = $state(0);
  let loading = $state(false);
  let frozen = $state(false);
  let intent = $state('none');
  let previews = $state(0);
  let step = $state(1);
  // A translated label carrying a line break, under a reset that preserves it.
  const brokenLabel = 'Export the selected\nreports as CSV';

  function save() {
    saves += 1;
    announcer.announce(
      saves === 1
        ? copy('savedOnce', 'Saved 1 time')
        : copy('savedCount', 'Saved {count} times').replace('{count}', String(saves)),
    );
  }
</script>

<SpaceBetween direction="horizontal" align="center" class="row">
  <Button variant="primary" onclick={save}>{copy('save', 'Save')}</Button>
  <Button onclick={() => (loading = !loading)}>
    {loading ? copy('stop', 'Stop loading') : copy('start', 'Start loading')}
  </Button>
  <Button {loading} onclick={save}>{copy('refresh', 'Refresh')}</Button>
  <Button disabled>{copy('archive', 'Archive')}</Button>
  <Button variant="icon" ariaLabel={copy('settings', 'Settings')} onclick={save}>
    {#snippet icon()}<Icon name="settings" />{/snippet}
  </Button>
</SpaceBetween>
<SpaceBetween direction="horizontal" align="center" class="row">
  <Button
    disabled={frozen}
    disabledReason={frozen ? copy('frozen', 'Deployments are frozen') : undefined}
    onclick={save}
  >
    {copy('deploy', 'Deploy')}
  </Button>
  <label>
    <input type="checkbox" bind:checked={frozen} />
    {copy('freeze', 'Freeze deployments')}
  </label>
</SpaceBetween>
<form
  class="row hielo-space-between hielo-space-between--horizontal hielo-space-between--align-center"
  onsubmit={(event) => {
    event.preventDefault();
    submits += 1;
  }}
>
  <label>{copy('name', 'Name')} <input name="name" /></label>
  <Button
    type="submit"
    disabled
    disabledReason={copy('duplicate', 'Enter a name that is not taken first')}
  >
    {copy('create', 'Create')}
  </Button>
</form>
<div class="narrow" data-testid="full-width-column">
  <Button fullWidth>Export the selected reports as CSV</Button>
  <Button fullWidth>Antidisestablishmentarianism</Button>
  <Button style="max-inline-size: 100%">Antidisestablishmentarianism</Button>
</div>
<div class="narrow" data-testid="no-wrap-column">
  <Button noWrap style="max-inline-size: 100%">Export the selected reports as CSV</Button>
  <Button fullWidth noWrap>Export the selected reports as CSV</Button>
  <Button noWrap style="white-space: pre-line">{brokenLabel}</Button>
  <div class="no-wrap-row">
    <Button noWrap>
      {#snippet icon()}<Icon name="copy" />{/snippet}
      Export the selected reports as CSV
    </Button>
  </div>
  <div class="no-wrap-grid">
    <Button fullWidth noWrap loading>Export the selected reports as CSV</Button>
  </div>
  <div class="no-wrap-row">
    <Button narrow noWrap>Export the selected reports as CSV</Button>
  </div>
  <Button style="max-inline-size: 100%">Export the selected reports as CSV</Button>
</div>
<form
  id="archive-form"
  onsubmit={(event) => {
    event.preventDefault();
    intent = String(new FormData(event.currentTarget, event.submitter).get('intent'));
  }}
  class="row hielo-space-between hielo-space-between--horizontal hielo-space-between--align-center"
>
  <Button onclick={() => (previews += 1)}>{copy('preview', 'Preview')}</Button>
</form>
<SpaceBetween direction="horizontal" align="center" class="row">
  <Button type="submit" form="archive-form" name="intent" value="archive">
    {copy('archiveSelected', 'Archive selected')}
  </Button>
  <Button
    type="submit"
    form="archive-form"
    name="intent"
    value="delete"
    disabled
    disabledReason={copy('deleteRestricted', 'Only owners can delete')}
  >
    {copy('deleteSelected', 'Delete selected')}
  </Button>
</SpaceBetween>
<div
  class="row hielo-space-between hielo-space-between--horizontal hielo-space-between--align-center"
  data-testid="narrow-row"
>
  <!-- The ends rely on Button's own guard: an aria-disabled button stays focusable, never acts. -->
  <Button aria-disabled={step === 1 ? 'true' : undefined} onclick={() => (step -= 1)}>
    {copy('back', 'Back')}
  </Button>
  {#each [1, 2, 3] as n (n)}
    <Button
      narrow
      ariaLabel={copy('stepNumber', 'Step {step}').replace('{step}', String(n))}
      aria-current={n === step ? 'step' : undefined}
      onclick={() => (step = n)}
    >
      {n}
    </Button>
  {/each}
  <Button aria-disabled={step === 3 ? 'true' : undefined} onclick={() => (step += 1)}>
    {copy('forward', 'Forward')}
  </Button>
  <Button data-testid="default-digit">1</Button>
  <span>{copy('step', 'Step')} <span data-testid="step">{step}</span></span>
</div>
<p data-testid="inline-button">
  {copy('reviewDraft', 'Review the draft, then')}
  <Button onclick={save}>{copy('publish', 'Publish')}</Button>
  {copy('ready', 'when it is ready.')}
</p>
<p>
  {copy('intent', 'Last intent:')} <span data-testid="intent">{intent}</span>. {copy(
    'previews',
    'Previews:',
  )}
  <span data-testid="previews">{previews}</span>.
</p>
<div class="narrow" data-hielo-density="compact" lang="en-US">
  <p>
    Report preview
    <Button variant="icon" ariaLabel="Refresh report preview" onclick={() => (previews += 1)}>
      {#snippet icon()}<Icon name="refresh" />{/snippet}
    </Button>
  </p>
  <p>
    See the <Link href="#/primitives/layout">responsive layout and spacing examples</Link>
    for ways to arrange actions.
  </p>
</div>
<p class="station-navigation" lang="en-US">
  <Link class="station-link" href="#/details">View weather stations</Link>
</p>
<p>
  {copy('saves', 'Saves:')} <span data-testid="saves">{saves}</span>. {copy(
    'submits',
    'Form submissions:',
  )}
  <span data-testid="submits">{submits}</span>.
</p>

<style>
  .station-navigation :global(.station-link) {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-block-size: var(--hielo-control-height);
    padding-inline: var(--hielo-space-5);
    border: 1px solid var(--hielo-color-accent);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-accent);
    color: var(--hielo-color-text-on-accent);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    font-weight: var(--hielo-font-weight-strong);
    line-height: var(--hielo-line-height);
    text-decoration: none;
  }

  .station-navigation :global(.station-link:hover) {
    border-color: var(--hielo-color-accent-hover);
    background: var(--hielo-color-accent-hover);
  }

  .station-navigation :global(.station-link:focus-visible) {
    border-radius: var(--hielo-radius-2);
  }

  .narrow {
    display: flex;
    flex-direction: column;
    align-items: start;
    gap: var(--hielo-space-3);
    max-inline-size: 12rem;
  }

  .no-wrap-row {
    display: flex;
    inline-size: 100%;
  }

  .no-wrap-grid {
    display: grid;
    inline-size: 100%;
  }
</style>
