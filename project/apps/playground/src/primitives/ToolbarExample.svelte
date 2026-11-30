<script lang="ts">
  import { IString } from '@wolfmcnally/istring';
  import {
    Button,
    ButtonGroup,
    CopyToClipboard,
    Menu,
    NavigableGroup,
    Popover,
    SpaceBetween,
    ToggleButton,
    Tooltip,
    useHieloLocale,
    type Announcer,
    type ButtonGroupItem,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';
  import TooltipExample from './TooltipExample.svelte';

  let { announcer }: { announcer: Announcer } = $props();
  const copy = useDemoCopy('primitives.toolbar');
  const menuCopy = useDemoCopy('primitives.menu');
  let outcome = $state<{ id: string; pressed: boolean | undefined } | 'dismissed'>();
  const result = $derived(
    outcome === 'dismissed'
      ? copy('detailsDismissed', 'Dismissed the details tooltip')
      : outcome
        ? outcome.pressed === undefined
          ? copy('ran', 'Ran {id}').replace('{id}', outcome.id)
          : outcome.pressed
            ? copy('followRequestedOn', 'Requested following')
            : copy('followRequestedOff', 'Requested to stop following')
        : '',
  );
  let following = $state(false);
  let ignoreFollowRequests = $state(false);
  let followingLocked = $state(false);
  let followRequests = $state(0);
  let wrap = $state(false);
  let shareable = $state(true);
  let bold = $state(false);
  let submits = $state(0);
  let rightToLeft = $state(true);
  let pickedFiles = $state<File[]>([]);
  let filePicks = $state(0);
  let preview = $state<HTMLElement>();

  const locale = useHieloLocale();
  const germanDetails = 'Öffnet die Detailansicht für die ausgewählte Ressource';
  const detailsDescription = new IString({
    variants: {
      'en-US': 'Opens the resource details',
      'de-DE': germanDetails,
    },
  });
  const detailsLanguage = $derived(
    detailsDescription.get(locale.locale) === germanDetails ? 'de-DE' : 'en-US',
  );

  const items: ButtonGroupItem[] = $derived([
    { id: 'edit', text: copy('edit', 'Edit'), icon: 'edit', shortcut: 'Ctrl+E' },
    { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh', shortcut: 'Ctrl+R' },
    {
      id: 'insert',
      text: copy('insert', 'Insert'),
      icon: 'chevron-down',
      menu: {
        items: [
          { id: 'table', text: copy('table', 'Table') },
          { id: 'image', text: copy('image', 'Image') },
        ],
        onItemClick: run,
      },
    },
    { id: 'settings', text: copy('settings', 'Settings'), icon: 'settings' },
    {
      id: 'follow',
      text: copy('followLog', 'Follow log'),
      icon: 'log',
      pressed: following,
      pressedIcon: 'check',
      shortcut: 'Ctrl+L',
      disabled: followingLocked,
      disabledReason: copy('followingLocked', 'Following is locked'),
    },
    {
      id: 'remove',
      text: copy('remove', 'Remove'),
      icon: 'close',
      disabled: true,
      disabledReason: copy('locked', 'The resource is locked'),
    },
  ]);

  const fileActions: ButtonGroupItem[] = $derived([
    { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
    {
      id: 'pick-files',
      text: locale.messages.files.chooseFiles,
      icon: 'sort-ascending',
      filePicker: {
        accept: '.txt',
        multiple: true,
        onpick: (files) => {
          pickedFiles = files;
          filePicks += 1;
        },
      },
    },
  ]);

  const viewportMenu = $derived.by<ButtonGroupItem[]>(() => {
    const region = menuCopy('region', 'Region');
    const label = menuCopy('regionNumber', 'Region {number}');
    return [
      { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
      {
        id: 'region',
        text: region,
        icon: 'chevron-down',
        menu: {
          items: Array.from({ length: 16 }, (_, i) => ({
            id: `region-${i + 1}`,
            text: label.replace('{number}', String(i + 1)),
          })),
          onItemClick: run,
        },
      },
    ];
  });

  let groupedFollowing = $state(false);
  const groupedLogActions: ButtonGroupItem[] = $derived.by(() => {
    const follow = {
      id: 'follow',
      text: copy('followLog', 'Follow log'),
      icon: 'log',
      pressed: groupedFollowing,
      pressedIcon: 'check',
    };
    return [
      { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
      {
        id: 'display',
        label: copy('displayOptions', 'Display options'),
        items: [
          { id: 'settings', text: copy('settings', 'Settings'), icon: 'settings' },
          ...(groupedFollowing ? [] : [follow]),
        ],
      },
      {
        id: 'active-modes',
        label: copy('activeModes', 'Active modes'),
        items: groupedFollowing ? [follow] : [],
      },
    ];
  });

  function runLogAction(id: string, pressed?: boolean) {
    if (id === 'follow' && pressed !== undefined) {
      groupedFollowing = pressed;
    } else {
      run(id, pressed);
    }
  }

  function run(id: string, pressed?: boolean) {
    outcome = { id, pressed };
    if (pressed !== undefined) {
      followRequests += 1;
      if (!ignoreFollowRequests) following = pressed;
    }
    announcer.announce(result);
  }
</script>

<SpaceBetween direction="horizontal" size={2}>
  <ToggleButton bind:pressed={ignoreFollowRequests}>
    {copy('ignoreFollowRequests', 'Ignore follow requests')}
  </ToggleButton>
  <ToggleButton bind:pressed={followingLocked}>
    {copy('lockFollowing', 'Lock following')}
  </ToggleButton>
  <Button onclick={() => (following = false)}>{copy('stopFollowing', 'Stop following')}</Button>
</SpaceBetween>
<ButtonGroup ariaLabel={copy('resourceActions', 'Resource actions')} {items} onItemClick={run} />
<NavigableGroup ariaLabel={copy('formatting', 'Formatting')}>
  <Tooltip text={copy('wrapHelp', 'Wrap long lines')}>
    {#snippet children(trigger)}
      <ToggleButton {...trigger} bind:pressed={wrap}>{copy('wrap', 'Wrap')}</ToggleButton>
    {/snippet}
  </Tooltip>
  <Menu
    label={copy('insert', 'Insert')}
    items={[
      { id: 'table', text: copy('table', 'Table') },
      { id: 'image', text: copy('image', 'Image') },
    ]}
    onItemClick={run}
  />
  <Tooltip
    text={copy(
      'shareHelp',
      'Shares the resource with everyone in the account, who can then open, copy and comment on it but not change or delete it',
    )}
  >
    {#snippet children(trigger)}
      <Button {...trigger} disabled={!shareable} onclick={() => run('share')}>
        {copy('share', 'Share')}
      </Button>
    {/snippet}
  </Tooltip>
</NavigableGroup>
<Tooltip text={copy('shareToggleHelp', 'Turns the Share button on or off')} placement="block-end">
  {#snippet children(trigger)}
    <Button {...trigger} onclick={() => (shareable = !shareable)}>
      {shareable
        ? copy('disableSharing', 'Disable sharing')
        : copy('enableSharing', 'Enable sharing')}
    </Button>
  {/snippet}
</Tooltip>

<div dir={rightToLeft ? 'rtl' : 'ltr'} data-testid="toolbar-direction">
  <NavigableGroup
    ariaLabel={copy('citation', 'Citation')}
    getItemKey={(node) => node.dataset.citation}
  >
    <Button data-citation="quote" onclick={() => run('quote')}>{copy('quote', 'Quote')}</Button>
    <Button data-citation="cite" onclick={() => run('cite')}>{copy('cite', 'Cite')}</Button>
    <Button data-citation="footnote" onclick={() => run('footnote')}>
      {copy('footnote', 'Footnote')}
    </Button>
  </NavigableGroup>
  <div class="action-grid-demo" data-testid="toolbar-grid-layout">
    <NavigableGroup
      ariaLabel={copy('actionGrid', 'Document actions')}
      orientation="both"
      class="action-grid-toolbar"
    >
      <Button>{copy('actionOpen', 'Open')}</Button>
      <Button disabled>{copy('actionClose', 'Close')}</Button>
      <Button>{copy('actionSave', 'Save')}</Button>
      <Button disabled>{copy('actionDelete', 'Delete')}</Button>
      <Button disabled disabledReason={copy('actionShareReason', 'Sharing is locked')}>
        {copy('actionShare', 'Share')}
      </Button>
      <Button>{copy('actionPrint', 'Print')}</Button>
      <Button>{copy('actionExport', 'Export')}</Button>
    </NavigableGroup>
  </div>
</div>
<Button onclick={() => (rightToLeft = !rightToLeft)}>
  {rightToLeft
    ? copy('layoutLtr', 'Lay out left to right')
    : copy('layoutRtl', 'Lay out right to left')}
</Button>

<Popover triggerText={copy('clipboard', 'Clipboard')} header={copy('clipboard', 'Clipboard')}>
  <NavigableGroup ariaLabel={copy('clipboard', 'Clipboard')}>
    <Button onclick={() => run('copy')}>{copy('copy', 'Copy')}</Button>
    <Tooltip text={copy('pasteHelp', 'Pastes the copied text')}>
      {#snippet children(trigger)}
        <Button {...trigger} onclick={() => run('paste')}>{copy('paste', 'Paste')}</Button>
      {/snippet}
    </Tooltip>
  </NavigableGroup>
</Popover>

<form
  onsubmit={(event) => {
    event.preventDefault();
    submits += 1;
  }}
>
  <ToggleButton type="submit" aria-disabled="true" bind:pressed={bold}>
    {copy('bold', 'Bold')}
  </ToggleButton>
</form>

<span lang={detailsLanguage}>
  <Tooltip
    text={detailsDescription}
    placement="inline-end"
    onescape={() => (outcome = 'dismissed')}
  >
    {#snippet children(trigger)}
      <Button {...trigger} lang="en-US" onclick={() => run('details')}>Details</Button>
    {/snippet}
  </Tooltip>
</span>

<div
  style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--hielo-space-4); padding-block-start: var(--hielo-space-6)"
>
  <span bind:this={preview}>{copy('resourcePreview', 'Resource preview')}</span>
  <Tooltip
    text={copy('previewHelpDescription', 'Shows the resource before saving')}
    positioningAnchor={preview}
  >
    {#snippet children(trigger)}
      <Button {...trigger}>{copy('previewHelp', 'Preview help')}</Button>
    {/snippet}
  </Tooltip>
</div>

<TooltipExample
  labels={{
    saved: copy('savedPreview', 'Saved preview'),
    draft: copy('draftPreview', 'Draft preview'),
    overview: copy('previewOverview', 'Overview'),
    next: copy('nextPreview', 'Next preview'),
    help: copy('comparePreviewHelp', 'Compares saved and draft previews'),
  }}
/>

<div class="viewport-menu-demo" data-testid="toolbar-viewport-clip">
  <ButtonGroup ariaLabel={menuCopy('region', 'Region')} items={viewportMenu} onItemClick={run} />
</div>

<p>
  {copy('wrapStatus', 'Wrap:')} <span data-testid="toolbar-wrap">{wrap}</span> ·
  {copy('lastResult', 'Last result:')}
  <span
    data-testid="toolbar-result"
    data-follow-requests={followRequests}
    data-follow-request-id={outcome && outcome !== 'dismissed' && outcome.pressed !== undefined
      ? outcome.id
      : undefined}
  >
    {result}
  </span>
  ·
  {copy('boldStatus', 'Bold:')}
  <span data-testid="toolbar-bold">{bold}</span>, {copy('submitted', 'submitted')}
  <span data-testid="toolbar-submits">{submits}</span>
</p>

<ButtonGroup
  ariaLabel={copy('fileActions', 'File actions')}
  items={fileActions}
  onItemClick={run}
/>
<p>
  {copy('lastResult', 'Last result:')}
  <span data-testid="toolbar-files" data-picks={filePicks}>
    {pickedFiles.map((file) => file.name).join(', ')}
  </span>
</p>

{#snippet copyRecord()}
  <CopyToClipboard text="record-north-ridge" copyLabel={copy('copyRecord', 'Copy record ID')} />
{/snippet}

{#snippet copyReference()}
  <CopyToClipboard text="ref-north-ridge" copyLabel={copy('copyReference', 'Copy reference')} />
{/snippet}

<ButtonGroup
  ariaLabel={copy('recordActions', 'Record actions')}
  items={[
    { id: 'copy-record', control: copyRecord },
    { id: 'reload', text: copy('reload', 'Reload'), icon: 'refresh' },
    { id: 'copy-reference', control: copyReference },
  ]}
  onItemClick={run}
/>

<ButtonGroup
  ariaLabel={copy('logActions', 'Log actions')}
  items={groupedLogActions}
  onItemClick={runLogAction}
/>

<style>
  .viewport-menu-demo {
    display: flex;
    justify-content: flex-end;
    box-sizing: border-box;
    inline-size: min(100%, 7rem);
    margin-inline-start: auto;
    overflow: clip;
    padding: var(--hielo-space-2);
  }

  .action-grid-demo {
    inline-size: min(100%, 23rem);
  }

  .action-grid-demo :global(.hielo-navigable-group.action-grid-toolbar) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 7rem), 1fr));
  }
</style>
