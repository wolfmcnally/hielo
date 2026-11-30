<script module lang="ts">
  export const englishLabels = {
    rename: 'Rename',
    renameFolder: 'Rename folder',
    name: 'Name',
    similarNames: 'Similar names',
    available: '{name} is available',
    checkName: 'Check name',
    closeWithForm: 'Close with the form',
    cancel: 'Cancel',
    save: 'Save',
    files: 'Files',
    deleteNamed: 'Delete {file}',
    deleteFile: 'Delete file',
    confirmDelete: 'Delete {file}? This cannot be undone.',
    delete: 'Delete',
    exportReport: 'Export report',
    exportInProgress: 'The export is in progress',
    exportNote: 'Export note',
    beginExport: 'Begin export',
    endExport: 'End export',
    exportHelp: 'Export help',
    exportContinues: 'The export keeps running if you leave this page.',
    exportFormat: 'Export format',
    exportDestination: 'Export destination',
    discardQuestion: 'Discard note?',
    noteLost: 'The export note will be lost.',
    keepNote: 'Keep note',
    discardNote: 'Discard note',
    done: 'Done',
    dismissals: 'Dismissals:',
    renameOpen: 'Rename open:',
    exportOpen: 'Export open:',
    requests: 'Requests:',
    none: 'none',
  };
</script>

<script lang="ts">
  import {
    Button,
    createAnnouncer,
    Dialog,
    FormField,
    LiveRegion,
    Menu,
    Popover,
    Select,
    SpaceBetween,
    type DismissReason,
    type DismissRequest,
  } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  let renameOpen = $state(false);
  let confirmOpen = $state(false);
  // Every dismissal reported, in order, so a duplicate report shows.
  let dismissals: DismissReason[] = $state([]);
  let name = $state('reports');
  let files = $state(['q1.csv', 'q2.csv', 'q3.csv']);
  let pending: string | undefined = $state();
  let heading: HTMLElement | undefined = $state();
  // The page's live region is inert while a modal is open, so the dialog has its own.
  const dialogAnnouncer = createAnnouncer();
  $effect(() => () => dialogAnnouncer.dispose());

  const record = (reason: DismissReason) => (dismissals = [...dismissals, reason]);

  let exportOpen = $state(false);
  let discardOpen = $state(false);
  let exporting = $state(false);
  let note = $state('');
  let requests: DismissReason[] = $state([]);

  // A note would be lost on closing, so each attempt asks first.
  function askBeforeClosing(request: DismissRequest) {
    requests = [...requests, request.reason];
    if (note) {
      request.preventDefault();
      discardOpen = true;
    }
  }

  function discardNote() {
    note = '';
    discardOpen = false;
    exportOpen = false;
  }

  function confirmDelete() {
    files = files.filter((file) => file !== pending);
    confirmOpen = false;
  }
</script>

<SpaceBetween direction="horizontal" align="center" class="row">
  <Button onclick={() => (renameOpen = true)}>{copy.rename}</Button>
</SpaceBetween>
<Dialog bind:open={renameOpen} header={copy.renameFolder} onDismiss={record}>
  <LiveRegion announcer={dialogAnnouncer} />
  <label class="hielo-space-between hielo-space-between--size-3">
    {copy.name}
    <!-- svelte-ignore a11y_autofocus -->
    <input bind:value={name} autofocus />
  </label>
  <label class="hielo-space-between hielo-space-between--size-3">
    {copy.similarNames}
    <input type="search" />
  </label>
  <p>
    <Button onclick={() => dialogAnnouncer.announce(copy.available.replace('{name}', () => name))}>
      {copy.checkName}
    </Button>
  </p>
  <form method="dialog"><button type="submit" class="plain">{copy.closeWithForm}</button></form>
  {#snippet footer()}
    <Button onclick={() => (renameOpen = false)}>{copy.cancel}</Button>
    <Button variant="primary" onclick={() => (renameOpen = false)}>{copy.save}</Button>
  {/snippet}
</Dialog>

<h4 bind:this={heading} tabindex="-1">{copy.files}</h4>
<ul>
  {#each files as file (file)}
    <li>
      {file}
      <Button
        onclick={() => {
          pending = file;
          confirmOpen = true;
        }}
      >
        {copy.deleteNamed.replace('{file}', () => file)}
      </Button>
    </li>
  {/each}
</ul>
<Dialog
  bind:open={confirmOpen}
  header={copy.deleteFile}
  size="small"
  returnFocus={heading}
  onDismiss={record}
>
  <p>{copy.confirmDelete.replace('{file}', () => String(pending))}</p>
  {#snippet footer()}
    <Button onclick={() => (confirmOpen = false)}>{copy.cancel}</Button>
    <Button variant="primary" onclick={confirmDelete}>{copy.delete}</Button>
  {/snippet}
</Dialog>

<SpaceBetween direction="horizontal" align="center" class="row">
  <Button onclick={() => (exportOpen = true)}>{copy.exportReport}</Button>
</SpaceBetween>
<Dialog
  bind:open={exportOpen}
  header={copy.exportReport}
  size="max"
  height="26rem"
  placement="top"
  dismissDisabledReason={exporting ? copy.exportInProgress : undefined}
  onDismissRequest={askBeforeClosing}
  onDismiss={record}
>
  {#snippet closeButton({ dismiss, label, disabled, disabledReason })}
    <Button {disabled} {disabledReason} onclick={dismiss}>{label}</Button>
  {/snippet}
  <label class="hielo-space-between hielo-space-between--size-3">
    {copy.exportNote}
    <input bind:value={note} />
  </label>
  <SpaceBetween direction="horizontal" align="center">
    <Button onclick={() => (exporting = true)}>{copy.beginExport}</Button>
    <Button onclick={() => (exporting = false)}>{copy.endExport}</Button>
    <Popover triggerText={copy.exportHelp} header={copy.exportHelp}>
      {copy.exportContinues}
    </Popover>
    <Menu
      label={copy.exportFormat}
      items={[
        { id: 'pdf', text: 'PDF' },
        { id: 'csv', text: 'CSV' },
      ]}
      onItemClick={() => {}}
    />
  </SpaceBetween>
  <!-- A list whose page failed: Escape on its Retry closes the list before the dialog. -->
  <FormField label={copy.exportDestination}>
    <Select options={[]} status="error" onretry={() => {}} />
  </FormField>
  <!-- Inside the dialog it confirms, so focus returns to the opener when both close. -->
  <Dialog
    bind:open={discardOpen}
    header={copy.discardQuestion}
    size="small"
    width="28rem"
    placement="bottom"
    contentInset="none"
    closeButton={false}
  >
    <p class="discard-copy">{copy.noteLost}</p>
    {#snippet footer()}
      <Button onclick={() => (discardOpen = false)}>{copy.keepNote}</Button>
      <Button variant="primary" onclick={discardNote}>{copy.discardNote}</Button>
    {/snippet}
  </Dialog>
  {#snippet footer()}
    <Button onclick={() => (exportOpen = false)}>{copy.done}</Button>
  {/snippet}
</Dialog>
<p>
  {copy.dismissals} <span data-testid="dismissals">{dismissals.join(', ') || copy.none}</span>. {copy.renameOpen}
  <span data-testid="rename-open">{renameOpen}</span>. {copy.exportOpen}
  <span data-testid="export-open">{exportOpen}</span>. {copy.requests}
  <span data-testid="requests">{requests.join(', ') || copy.none}</span>.
</p>

<style>
  .discard-copy {
    margin: 0;
    padding: var(--hielo-space-4) var(--hielo-space-5);
  }
</style>
