<script module lang="ts">
  export const englishLabels = {
    notify: 'Email me about changes',
    frequency: 'At most once a day.',
    mixedUnchecked: 'Select all (mixed, unchecked)',
    mixedChecked: 'Select all (mixed, checked)',
    locked: 'Locked option',
    changes: 'Changes:',
  };
</script>

<script lang="ts">
  import { Checkbox, SpaceBetween } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  let notify = $state(false);
  let allUnchecked = $state(false);
  let allMixed = $state(true);
  let allChecked = $state(true);
  let allMixedChecked = $state(true);
  let changes: string[] = $state([]);
</script>

<SpaceBetween size={3}>
  <Checkbox bind:checked={notify} label={copy.notify} description={copy.frequency} />
  <Checkbox
    bind:checked={allUnchecked}
    bind:indeterminate={allMixed}
    label={copy.mixedUnchecked}
    onchange={(value) => (changes = [...changes, `unchecked:${value}`])}
  />
  <Checkbox
    bind:checked={allChecked}
    bind:indeterminate={allMixedChecked}
    label={copy.mixedChecked}
    onchange={(value) => (changes = [...changes, `checked:${value}`])}
  />
  <Checkbox disabled label={copy.locked} />
</SpaceBetween>
<p>{copy.changes} <span data-testid="checkbox-changes">{changes.join(', ')}</span></p>
