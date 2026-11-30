<script lang="ts">
  import { untrack } from 'svelte';

  import {
    Button,
    Checkbox,
    createAnnouncer,
    Dialog,
    EmptyState,
    ErrorState,
    LiveRegion,
    LoadingState,
    Menu,
    Popover,
    StatusIndicator,
  } from '../src/lib/index';

  let {
    dialogOpen = false,
    dismissDisabledReason,
  }: { dialogOpen?: boolean; dismissDisabledReason?: string | undefined } = $props();
  // The probe seeds its own state once, as a consumer would.
  let open = $state(untrack(() => dialogOpen));
  const announcer = createAnnouncer();
</script>

<LiveRegion {announcer} />
<Button>Save</Button>
<Button disabled disabledReason="Nothing to save">Save</Button>
<Button aria-label="Close panel">x</Button>
<Button aria-describedby="hint" disabled disabledReason="Read-only">Publish</Button>
<Checkbox label="Mixed" checked indeterminate />
<Menu
  label="Actions"
  items={[
    { id: 'copy', text: 'Copy' },
    { id: 'move here', text: 'Move', disabled: true, disabledReason: 'Read-only' },
  ]}
  onItemClick={() => {}}
/>
<Popover triggerText="Details" header="Details">Body</Popover>
<Dialog bind:open header="Rename" {dismissDisabledReason}>Content</Dialog>
<StatusIndicator type="success">Ready</StatusIndicator>
<LoadingState />
<EmptyState heading="No resources" />
<ErrorState message="Failed" onRetry={() => {}} />
