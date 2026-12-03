import { readFileSync } from 'node:fs';

import demoLocaleData from './locale/generated.json' with { type: 'json' };
import { sharedVariantLabels } from './shared-variant-labels.mjs';

/** The preview and the copy action use the same Svelte source. */
function example(imports, body, setup = '') {
  return `<script lang="ts">
  import { ${imports} } from '@wolfmcnally/hielo';
${setup ? '\n' + setup + '\n' : ''}</script>

${body}
`;
}

const sourceLabels = new Map();

function localized(source, defaults, shared = {}) {
  const keys = Object.keys(defaults);
  const type = keys.map((key) => `${key}?: string`).join('; ');
  const copy = keys
    .map((key) => `    ${key}: labels.${key} ?? ${JSON.stringify(defaults[key])},`)
    .join('\n');
  // The copyable source includes its own English defaults and only accepts plain strings.
  const declarations = `  let { labels = {} }: { labels?: { ${type} } } = $props();
  const copy = $derived({
${copy}
  });
`;
  const result = source.replace(
    "from '@wolfmcnally/hielo';\n",
    (line) => line + '\n' + declarations,
  );
  sourceLabels.set(result, { keys, shared });
  return result;
}

function playground(file) {
  return readFileSync(
    new URL(`../../apps/playground/src/${file}Example.svelte`, import.meta.url),
    'utf8',
  );
}

function component(description, variants) {
  return { description, variants: typeof variants === 'string' ? { Default: variants } : variants };
}

const primitives = (name) => playground(`primitives/${name}`);
const selection = `  const options = [
    { value: 'east', get label() { return copy.east; } },
    { value: 'west', get label() { return copy.west; } },
    { value: 'eu', get label() { return copy.europe; } },
  ];`;
const field = (name, props = '', setup = '') =>
  example(
    `${name}, FormField`,
    `<FormField label={copy.label}>\n  <${name}${props ? ' ' + props : ''} />\n</FormField>`,
    setup,
  );

function validatedDateField(variant, props) {
  const { label, error } = sharedVariantLabels[`DateInput.${variant}`];
  const fallback = (key) => JSON.stringify(demoLocaleData.labels[key]['en-US']);
  return example(
    'DateInput, FormField',
    `<FormField label={labels.label ?? ${fallback(label)}}
  error={invalid ? (labels.error ?? ${fallback(error)}) : undefined}>
  <DateInput ${props} onchange={(value) => (invalid = value === null)} />
</FormField>`,
    `  let { labels = {} }: { labels?: { label?: string; error?: string } } = $props();
  let invalid = $state(false);`,
  );
}

const containerPicture =
  '  const picture =\n    \'data:image/svg+xml,\' +\n    encodeURIComponent(\n      \'<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect width="200" height="300" fill="#2f6f5e"/><circle cx="100" cy="110" r="45" fill="#f2d5b8"/></svg>\',\n    );';

const docs = {
  Alert: component('Surface a message that applies to the current view.', {
    Warning: localized(
      example('Alert', '<Alert type="warning" header={copy.heading}>{copy.body}</Alert>'),
      { heading: 'Versioning is off', body: 'Deleted objects cannot be recovered.' },
    ),
    Success: localized(
      example('Alert', '<Alert type="success" header={copy.heading}>{copy.body}</Alert>'),
      { heading: 'Backup complete', body: 'All objects were copied.' },
    ),
  }),
  Avatar: component('Represent a person with a picture or initials.', {
    Initials: example('Avatar', '<Avatar initials="AL" ariaLabel="Ada Li" />'),
    Picture: example(
      'Avatar',
      '<Avatar src={portrait} initials="AL" ariaLabel="Ada Li" />',
      '  const portrait =\n    \'data:image/svg+xml,\' +\n    encodeURIComponent(\n      \'<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40"><rect width="32" height="40" fill="#2f6f5e"/><circle cx="16" cy="16" r="7" fill="#f2d5b8"/><path d="M3 40a13 12 0 0 1 26 0z" fill="#f2d5b8"/></svg>\',\n    );',
    ),
  }),
  Badge: component('Mark an item with a short status or category.', {
    Neutral: localized(example('Badge', '<Badge>{copy.archived}</Badge>'), {
      archived: 'Archived',
    }),
    Success: localized(example('Badge', '<Badge tone="success">{copy.ready}</Badge>'), {
      ready: 'Ready',
    }),
  }),
  Box: component('Apply semantic text, color, spacing, display, and alignment tokens.', {
    'Secondary text': localized(
      example('Box', '<Box as="p" color="secondary" padding={{ block: 2 }}>{copy.sync}</Box>'),
      { sync: 'Last synced at 09:42 UTC.' },
    ),
    'Inline block': localized(
      example(
        'Box',
        '<p>\n  {parts[0]}\n  <Box\n    as="span"\n    display="inline-block"\n    padding={{ block: 2, inline: 3 }}\n    style="border: 1px solid var(--hielo-color-border)">{copy.on}</Box\n  >\n  {parts[1]}\n</p>',
        "  const parts = $derived(copy.frostStatus.split('{state}'));",
      ),
      { frostStatus: 'Frost alerts are {state} at this station.', on: 'on' },
    ),
    'Show details': localized(
      example(
        'Box',
        `<p>
  {copy.active}
  <Box as="span" display={expanded ? undefined : 'none'}>{copy.archived}</Box>
</p>
<button type="button" aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
  {expanded ? copy.hide : copy.show}
</button>`,
        '  let expanded = $state(false);',
      ),
      {
        active: 'Three active resources.',
        archived: 'Two archived resources.',
        hide: 'Hide details',
        show: 'Show details',
      },
    ),
    'Logical float': localized(
      example(
        'Box',
        `<div style="display: flow-root; max-inline-size: 20rem">
  <Box
    float="start"
    padding={2}
    margin={{ inline: 2 }}
    style="inline-size: 6rem; background: var(--hielo-color-surface-raised)">{copy.status}</Box
  >
  {#each copy.sync.split('{files}') as part, index}{#if index}<span>{copy.allFiles}</span>{/if}{part}{/each}
</div>`,
      ),
      {
        status: 'Sync status',
        allFiles: 'All files',
        sync: '{files} are up to date. The next sync will check for new and modified files.',
      },
    ),
  }),
  Button: component('Trigger an action with a labeled control.', {
    Primary: localized(
      example(
        'Button',
        '<Button variant="primary" onclick={() => (saved = true)}>{saved ? copy.saved : copy.saveChanges}</Button>',
        '  let saved = $state(false);',
      ),
      { saved: 'Saved', saveChanges: 'Save changes' },
    ),
    Loading: localized(
      example(
        'Button',
        `<Button variant="primary" {loading} loadingDescription={copy.refreshing} onclick={refresh}>
  {copy.refresh}
</Button>
<p role="status">{refreshed ? copy.refreshed : ''}</p>`,
        `  let loading = $state(false);
  let refreshed = $state(false);

  async function refresh() {
    loading = true;
    refreshed = false;
    // Stand in for the report request.
    await new Promise<void>((resolve) => setTimeout(resolve, 2000));
    loading = false;
    refreshed = true;
  }`,
      ),
      {
        refresh: 'Refresh report',
        refreshing: 'Refreshing the report',
        refreshed: 'Report refreshed.',
      },
    ),
    'With disabled reason': localized(
      example(
        'Button',
        '<Button disabled disabledReason={copy.disabledReason}>{copy.delete}</Button>',
      ),
      { disabledReason: 'Select a resource first', delete: 'Delete' },
    ),
    'With icon': localized(
      example(
        'Button, Icon',
        '<Button>\n  {#snippet icon()}<Icon name="refresh" />{/snippet}\n  {copy.refresh}\n</Button>',
      ),
      { refresh: 'Refresh' },
    ),
    'Icon only': localized(
      example(
        'Button, Icon',
        '<Button variant="icon" ariaLabel={copy.settings}>\n  {#snippet icon()}<Icon name="settings" />{/snippet}\n</Button>',
      ),
      { settings: 'Settings' },
    ),
    'Icon at end': localized(
      example(
        'Button, Icon',
        '<Button iconAlign="end">\n  {#snippet icon()}<Icon name="external" />{/snippet}\n  {copy.openConsole}\n</Button>',
      ),
      { openConsole: 'Open console' },
    ),
    Narrow: localized(
      example(
        'Button',
        `{#each [1, 2, 3] as n (n)}
  <Button narrow ariaLabel={copy.step.replace('{n}', () => String(n))} onclick={() => (step = n)}>{n}</Button>
{/each}
<p>{copy.step.replace('{n}', () => String(step))}</p>`,
        '  let step = $state(1);',
      ),
      { step: 'Step {n}' },
    ),
  }),
  ButtonGroup: component('Group related icon actions in a compact toolbar.', {
    Default: localized(
      example(
        'ButtonGroup',
        `<ButtonGroup ariaLabel={copy.fileActions} {items} onItemClick={(id) => (action = id)} />
<p aria-live="polite">{action}</p>`,
        `  let action = $state('');
  const items = $derived([
    { id: 'copy', text: copy.copy, icon: 'copy' },
    { id: 'remove', text: copy.remove, icon: 'close' },
  ]);`,
      ),
      { fileActions: 'File actions', copy: 'Copy', remove: 'Remove' },
    ),
    'Toggle items': localized(
      example(
        'ButtonGroup',
        '<ButtonGroup ariaLabel={copy.viewOptions} {items} {onItemClick} />',
        `  let wrapped = $state(false);
  const items = $derived([
    { id: 'wrap', text: copy.wrapLines, icon: 'edit', pressed: wrapped, pressedIcon: 'check' },
    { id: 'reset', text: copy.resetView, icon: 'refresh' },
  ]);

  function onItemClick(id: string, pressed?: boolean) {
    if (id === 'reset') wrapped = false;
    else if (pressed !== undefined) wrapped = pressed;
  }`,
      ),
      { viewOptions: 'View options', wrapLines: 'Wrap lines', resetView: 'Reset view' },
    ),
  }),
  Checkbox: component('Select an option or indicate a partially selected group.', {
    'With description': example(
      'Checkbox',
      `<Checkbox bind:checked={notify}
  label={labels.label ?? ${JSON.stringify(demoLocaleData.labels['manual.Checkbox.With description.label']['en-US'])}}
  description={labels.description ?? ${JSON.stringify(demoLocaleData.labels['manual.Checkbox.With description.description']['en-US'])}} />`,
      `  let { labels = {} }: { labels?: { label?: string; description?: string } } = $props();
  let notify = $state(false);`,
    ),
    Mixed: localized(
      example(
        'Checkbox',
        '<Checkbox bind:checked bind:indeterminate label={copy.selectAll} />',
        '  let checked = $state(false);\n  let indeterminate = $state(true);',
      ),
      { selectAll: 'Select all resources' },
    ),
    'Playground examples': primitives('Checkbox'),
  }),
  ColumnLayout: component('Arrange content in a responsive set of columns.', {
    'Two columns': localized(
      example(
        'ColumnLayout',
        '<ColumnLayout columns={2}><div>{copy.region}<br />{copy.east}</div><div>{copy.readingState}<br />{copy.raw}</div></ColumnLayout>',
      ),
      { region: 'Region', readingState: 'Reading state', east: 'US East', raw: 'Raw' },
    ),
    'Three columns': localized(
      example(
        'ColumnLayout',
        '<ColumnLayout columns={3} dividers><div>{copy.ready}</div><div>{copy.pending}</div><div>{copy.failed}</div></ColumnLayout>',
      ),
      { ready: 'Ready', pending: 'Pending', failed: 'Failed' },
    ),
  }),
  Container: component('Group related content in a surface with an optional heading.', {
    Default: localized(
      example(
        'Container, Header',
        '<Container>\n  {#snippet header()}<Header>{copy.readings}</Header>{/snippet}\n  {copy.count}\n</Container>',
      ),
      { readings: 'Readings', count: '12 readings at this station.' },
    ),
    'Side media': localized(
      example(
        'Container, Header, Button',
        `<Container mediaPosition="side" mediaWidth="30%">
  {#snippet media()}
    <img
      src={picture}
      alt={copy.alt}
      style="display: block; inline-size: 100%; block-size: 100%; object-fit: cover"
    />
  {/snippet}
  {#snippet header()}<Header>{copy.heading}</Header>{/snippet}
  {copy.usage}
  {#snippet footer()}<Button>{copy.open}</Button>{/snippet}
</Container>`,
        containerPicture,
      ),
      {
        alt: 'Harbour storage site',
        heading: 'Harbour site',
        usage: 'Two racks in use.',
        open: 'Open site',
      },
    ),
    'Fitted side media': localized(
      example(
        'Container, Header, Button',
        `<div style="block-size: 16rem">
  <Container fitHeight mediaPosition="side" mediaWidth="30%">
    {#snippet media()}
      <img
        src={picture}
        alt={copy.alt}
        style="display: block; inline-size: 100%; block-size: 100%; object-fit: cover"
      />
    {/snippet}
    {#snippet header()}<Header>{copy.heading}</Header>{/snippet}
    {#snippet footer()}<Button>{copy.open}</Button>{/snippet}
  </Container>
</div>`,
        containerPicture,
      ),
      { alt: 'Harbour storage site', heading: 'Harbour site', open: 'Open site' },
    ),
  }),
  ContentLayout: component(
    'Frame a page with a heading and its main content.',
    localized(
      example(
        'ContentLayout, Header, Container',
        '<ContentLayout>\n  {#snippet header()}<Header level={1}>{copy.resources}</Header>{/snippet}\n  {#snippet secondaryHeader()}<Header level={2}>{copy.active}</Header>{/snippet}\n  <Container>26</Container>\n</ContentLayout>',
      ),
      { resources: 'Resources', active: 'Active resources in US East' },
    ),
  ),
  CopyToClipboard: component('Copy a value such as a resource ID to the clipboard.', {
    Inline: example(
      'CopyToClipboard',
      '<CopyToClipboard variant="inline" text="wx:station:042" />',
    ),
    Button: localized(
      example(
        'CopyToClipboard, type CopyToClipboardProps',
        `<CopyToClipboard variant="button" text="wx:reading:042" copyLabel={copy.copyId}
  onCopyResult={(value) => (result = value)} />
{#if result}
  {#if result.status === 'copied'}
    {@const { text } = result}
    <p>{copy.ready.replace('{id}', () => text)}</p>
  {:else}
    <p>{copy.denied}</p>
  {/if}
{/if}`,
        '  let result = $state<Parameters<NonNullable<CopyToClipboardProps["onCopyResult"]>>[0]>();',
      ),
      {
        copyId: 'Copy reading ID',
        ready: 'Reading ID {id} is ready to paste into the report.',
        denied: 'Enter the reading ID in the report manually.',
      },
    ),
  }),
  Dialog: component('Require attention or a decision in a modal surface.', {
    Confirmation: localized(
      example(
        'Button, Dialog',
        `<Button onclick={() => (open = true)}>{copy.archive}</Button>
<Dialog bind:open header={copy.heading}>
  <p>{copy.restore}</p>
  {#snippet footer()}<Button onclick={() => (open = false)}>{copy.cancel}</Button>{/snippet}
</Dialog>`,
        '  let open = $state(false);',
      ),
      {
        archive: 'Archive report',
        heading: 'Archive report?',
        restore: 'You can restore it from the archive.',
        cancel: 'Cancel',
      },
    ),
    Busy: localized(
      example(
        'Button, Dialog',
        `<Button onclick={() => (open = true)}>{copy.upload}</Button>
<Dialog
  bind:open
  header={copy.upload}
  dismissDisabledReason={uploading ? copy.busy : undefined}
>
  <p>{copy.body}</p>
  {#snippet footer()}
    <Button onclick={() => (uploading = !uploading)}>
      {uploading ? copy.finish : copy.start}
    </Button>
  {/snippet}
</Dialog>`,
        '  let open = $state(false);\n  let uploading = $state(false);',
      ),
      {
        upload: 'Upload logs',
        busy: 'The upload is in progress',
        body: 'While the upload runs, the dialog cannot be dismissed.',
        finish: 'Finish upload',
        start: 'Start upload',
      },
    ),
    'Playground examples': primitives('Dialog'),
  }),
  Divider: component(
    'Separate adjacent sections or controls.',
    localized(
      example('Divider', '<p>{copy.configuration}</p>\n<Divider />\n<p>{copy.permissions}</p>'),
      { configuration: 'Configuration', permissions: 'Permissions' },
    ),
  ),
  EmptyState: component('Explain why a collection is empty and suggest the next action.', {
    Default: localized(
      example(
        'EmptyState, Button',
        '<EmptyState heading={copy.heading} description={copy.guidance}>\n  {#snippet action()}<Button>{copy.create}</Button>{/snippet}\n</EmptyState>',
      ),
      {
        heading: 'No reports yet',
        guidance: 'Create a report to get started.',
        create: 'Create report',
      },
    ),
    'With icon and guidance': localized(
      example(
        'EmptyState, Button',
        `<EmptyState icon="info" heading={copy.heading} description={copy.guidance} labelledByHeading>
  <p>{copy.archive}</p>
  {#snippet action()}<Button>{copy.create}</Button>{/snippet}
</EmptyState>`,
      ),
      {
        heading: 'No reports match',
        guidance: 'Try a wider date range.',
        archive: 'Reports older than 30 days are archived and do not appear here.',
        create: 'Create report',
      },
    ),
  }),
  ErrorBoundary: component(
    'Show a recovery surface when a child fails to render.',
    localized(
      example(
        'ErrorBoundary, Button',
        `<ErrorBoundary onError={() => queueMicrotask(() => (broken = false))}>
  <Button onclick={() => (broken = true)}>{copy.simulate}</Button>
  <p>{broken ? fail() : copy.ready}</p>
</ErrorBoundary>`,
        `  let broken = $state(false);
  function fail(): never {
    throw new Error('Usage data could not be rendered');
  }`,
      ),
      { simulate: 'Simulate chart failure', ready: 'Usage chart is ready.' },
    ),
  ),
  ErrorState: component(
    'Describe a loading failure and offer to retry.',
    localized(
      example(
        'ErrorState',
        '{#if failed}\n  <ErrorState message={copy.error} onRetry={() => (failed = false)} />\n{:else}\n  <p>{copy.loaded}</p>\n{/if}',
        '  let failed = $state(true);',
      ),
      { error: 'Could not load reports.', loaded: 'Reports loaded.' },
    ),
  ),
  Flashbar: component('Stack dismissible notifications after operations.', {
    Default: localized(
      example(
        'Flashbar',
        '<Flashbar {items} />',
        `  let dismissed = $state(false);
  const items = $derived(dismissed ? [] : [{
    id: 'backup', type: 'success' as const, header: copy.header,
    content: copy.content, onDismiss: () => (dismissed = true),
  }]);`,
      ),
      { header: 'Backup complete', content: 'All objects arrived.' },
    ),
    'Collapsible stack': localized(
      example(
        'Flashbar',
        '<Flashbar {items} collapsible />',
        `  const items = $derived([
    { id: 'monitoring', type: 'info' as const, header: copy.monitoring, content: copy.monitoringDetail },
    {
      id: 'frost',
      type: 'warning' as const,
      header: copy.frostAlerts,
      content: copy.frostWarnings,
      details: copy.frostDetails,
    },
  ]);`,
      ),
      {
        monitoring: 'Storm monitoring is on',
        monitoringDetail: 'Ridge sensors report to the field station.',
        frostAlerts: 'Frost alerts are off',
        frostWarnings: 'Frost warnings will not be sent.',
        frostDetails: 'Turn on frost alerts in station settings.',
      },
    ),
  }),
  Grid: component('Let items flow into columns sized to their container.', {
    'Auto-fit': localized(
      example(
        'Grid',
        '<Grid minColumnWidth="7rem"><div>{copy.archive}</div><div>{copy.reports}</div><div>{copy.images}</div></Grid>',
      ),
      { archive: 'Archive', reports: 'Reports', images: 'Images' },
    ),
    'Compact spacing': localized(
      example(
        'Grid',
        '<Grid size={2}><div>{copy.archive}</div><div>{copy.reports}</div><div>{copy.images}</div></Grid>',
      ),
      { archive: 'Archive', reports: 'Reports', images: 'Images' },
    ),
    'No gutters': localized(
      example(
        'Grid, Container',
        '<Grid gap="none" minColumnWidth="7rem">\n  <Container>{copy.archive}</Container><Container>{copy.reports}</Container><Container>{copy.images}</Container>\n</Grid>',
      ),
      { archive: 'Archive', reports: 'Reports', images: 'Images' },
    ),
    'Twelve columns': localized(
      example(
        'Grid, gridItemClass',
        `<Grid twelveColumns size={2}>
  <div class={gridItemClass({ span: 8 })}>{copy.requests}</div>
  <div class={gridItemClass({ span: 4 })}>{copy.errors}</div>
  <div class={gridItemClass({ span: 6, offset: 3 })}>{copy.latency}</div>
</Grid>`,
      ),
      { requests: 'Requests', errors: 'Errors', latency: 'Latency' },
    ),
  }),
  Header: component('Title a view or section and place actions alongside it.', {
    Default: localized(
      example(
        'Header, Button',
        '<Header>\n  {copy.reports}\n  {#snippet description()}{copy.retention}{/snippet}\n  {#snippet actions()}<Button>{copy.refresh}</Button>{/snippet}\n</Header>',
      ),
      { reports: 'Reports', retention: 'Files retained for 30 days', refresh: 'Refresh' },
    ),
    'Sticky in a scrolling panel': localized(
      example(
        'Header, List, useHieloLocale',
        `<label>{copy.offset} <input bind:value={offset} /></label>
<div role="region" aria-label={copy.reports} tabindex="0" style="block-size: 10em; overflow: auto">
  <Header sticky stickyOffset={offset}>{copy.reports}</Header>
  <List>
    {#each months as month (month)}<li>{copy.monthReport.replace('{month}', () => monthName.format(month))}</li>{/each}
  </List>
</div>`,
        `  let offset = $state('0px');
  const locale = useHieloLocale();
  const monthName = $derived(new Intl.DateTimeFormat(locale.format.locale, { month: 'long', timeZone: 'UTC' }));
  const months = Array.from({ length: 12 }, (_, index) => new Date(Date.UTC(2026, index, 1)));`,
      ),
      { reports: 'Monthly reports', monthReport: '{month} report', offset: 'Sticky offset' },
    ),
  }),
  HieloLocale: component('Set the locale and UI messages for a subtree.', {
    English: localized(
      example(
        'HieloLocale, ResourceTable',
        '<HieloLocale locale="en-US"><ResourceTable label={copy.reports} records={[]} columns={[]} /></HieloLocale>',
      ),
      { reports: 'Reports' },
    ),
    'Custom empty message': localized(
      example(
        'HieloLocale, ResourceTable',
        '<HieloLocale messages={{ states: { noResources: copy.empty } }}><ResourceTable label={copy.reports} records={[]} columns={[]} /></HieloLocale>',
      ),
      { reports: 'Reports', empty: 'No reports were found' },
    ),
  }),
  Icon: component('Display a named symbol with an optional accessible label.', {
    Decorative: localized(example('Icon', '<p><Icon name="success" /> {copy.published}</p>'), {
      published: 'Published',
    }),
    Labeled: localized(
      example('Icon', '<Icon name="warning" size="large" ariaLabel={copy.warning} />'),
      { warning: 'Warning' },
    ),
  }),
  IconProvider: component('Supply custom glyphs for icons within a subtree.', {
    Default: primitives('IconSpinner'),
    'Scoped overrides': localized(
      example(
        'Icon, IconProvider, SpaceBetween, StatusIndicator, ToggleButton, type IconSet',
        `<SpaceBetween>
  <IconProvider glyphs={backupGlyphs}>
    <StatusIndicator type="success">{copy.backup}</StatusIndicator>
    <IconProvider glyphs={archiveGlyphs}>
      <StatusIndicator type="success">{copy.verified}</StatusIndicator>
      <StatusIndicator type="pending">{copy.approval}</StatusIndicator>
      <StatusIndicator type="warning">{copy.review}</StatusIndicator>
      <ToggleButton>
        {copy.pin}
        {#snippet icon()}
          <Icon glyph={{ shapes: [pin] }} />
        {/snippet}
        {#snippet pressedIcon()}
          <Icon glyph={{ shapes: [{ ...pin, fill: 'currentColor' }] }} />
        {/snippet}
      </ToggleButton>
    </IconProvider>
  </IconProvider>
  <StatusIndicator type="success">{copy.exported}</StatusIndicator>
</SpaceBetween>`,
        `  const backupGlyphs: IconSet = {
    success: { shapes: [{ kind: 'path', d: 'M3 8l3 3 7-7' }] },
    pending: { shapes: [{ kind: 'path', d: 'M4 3h8M4 13h8M5 3v2l6 6v2M11 3v2l-6 6v2' }] },
  };

  const archiveGlyphs: IconSet = {
    success: { shapes: [{ kind: 'path', d: 'M3 8l3 3 7-7M3 14h10' }] },
  };

  const pin = { kind: 'path', d: 'M5 2h6v2l-1 1v3l2 2v1H4v-1l2-2V5L5 4V2zM8 11v3' } as const;`,
      ),
      {
        backup: 'Daily backup complete',
        verified: 'Archive verified',
        approval: 'Deletion awaiting approval',
        review: 'Retention review due',
        pin: 'Pin backup report',
        exported: 'Export complete',
      },
    ),
  }),
  Link: component('Navigate to another location with a recognizable text affordance.', {
    'In-page': localized(
      example(
        'Link',
        '<Link href="#details">{copy.jump}</Link>\n<p id="details">{copy.retention}</p>',
      ),
      { jump: 'Jump to details', retention: 'Reports are retained for 30 days.' },
    ),
    External: localized(
      example(
        'Link',
        '<Link href="https://svelte.dev/docs" external target="_blank">{copy.documentation}</Link>',
      ),
      { documentation: 'Svelte documentation' },
    ),
  }),
  List: component('Present ordered or unordered content with consistent spacing.', {
    Unordered: localized(
      example(
        'List',
        '<List><li>{copy.reports}</li><li>{copy.images}</li><li>{copy.archives}</li></List>',
      ),
      { reports: 'Reports', images: 'Images', archives: 'Archives' },
    ),
    Ordered: localized(
      example(
        'List',
        `<label><input type="checkbox" bind:checked={padded} /> {copy.padItems}</label>
<List ordered divided itemPadding={padded ? 3 : undefined}>
  <li>{copy.choose}</li>
  <li>{copy.upload}</li>
  <li>{copy.review}</li>
</List>`,
        '  let padded = $state(false);',
      ),
      {
        choose: 'Choose a file',
        upload: 'Upload it',
        review: 'Review the result',
        padItems: 'Pad list items',
      },
    ),
    Items: localized(
      example(
        'Button, Icon, List',
        `<List divided items={rules} key={(rule) => rule.id} aria-label={copy.rules}>
  {#snippet icon()}<Icon name="settings" />{/snippet}
  {#snippet content(rule)}{rule.name}{/snippet}
  {#snippet secondary(rule)}{rule.note}{/snippet}
  {#snippet actions(rule)}<Button ariaLabel={copy.editNamed.replace('{name}', () => rule.name)}>{copy.edit}</Button>{/snippet}
</List>`,
        `  const rules = $derived([
    { id: 'archive', name: copy.archive, note: copy.archiveNote },
    { id: 'expire', name: copy.expire, note: copy.expireNote },
  ]);`,
      ),
      {
        rules: 'Lifecycle rules',
        edit: 'Edit',
        editNamed: 'Edit {name}',
        archive: 'Archive logs',
        archiveNote: 'Deep-freezes readings after 30 days.',
        expire: 'Expire uploads',
        expireNote: 'Removes incomplete uploads after 7 days.',
      },
    ),
  }),
  LiveRegion: component('Announce changes without moving keyboard focus.', {
    Announcer: localized(
      example(
        'Button, LiveRegion, createAnnouncer',
        '<LiveRegion {announcer} />\n<Button onclick={() => announcer.announce(copy.announce)}>{copy.refresh}</Button>',
        '  const announcer = createAnnouncer();',
      ),
      { announce: 'Reports refreshed', refresh: 'Refresh reports' },
    ),
    'Visible status': localized(
      example(
        'Button, LiveRegion',
        "<Button onclick={() => (selected = Math.min(selected + 1, 3))}>{copy.select}</Button>\n<LiveRegion>{copy.status.replace('{selected}', () => String(selected))}</LiveRegion>",
        '  let selected = $state(0);',
      ),
      { select: 'Select a report', status: '{selected} of 3 reports selected' },
    ),
  }),
  LoadingState: component(
    'Show that content is on its way.',
    localized(example('LoadingState', '<LoadingState text={copy.loading} />'), {
      loading: 'Loading reports…',
    }),
  ),
  Menu: component('Open a keyboard-accessible list of actions.', {
    Default: localized(
      example(
        'Menu',
        `<Menu label={copy.fileActions} {items} onItemClick={(id) => (action = id)} />
<p aria-live="polite">{action}</p>`,
        `  const items = $derived([{ id: 'download', text: copy.download }, { id: 'archive', text: copy.archive }]);
  let action = $state('');`,
      ),
      { fileActions: 'File actions', download: 'Download', archive: 'Archive' },
    ),
    Links: localized(
      example(
        'Menu, type MenuItem',
        `<Menu label={copy.tableHelp} {items} onItemClick={() => (showTip = true)} />
<p role="status">{showTip ? copy.tip : ''}</p>`,
        `  let showTip = $state(false);
  const items = $derived<MenuItem[]>([
    { id: 'navigation-tip', text: copy.showTip },
    { id: 'table-guide', text: copy.guide, href: '../table/overview.html' },
  ]);`,
      ),
      {
        tableHelp: 'Table help',
        showTip: 'Show navigation tip',
        tip: 'Use the arrow keys to move between rows.',
        guide: 'ResourceTable guide',
      },
    ),
    'Checkbox and radio items': localized(
      example(
        'Menu, type MenuGroup, type MenuItem',
        `<Menu label={copy.view} {items} onItemClick={change} />`,
        `  let wrap = $state(true);
  let size = $state('medium');
  const items: (MenuItem | MenuGroup)[] = $derived([
    { id: 'refresh', text: copy.refresh },
    { id: 'options', items: [{ id: 'wrap', text: copy.wrap, kind: 'checkbox', checked: wrap }] },
    {
      id: 'size',
      text: copy.textSize,
      items: [
        { id: 'small', text: copy.small, kind: 'radio', checked: size === 'small' },
        { id: 'medium', text: copy.medium, kind: 'radio', checked: size === 'medium' },
      ],
    },
  ]);
  function change(id: string) {
    if (id === 'wrap') {
      wrap = !wrap;
    } else if (id !== 'refresh') {
      size = id;
    }
  }`,
      ),
      {
        view: 'View',
        refresh: 'Refresh',
        wrap: 'Wrap lines',
        textSize: 'Text size',
        small: 'Small',
        medium: 'Medium',
      },
    ),
    'Icons, swatches and shortcuts': localized(
      example(
        'Menu, type MenuGroup, type MenuItem',
        `<Menu label={copy.edit} {items} onItemClick={run} />
<p aria-live="polite">{action}</p>`,
        `  let colour = $state('red');
  let action = $state('');
  const items: (MenuItem | MenuGroup)[] = $derived([
    { id: 'undo', text: copy.undo, shortcut: 'Ctrl+Z' },
    { id: 'paste', text: copy.paste, icon: 'copy', shortcut: 'Ctrl+V' },
    {
      id: 'colour',
      text: copy.colour,
      items: [
        { id: 'red', text: copy.red, kind: 'radio', checked: colour === 'red', swatch: '#d1242f' },
        { id: 'green', text: copy.green, kind: 'radio', checked: colour === 'green', swatch: '#1a7f37' },
      ],
    },
  ]);
  function run(id: string) {
    if (id === 'red' || id === 'green') {
      colour = id;
    }
    action = id;
  }`,
      ),
      { edit: 'Edit', undo: 'Undo', paste: 'Paste', colour: 'Colour', red: 'Red', green: 'Green' },
    ),
    'Icon and swatch triggers': localized(
      example(
        'Menu, type MenuItem',
        `<Menu label={copy.penTools} icon="edit" {items} onItemClick={(id) => (action = id)} />
<Menu label={copy.inkColour} ariaLabel={copy.namedInk.replace('{colour}', () => ink.text)} swatch={ink.colour} items={inkItems} onItemClick={choose} />
<p aria-live="polite">{action}</p>`,
        `  let action = $state('');
  const items: MenuItem[] = $derived([
    { id: 'pen', text: copy.pen },
    { id: 'eraser', text: copy.eraser },
  ]);
  const inks = $derived([
    { id: 'black', text: copy.black, colour: '#1f2328' },
    { id: 'blue', text: copy.blue, colour: '#0969da' },
  ]);
  let inkId = $state('black');
  const ink = $derived(inks.find((option) => option.id === inkId)!);
  const inkItems: MenuItem[] = $derived(
    inks.map(({ id, text, colour }) => ({ id, text, kind: 'radio', checked: inkId === id, swatch: colour })),
  );
  function choose(id: string) {
    inkId = id;
    action = id;
  }`,
      ),
      {
        penTools: 'Pen tools',
        inkColour: 'Ink colour',
        namedInk: 'Ink colour, {colour}',
        pen: 'Pen',
        eraser: 'Eraser',
        black: 'Black',
        blue: 'Blue',
      },
    ),
  }),
  Menubar: component(
    'Expose several related action menus with shared keyboard navigation.',
    localized(
      example(
        'Menubar',
        `<Menubar ariaLabel={copy.editor} {menus} onItemClick={(id) => (action = id)} />
<p aria-live="polite">{action}</p>`,
        `  const menus = $derived([
    { id: 'file', text: copy.file, items: [{ id: 'save', text: copy.save }] },
    { id: 'edit', text: copy.edit, items: [{ id: 'copy', text: copy.copy }] },
  ]);
  let action = $state('');`,
      ),
      { editor: 'Editor', file: 'File', save: 'Save', edit: 'Edit', copy: 'Copy' },
    ),
  ),
  NavigableGroup: component(
    'Use arrow keys to move between controls in a group.',
    localized(
      example(
        'NavigableGroup, Button',
        '<NavigableGroup ariaLabel={copy.alignment}>\n  <Button>{copy.left}</Button><Button>{copy.center}</Button><Button>{copy.right}</Button>\n</NavigableGroup>',
      ),
      { alignment: 'Text alignment', left: 'Left', center: 'Center', right: 'Right' },
    ),
  ),
  Popover: component('Reveal contextual content near a trigger.', primitives('Popover')),
  ProgressBar: component('Show determinate progress and the outcome of an operation.', {
    'In progress': localized(
      example('ProgressBar', '<ProgressBar value={45} label={copy.uploading} />'),
      { uploading: 'Uploading report' },
    ),
    Complete: localized(
      example(
        'ProgressBar',
        '<ProgressBar value={100} label={copy.upload} status="success" resultText={copy.uploaded} />',
      ),
      { upload: 'Upload', uploaded: 'Report uploaded' },
    ),
    'Error with retry': localized(
      example(
        'Button, ProgressBar',
        `<ProgressBar
  value={failed ? 40 : 0}
  label={copy.upload}
  status={failed ? 'error' : 'in-progress'}
  resultText={copy.interrupted}
>
  {#snippet resultAction()}
    <Button onclick={() => (failed = false)}>{copy.retry}</Button>
  {/snippet}
</ProgressBar>`,
        '  let failed = $state(true);',
      ),
      {
        upload: 'Upload report',
        interrupted: 'Connection lost during upload.',
        retry: 'Retry upload',
      },
    ),
  }),
  ResourceCount: component(
    'Show the number of resource records.',
    example(
      'ResourceCount',
      "<ResourceCount records={[{ id: 'report', value: 'Report' }, { id: 'index', value: 'Index' }]} />",
    ),
  ),
  SegmentedControl: component('Choose one of several tightly related options.', {
    'Text segments': primitives('SegmentedControl'),
    'Icon segments': primitives('SegmentedControlIcons'),
  }),
  SpaceBetween: component('Apply even spacing between adjacent items.', {
    Horizontal: localized(
      example(
        'SpaceBetween, Button',
        '<SpaceBetween direction="horizontal"><Button>{copy.back}</Button><Button>{copy.next}</Button></SpaceBetween>',
      ),
      { back: 'Back', next: 'Next' },
    ),
    Vertical: localized(
      example(
        'SpaceBetween, Button',
        '<SpaceBetween><Button>{copy.upload}</Button><Button>{copy.download}</Button></SpaceBetween>',
      ),
      { upload: 'Upload', download: 'Download' },
    ),
  }),
  Spinner: component('Indicate an indeterminate wait.', {
    Inline: localized(example('Spinner', '<p><Spinner /> {copy.syncing}</p>'), {
      syncing: 'Syncing',
    }),
    Labeled: localized(example('Spinner', '<Spinner size="large" ariaLabel={copy.sync} />'), {
      sync: 'Syncing reports',
    }),
  }),
  StatusIndicator: component('Communicate a status through icon and text.', {
    Success: localized(
      example(
        'StatusIndicator',
        '<StatusIndicator type="success">{copy.available}</StatusIndicator>',
      ),
      { available: 'Available' },
    ),
    Error: localized(
      example('StatusIndicator', '<StatusIndicator type="error">{copy.failed}</StatusIndicator>'),
      { failed: 'Sync failed' },
    ),
  }),
  TextContent: component(
    'Give prose and inline elements consistent typography.',
    localized(
      example(
        'TextContent',
        "<TextContent>\n  <h3>{copy.policy}</h3>\n  <p>{#each copy.retention.split('{backup}') as part, index}{#if index}<strong>{copy.daily}</strong>{/if}{part}{/each}</p>\n</TextContent>",
      ),
      {
        policy: 'Storage policy',
        daily: 'daily backup',
        retention: 'Keep a {backup} for 30 days.',
      },
    ),
  ),
  ToggleButton: component(
    'Turn a toolbar action on or off while showing its pressed state.',
    localized(
      example(
        'ToggleButton',
        '<ToggleButton bind:pressed>{copy.wrap}</ToggleButton>\n<p>{pressed ? copy.on : copy.off}</p>',
        '  let pressed = $state(false);',
      ),
      { wrap: 'Word wrap', on: 'On', off: 'Off' },
    ),
  ),
  Tooltip: component('Describe a control on hover or keyboard focus.', {
    Default: localized(
      example(
        'Tooltip, Button, HieloLocale, useHieloLocale',
        `<label>
  {copy.descriptionLocale}
  <select bind:value={locale}>
    <option value={undefined}>{copy.currentLocale}</option>
    <option value="de-DE">de-DE</option>
  </select>
</label>
<span lang={descriptionLanguage}>
  <HieloLocale {locale}>
    <Tooltip text={description}>
      {#snippet children(trigger)}
        <Button {...trigger} lang={parentLocale.locale}>{copy.refresh}</Button>
      {/snippet}
    </Tooltip>
  </HieloLocale>
</span>`,
        `  import { IString } from '@wolfmcnally/istring';

  const parentLocale = useHieloLocale();
  const germanDescription = 'Aktualisiert die Ressourcenliste';
  const description = new IString({
    variants: {
      'en-US': 'Refresh the resource list',
      'de-DE': germanDescription,
    },
  });
  let locale = $state<string>();
  const descriptionLanguage = $derived(
    description.get(locale ?? parentLocale.locale) === germanDescription ? 'de-DE' : 'en-US',
  );`,
      ),
      {
        descriptionLocale: 'Description locale',
        currentLocale: 'Current locale',
        refresh: 'Refresh',
      },
      {
        currentLocale: 'primitives.truncatedText.currentLocale',
        refresh: 'manual.Button.With icon.refresh',
      },
    ),
    'Escape callback': localized(
      example(
        'Tooltip, Button, useHieloLocale',
        `<Tooltip text={copy.description} onescape={() => (dismissals += 1)}>
  {#snippet children(trigger)}<Button {...trigger}>{copy.refresh}</Button>{/snippet}
</Tooltip>
<p>{copy.dismissed.replace('{count}', () => locale.format.number(dismissals))}</p>`,
        `  const locale = useHieloLocale();
  let dismissals = $state(0);`,
      ),
      {
        description: 'Refresh the resource list',
        refresh: 'Refresh',
        dismissed: 'Escape dismissed the tooltip {count} times',
      },
      { refresh: 'manual.Button.With icon.refresh' },
    ),
    'Separate positioning anchor': localized(
      example(
        'Tooltip, Button',
        `<div
  style="display: flex; flex-wrap: wrap; align-items: center; gap: var(--hielo-space-4); padding-block-start: var(--hielo-space-6)"
>
  <span bind:this={preview}>{copy.preview}</span>
  <Tooltip text={copy.description} positioningAnchor={preview}>
    {#snippet children(trigger)}
      <Button {...trigger}>{copy.help}</Button>
    {/snippet}
  </Tooltip>
</div>`,
        '  let preview = $state<HTMLElement>();',
      ),
      {
        preview: 'Resource preview',
        description: 'Shows the resource before saving',
        help: 'Preview help',
      },
    ),
    'Live positioning anchor': primitives('Tooltip'),
  }),
  TruncatedText: component(
    'Fit long text into a small space while keeping the full value available.',
    primitives('TruncatedText'),
  ),
  Autosuggest: component('Suggest possibilities while allowing a custom value.', {
    Default: localized(
      field('Autosuggest', '{options} placeholder={copy.placeholder}', selection),
      {
        label: 'Region',
        placeholder: 'Start typing',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
    ),
    'Custom empty text': localized(
      field(
        'Autosuggest',
        '{options} emptyText={copy.empty} placeholder={copy.placeholder}',
        selection,
      ),
      {
        label: 'Region',
        placeholder: 'Start typing',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
        empty: 'No regions match. Enter a code such as <region-code>.',
      },
    ),
    'Entered text': localized(
      field(
        'Autosuggest',
        '{options} enteredTextLabel={(text) => copy.entered.replace("{text}", () => text)} placeholder={copy.placeholder}',
        selection,
      ),
      {
        label: 'Region',
        placeholder: 'Start typing',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
        entered: 'Use "{text}"',
      },
    ),
    'Large option list': localized(
      example(
        'Autosuggest, Button, FormField',
        `<FormField label={copy.label}>
  <Autosuggest
    {options}
    virtualization={{ height: '16rem' }}
    emptyText={copy.empty}
    enteredTextLabel={(text) => copy.entered.replace('{text}', () => text)}
  >
    {#snippet dropdownFooter()}
      <Button type="button" onclick={() => (refreshed = true)}>{copy.refresh}</Button>
    {/snippet}
  </Autosuggest>
</FormField>`,
        `  let refreshed = $state(false);
  const options = $derived([
    ...(refreshed ? [{ value: 'agent', label: copy.label }] : []),
    ...Array.from({ length: 1000 }, (_, index) => {
      const number = String(index + 1);
      return { value: 'agent-' + number, label: copy.agentName.replace('{number}', () => number) };
    }),
  ]);`,
      ),
      {
        label: 'Build agent',
        empty: 'No build agents match. Enter an agent code.',
        entered: 'Use "{text}"',
        agentName: 'Build agent {number}',
        refresh: 'Refresh agent directory',
      },
    ),
  }),
  ControlGroup: component('Place related independent controls under one visible label.', {
    Default: localized(
      example(
        'Checkbox, ControlGroup, FormField',
        `<FormField label={copy.notifications} group>
  <ControlGroup>
    <Checkbox label={copy.email} />
    <Checkbox label={copy.sms} />
  </ControlGroup>
</FormField>`,
      ),
      { notifications: 'Notifications', email: 'Email', sms: 'Text message' },
    ),
    Horizontal: localized(
      example(
        'Button, Checkbox, ControlGroup, FormField',
        `<FormField label={copy.notifications} group>
  <ControlGroup direction="horizontal" joined>
    <Checkbox label={copy.email} />
    <Checkbox label={copy.sms} />
    <Checkbox label={copy.push} />
    {#snippet action()}
      <Button type="button" onclick={() => (showGuidance = true)}>{copy.help}</Button>
    {/snippet}
  </ControlGroup>
</FormField>
{#if showGuidance}
  <p>{copy.guidance}</p>
{/if}`,
        '  let showGuidance = $state(false);',
      ),
      {
        notifications: 'Notifications',
        email: 'Email',
        sms: 'Text message',
        push: 'Push notification',
        help: 'Notification help',
        guidance: 'Choose where you want to receive notifications.',
      },
    ),
  }),
  DateInput: component('Enter a date or a month as text with date validation.', {
    Day: validatedDateField('Day', 'name="start"'),
    Month: validatedDateField('Month', 'name="billing" granularity="month"'),
  }),
  DatePicker: component('Choose a date from a calendar or type it directly.', {
    Empty: localized(field('DatePicker'), { label: 'Start date' }),
    Prefilled: localized(field('DatePicker', 'bind:value', "  let value = $state('2026-11-25');"), {
      label: 'Start date',
    }),
  }),
  DateRangePicker: component('Choose a relative time window or an absolute date range.', {
    Default: localized(
      example(
        'DateRangePicker, FormField',
        '<FormField label={copy.period} group>\n  <DateRangePicker timeZone="UTC" />\n</FormField>',
      ),
      { period: 'Report period' },
    ),
    'Date-only range': localized(
      example(
        'DateRangePicker, FormField, type DateRange',
        `<FormField label={copy.reportDates} group>
  <DateRangePicker dateOnly timeZone="America/New_York" bind:value={range} />
</FormField>`,
        `  let range = $state<DateRange>({
    type: 'absolute',
    start: '2026-03-08T00:00',
    end: '2026-03-09T23:59',
  });`,
      ),
      { reportDates: 'Report dates' },
    ),
  }),
  FileDropzone: component(
    'Accept files dragged from the operating system.',
    example(
      'FileDropzone',
      '<FileDropzone ondrop={(files) => (names = files.map((file) => file.name))} />\n<p aria-live="polite">{names.join(\', \')}</p>',
      '  let names: string[] = $state([]);',
    ),
  ),
  FileInput: component('Open the system file picker.', {
    'One file': localized(field('FileInput'), { label: 'Report' }),
    'Multiple files': localized(field('FileInput', 'multiple accept=".csv"'), { label: 'Reports' }),
  }),
  FileTokenGroup: component(
    'List selected files, with removal controls and feedback.',
    example(
      'FileTokenGroup',
      '<FileTokenGroup {files} onremove={(index) => files.splice(index, 1)} />',
      "  let files = $state([new File(['Quarter,Total'], 'report.csv')]);",
    ),
  ),
  FileUpload: component('Combine file picking, drag and drop, and file validation.', {
    'Single file': localized(field('FileUpload', 'accept=".csv"'), { label: 'Report' }),
    'Multiple files': localized(field('FileUpload', 'accept=".csv" multiple maxFiles={3}'), {
      label: 'Reports',
    }),
    'Playground form': primitives('FileUpload'),
  }),
  Form: component('Group fields, submit actions, and form-level feedback.', {
    Default: localized(
      example(
        'Button, Form, FormField, Header, Input',
        `<Form aria-labelledby="report-heading" onsubmit={(event) => { event.preventDefault(); saved = true; }}>
  {#snippet header()}<Header level={3} headingId="report-heading">{copy.reportName}</Header>{/snippet}
  <FormField label={copy.reportName}><Input name="name" required /></FormField>
  {#snippet actions()}<Button type="submit" variant="primary">{copy.save}</Button>{/snippet}
</Form>
<p aria-live="polite">{saved ? copy.saved : ''}</p>`,
        '  let saved = $state(false);',
      ),
      { reportName: 'Report name', save: 'Save', saved: 'Report saved.' },
    ),
    'Submission blocked': localized(
      example(
        'Button, Form, FormField, Input',
        `<Form error={blocked ? copy.refusal : undefined} errorIconAriaLabel={copy.icon} onsubmit={(event) => { event.preventDefault(); blocked = true; }}>
  <FormField label={copy.reportName}><Input name="name" required /></FormField>
  {#snippet actions()}<Button type="submit" variant="primary">{copy.save}</Button>{/snippet}
</Form>`,
        '  let blocked = $state(false);',
      ),
      {
        reportName: 'Report name',
        save: 'Save',
        icon: 'Submission blocked',
        refusal: 'You need permission to save this report. Ask a station administrator for access.',
      },
    ),
  }),
  FormField: component('Give a control its label, help text, and validation messages.', {
    Help: localized(
      example(
        'FormField, Input',
        '<FormField label={copy.stationName} constraint={copy.lowercase}><Input name="station" /></FormField>',
      ),
      { stationName: 'Station name', lowercase: 'Use lowercase letters.' },
    ),
    Error: localized(
      example(
        'FormField, Input',
        '<FormField label={copy.stationName} error={copy.used}><Input value="reports" /></FormField>',
      ),
      { stationName: 'Station name', used: 'This name is already in use.' },
    ),
    'Independent controls': localized(
      example(
        'FormField, Input',
        `<FormField
  label={copy.folder}
  controlId="archive-folder"
  description={copy.storage}
  constraint={copy.noSlashes}
>
  <Input name="folder" value="reports" />
  {#snippet secondaryControl()}
    <FormField label={copy.prefix} description={copy.beforeDate}>
      <Input name="prefix" value="weekly" />
    </FormField>
  {/snippet}
</FormField>`,
      ),
      {
        folder: 'Archive folder',
        storage: 'Where the scheduled report is stored.',
        noSlashes: 'Use a folder name without slashes.',
        prefix: 'File prefix',
        beforeDate: 'Added before the date in each filename.',
      },
    ),
  }),
  Input: component('Collect a single line of text.', {
    Text: localized(field('Input', 'placeholder="Ada Li"'), { label: 'Display name' }),
    Email: localized(field('Input', 'type="email" placeholder="you@example.com"'), {
      label: 'Email address',
    }),
    'With prefix and suffix': localized(
      example(
        'Button, FormField, Input',
        `<form onsubmit={submit}>
  <FormField label={copy.budget} description={copy.description} controlId="monthly-budget" inlineLabel>
    <Input name="budget" type="number" inputmode="decimal" step={0.25} bind:value={budget} required clearLabel={copy.clear}>
      {#snippet prefixContent()}<span aria-hidden="true">$</span>{/snippet}
      {#snippet suffixContent()}<span aria-hidden="true">{copy.monthly}</span>{/snippet}
    </Input>
  </FormField>
  <Button type="submit">{copy.submit}</Button>
  <Button type="reset">{copy.reset}</Button>
</form>
<p aria-live="polite">{copy.submitted.replace('{value}', () => submitted ?? copy.none)}</p>`,
        `  let budget = $state('25');
  let submitted = $state<string | null>(null);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    submitted = budget;
  }`,
      ),
      {
        budget: 'Monthly budget',
        description: 'Enter an amount in US dollars per month.',
        clear: 'Clear budget',
        monthly: '/ month',
        submit: 'Submit',
        reset: 'Reset',
        submitted: 'Submitted value: {value}',
        none: 'none',
      },
    ),
  }),
  Multiselect: component('Choose several options and review selections as tokens.', {
    Default: localized(
      field('Multiselect', '{options} placeholder={copy.placeholder}', selection),
      {
        label: 'Regions',
        placeholder: 'Choose regions',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
    ),
    Searchable: localized(
      field(
        'Multiselect',
        '{options} filtering="auto" enableSelectAll placeholder={copy.placeholder}',
        selection,
      ),
      {
        label: 'Regions',
        placeholder: 'Find regions',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
    ),
    'Windowed sampling sites': localized(
      example(
        'FormField, Multiselect',
        `<FormField label={copy.label}>
  <Multiselect {options} virtualization={{ height: '176px', overscan: 2 }} />
</FormField>`,
        `  const options = $derived(Array.from({ length: 60 }, (_, index) => {
    const number = index + 1;
    return { value: 'site-' + number, label: copy.site.replace('{number}', () => String(number)) };
  }));`,
      ),
      { label: 'Sampling sites', site: 'Site {number}' },
    ),
    'Selection shown separately': localized(
      example(
        'Button, FormField, Multiselect, useHieloLocale, type ChoiceOption',
        `<form>
  <FormField label={copy.label}>
    <Multiselect {options} bind:selected hideTokens />
  </FormField>
  <p>{copy.summary.replace('{regions}', () => list.format(selected.map(({ value }) => options.find((option) => option.value === value)?.label ?? value)) || copy.none)}</p>
  <Button type="reset">{copy.reset}</Button>
</form>`,
        `  const locale = useHieloLocale();
  const list = $derived(new Intl.ListFormat(locale.format.locale));
  const options = [
    { value: 'east', get label() { return copy.east; } },
    { value: 'west', get label() { return copy.west; } },
    { value: 'eu', get label() { return copy.europe; } },
  ];
  let selected = $state<readonly ChoiceOption[]>(options.slice(0, 2));`,
      ),
      {
        label: 'Backup regions',
        summary: 'Backup destinations: {regions}',
        reset: 'Reset regions',
        none: 'None',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
      {
        none: 'manual.sample.none',
        east: 'manual.OptionList.Default.east',
        west: 'manual.OptionList.Default.west',
        europe: 'manual.OptionList.Default.europe',
      },
    ),
  }),
  OptionList: component('Display choices in a standalone keyboard-accessible list.', {
    Default: localized(
      example(
        'OptionList',
        '<OptionList entries={options} ariaLabel={copy.label} bind:value />',
        selection + '\n  let value = $state<string>();',
      ),
      { label: 'Regions', east: 'US East', west: 'US West', europe: 'Europe' },
    ),
    'Region codes': localized(
      example(
        'OptionList, type ChoiceOption',
        `<OptionList entries={options} ariaLabel={copy.label} bind:value>
  {#snippet optionContent(option: ChoiceOption)}
    <small>{codes[option.value]}</small>
  {/snippet}
</OptionList>
<p>{copy.chosen.replace('{value}', () => codes[value ?? ''] ?? '')}</p>`,
        `  const codes: Record<string, string> = { east: 'IAD', west: 'PDX', eu: 'FRA', qc: 'YUL' };
  const options = $derived([
    { value: 'east', label: copy.east },
    { value: 'west', label: copy.west, disabled: true, disabledReason: copy.maintenance },
    { value: 'eu', label: copy.europe },
    { value: 'qc', label: 'Québec', description: 'Région de l’est du Canada', lang: 'fr-CA' },
  ]);
  let value = $state<string | undefined>('east');`,
      ),
      {
        label: 'Regions',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
        maintenance: 'Unavailable during maintenance',
        chosen: 'Chosen: {value}',
      },
    ),
    'Loading and retry': localized(
      example(
        'Button, OptionList, type ChoiceStatus',
        `<OptionList
  entries={status === undefined ? regions : []}
  ariaLabel={copy.available}
  bind:value
  {status}
  errorText={copy.error}
  onretry={() => load(false)}
/>
<Button type="button" onclick={() => load(true)}>{copy.fail}</Button>
<p>{copy.chosen.replace('{region}', () => regions.find((region) => region.value === value)?.label ?? copy.none)}</p>`,
        `  const regions = [
    { value: 'east', get label() { return copy.east; } },
    { value: 'west', get label() { return copy.west; } },
    { value: 'eu', get label() { return copy.europe; } },
  ];
  let value = $state<string | undefined>('east');
  let status = $state<ChoiceStatus>();
  let timer: ReturnType<typeof setTimeout> | undefined;

  function load(fail: boolean) {
    clearTimeout(timer);
    status = 'loading';
    timer = setTimeout(() => (status = fail ? 'error' : undefined), 650);
  }

  $effect(() => () => clearTimeout(timer));`,
      ),
      {
        available: 'Available regions',
        error: 'The region directory could not be loaded.',
        fail: 'Simulate failed refresh',
        chosen: 'Chosen region: {region}',
        none: 'None',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
      {
        none: 'manual.sample.none',
        east: 'manual.OptionList.Default.east',
        west: 'manual.OptionList.Default.west',
        europe: 'manual.OptionList.Default.europe',
      },
    ),
    'Long list': localized(
      example(
        'OptionList',
        `<OptionList entries={agents} ariaLabel={copy.agents} bind:value virtualization={{ height: '12rem' }} />
<p>{copy.chosen.replace('{value}', () => value ?? copy.none)}</p>`,
        `  // Page Up and Page Down move by the visible list height.
  const agents = $derived(Array.from({ length: 200 }, (_, index) => {
    const number = String(index + 1).padStart(3, '0');
    return { value: \`agent-\${number}\`, label: copy.agent.replace('{number}', () => number) };
  }));
  let value = $state<string>();`,
      ),
      { agents: 'Build agents', chosen: 'Chosen: {value}', agent: 'Agent {number}', none: 'none' },
    ),
  }),
  RadioGroup: component('Choose one visible option from a set.', {
    Default: localized(
      example(
        'FormField, RadioGroup',
        '<a href="#sample-reading-state">{copy.readingState}</a>\n<FormField label={copy.readingState} group controlId="sample-reading-state">\n  <RadioGroup {options} value="raw" />\n</FormField>',
        "  const options = $derived([{ value: 'raw', label: copy.raw }, { value: 'deep-frozen', label: copy.deepFrozen }]);",
      ),
      { readingState: 'Reading state', raw: 'Raw', deepFrozen: 'Deep-frozen' },
    ),
    'Standalone fragment': localized(
      example(
        'RadioGroup',
        `<a href="#sample-standalone-reading-state">{copy.readingState}</a>
<RadioGroup id="sample-standalone-reading-state" ariaLabel={copy.readingState} {options} value="raw" />`,
        "  const options = $derived([{ value: 'raw', label: copy.raw }, { value: 'deep-frozen', label: copy.deepFrozen }]);",
      ),
      { readingState: 'Reading state', raw: 'Raw', deepFrozen: 'Deep-frozen' },
    ),
  }),
  Select: component('Choose a single option from a dropdown.', {
    Default: localized(field('Select', '{options} placeholder={copy.placeholder}', selection), {
      label: 'Region',
      placeholder: 'Choose a region',
      east: 'US East',
      west: 'US West',
      europe: 'Europe',
    }),
    'Compact and read-only': localized(
      example(
        'FormField, Select',
        `<form>
  <FormField label={copy.label}>
    <Select {options} name="region" compact selected={options[0]} />
  </FormField>
  <FormField label={copy.destination}>
    <Select {options} name="destination" readonly selected={options[2]} />
  </FormField>
</form>`,
        selection,
      ),
      {
        label: 'Region',
        destination: 'Destination region',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
    ),
    Searchable: localized(
      field('Select', '{options} filtering="auto" placeholder={copy.placeholder}', selection),
      {
        label: 'Region',
        placeholder: 'Find a region',
        east: 'US East',
        west: 'US West',
        europe: 'Europe',
      },
    ),
    'Long list': localized(
      example(
        'Select, FormField, type ChoiceOption',
        `<FormField label={copy.host}>
  <Select options={hosts} bind:selected virtualization={{ height: '12rem' }}>
    {#snippet dropdownHeader()}<small>{copy.fleet}</small>{/snippet}
    {#snippet dropdownFooter()}<small>{copy.count}</small>{/snippet}
  </Select>
</FormField>
<p>{copy.chosen.replace('{value}', () => selected?.value ?? copy.none)}</p>`,
        `  // Only the hosts in and near view are rendered; End reaches the last.
  const hosts = Array.from({ length: 200 }, (_, index) => {
    const label = \`host-\${String(index + 1).padStart(3, '0')}\`;
    return { value: label, label };
  });
  let selected = $state<ChoiceOption>();`,
      ),
      {
        host: 'Host',
        fleet: 'Fleet hosts',
        count: '200 hosts in this account.',
        chosen: 'Chosen: {value}',
        none: 'none',
      },
    ),
  }),
  Slider: component('Adjust a number along a bounded range.', {
    Editable: localized(
      example(
        'FormField, Slider',
        "<FormField label={copy.retention}>\n  <Slider bind:value min={0} max={30} />\n</FormField>\n<p>{copy.days.replace('{value}', () => String(value))}</p>",
        '  let value = $state(10);',
      ),
      { retention: 'Retention days', days: '{value} days' },
    ),
    'Read-only': localized(
      example(
        'FormField, Slider',
        '<FormField label={copy.retention} description={copy.policy}>\n  <Slider value={30} min={0} max={30} readonly />\n</FormField>',
      ),
      { retention: 'Retention days', policy: "Set by your organization's policy." },
    ),
    'Tick marks': localized(
      example(
        'FormField, Slider',
        '<FormField label={copy.replicas}>\n  <Slider bind:value min={1} max={5} tickMarks />\n</FormField>',
        '  let value = $state(3);',
      ),
      { replicas: 'Replicas' },
    ),
    'Ticks and reference': localized(
      example(
        'Checkbox, FormField, Slider',
        `<FormField label={copy.replicas}>
  <Slider
    bind:value
    min={1}
    max={10}
    step={2}
    tickMarks
    {hideFillLine}
    referenceValues={[{ value: 6, label: copy.target }]}
  />
</FormField>
<Checkbox label={copy.hideFill} bind:checked={hideFillLine} />`,
        `  let value = $state(5);
  let hideFillLine = $state(false);`,
      ),
      { replicas: 'Replicas', target: 'Planning target', hideFill: 'Hide track fill' },
      { replicas: 'manual.Slider.Tick marks.replicas' },
    ),
  }),
  Textarea: component(
    'Collect several lines of text.',
    localized(field('Textarea', 'placeholder={copy.placeholder} rows={3}'), {
      label: 'Notes',
      placeholder: 'Add a note',
    }),
  ),
  TimeInput: component('Enter and validate a time of day.', {
    Default: example(
      'FormField, TimeInput',
      `<FormField label={labels.label ?? 'Start time'} constraint={labels.clockConstraint ?? 'HH:MM, 24-hour'}
  error={invalid ? (labels.invalidTime ?? 'Enter a valid time.') : undefined}>
  <TimeInput value="09:30" onchange={(time) => (invalid = time === null)} />
</FormField>`,
      `  let { labels = {} }: { labels?: { label?: string; clockConstraint?: string; invalidTime?: string } } = $props();
  let invalid = $state(false);`,
    ),
    'AM and PM input': localized(
      example(
        'FormField, TimeInput',
        `<FormField label={copy.clockTime} constraint={copy.clockConstraint}
  error={committed === null ? copy.invalidTime : undefined}>
  <TimeInput value="14:30" acceptAmPm onchange={(time) => (committed = time)} />
</FormField>
<output>{committed ?? ''}</output>`,
        '  let committed = $state<string | null>();',
      ),
      {
        clockTime: 'Appointment time',
        clockConstraint: 'Enter a time such as 1:05 PM.',
        invalidTime: 'Enter a valid time.',
      },
    ),
  }),
  Toggle: component(
    'Switch a setting between on and off.',
    localized(field('Toggle', 'bind:checked', '  let checked = $state(true);'), {
      label: 'Automatic backups',
    }),
  ),
  TokenGroup: component(
    'Show removable choices as compact tokens.',
    localized(
      example(
        'TokenGroup',
        '<TokenGroup items={tokens.filter((token) => !dismissed.includes(token.id))} label={copy.regions} outerPadding ondismiss={(id) => (dismissed = [...dismissed, id])} />',
        "  let dismissed: string[] = $state([]);\n  const tokens = $derived([{ id: 'east', label: copy.east }, { id: 'west', label: copy.west }]);",
      ),
      { regions: 'Regions', east: 'US East', west: 'US West' },
    ),
  ),
  BreadcrumbGroup: component(
    'Show the current location and links to its ancestors.',
    localized(
      example(
        'BreadcrumbGroup',
        `<BreadcrumbGroup items={[
  { text: copy.resources, href: '#resources' },
  { text: copy.reports, href: '#reports' },
]} />
<p id="resources">{copy.storage}</p>`,
      ),
      { resources: 'Resources', reports: 'Reports', storage: 'Storage resources' },
    ),
  ),
  Drawer: component(
    'Open a complementary panel for details or actions.',
    localized(
      example(
        'Button, Drawer',
        "<Button onclick={() => (open = true)}>{copy.view}</Button>\n<Drawer bind:open header={copy.report}>{copy.owner.replace('{name}', () => 'Ada Li')}</Drawer>",
        '  let open = $state(false);',
      ),
      { view: 'View details', report: 'Report details', owner: 'Owner: {name}' },
    ),
  ),
  ExpandableSection: component('Let readers reveal optional information in place.', {
    Collapsed: localized(
      example(
        'ExpandableSection',
        '<ExpandableSection header={copy.advanced}>{copy.backup}</ExpandableSection>',
      ),
      { advanced: 'Advanced settings', backup: 'Keep a daily backup.' },
    ),
    Expanded: localized(
      example(
        'ExpandableSection',
        '<ExpandableSection header={copy.advanced} expanded>{copy.backup}</ExpandableSection>',
      ),
      { advanced: 'Advanced settings', backup: 'Keep a daily backup.' },
    ),
    'With description and actions': localized(
      example(
        'ExpandableSection, Button',
        `<ExpandableSection header={copy.backups}>
  {#snippet headerDescription()}{copy.retention}{/snippet}
  {#snippet headerActions()}
    <Button onclick={() => (copies += 1)}>{copy.backup}</Button>
  {/snippet}
  <p>{copy.count.replace('{count}', () => String(copies))}</p>
</ExpandableSection>`,
        '  let copies = $state(0);',
      ),
      {
        backups: 'Backups',
        retention: 'Copies kept for 30 days.',
        backup: 'Back up now',
        count: 'Copies made: {count}',
      },
    ),
  }),
  KeyValuePairs: component('Pair labels with values in a responsive details view.', {
    Default: localized(
      example(
        'KeyValuePairs',
        '<KeyValuePairs items={[{ label: copy.readingState, value: copy.raw }, { label: copy.region, value: copy.east }]} />',
      ),
      { readingState: 'Reading state', raw: 'Raw', region: 'Region', east: 'US East' },
    ),
    Grouped: localized(
      example(
        'KeyValuePairs',
        `<KeyValuePairs ariaLabel={copy.configuration} minColumnWidth="8rem" items={[
  { label: copy.readingState, value: copy.raw },
  { title: copy.access, items: [
    { label: copy.visibility, value: copy.private },
    { label: copy.encryption, value: copy.enabled },
  ] },
]} />`,
      ),
      {
        configuration: 'Station configuration',
        readingState: 'Reading state',
        raw: 'Raw',
        access: 'Access',
        visibility: 'Visibility',
        private: 'Private',
        encryption: 'Encryption',
        enabled: 'Enabled',
      },
    ),
  }),
  SplitPanel: component(
    'Show a resizable detail panel alongside primary content.',
    localized(
      example(
        'SplitPanel',
        `<SplitPanel header={copy.report} size={180} minSize={140} mainMinSize={120}>
  <p>{copy.reports}</p>
  {#snippet panel()}<p>{copy.owner.replace('{name}', () => 'Ada Li')}</p>{/snippet}
</SplitPanel>`,
      ),
      { report: 'Report details', reports: 'Reports', owner: 'Owner: {name}' },
    ),
  ),
  Tabs: component('Switch among related views without navigating away.', {
    Default: localized(
      example(
        'Tabs',
        `{#snippet overview()}<p>{copy.published}</p>{/snippet}
{#snippet activity()}<p>{copy.recent}</p>{/snippet}
<p>{copy.choose}</p>
<Tabs ariaLabel={copy.report} tabs={[
  { id: 'overview', label: copy.overview, content: overview },
  { id: 'activity', label: copy.activity, content: activity },
]} />`,
      ),
      {
        published: 'Published reports appear here.',
        recent: 'No recent activity.',
        choose: 'Choose a view of the report.',
        report: 'Report',
        overview: 'Overview',
        activity: 'Activity',
      },
    ),
    'With actions': localized(
      example(
        'Tabs, Button',
        `{#snippet overview()}<p>{copy.published}</p>{/snippet}
{#snippet activity()}<p>{(refreshes === 1 ? copy.refreshOne : copy.refreshMany).replace('{count}', () => String(refreshes))}</p>{/snippet}
<Tabs ariaLabel={copy.report} tabs={[
  { id: 'overview', label: copy.overview, content: overview },
  { id: 'activity', label: copy.activity, content: activity },
]}>
  {#snippet actions()}<Button onclick={() => (refreshes += 1)}>{copy.refresh}</Button>{/snippet}
</Tabs>`,
        '  let refreshes = $state(0);',
      ),
      {
        published: 'Published reports appear here.',
        refreshOne: 'Refreshed {count} time.',
        refreshMany: 'Refreshed {count} times.',
        report: 'Report',
        overview: 'Overview',
        activity: 'Activity',
        refresh: 'Refresh',
      },
    ),
    'Without panel padding': localized(
      example(
        'Tabs',
        `{#snippet overview()}<div style="padding-block: var(--hielo-space-2)">{copy.published}</div>{/snippet}
{#snippet activity()}<div style="padding-block: var(--hielo-space-2)">{copy.recent}</div>{/snippet}
<Tabs ariaLabel={copy.report} panelPadding="none" keyboardActivationMode="manual" tabs={[
  { id: 'overview', label: copy.overview, content: overview },
  { id: 'activity', label: copy.activity, content: activity },
]} />`,
      ),
      {
        published: 'Published reports appear here.',
        recent: 'No recent activity.',
        report: 'Report',
        overview: 'Overview',
        activity: 'Activity',
      },
    ),
    'Fit height': localized(
      example(
        'Tabs, Button',
        `{#snippet summary()}<p>{copy.published}</p><p>{copy.count.replace('{count}', () => String(refreshes))}</p>{/snippet}
{#snippet activity()}
  <p>{copy.count.replace('{count}', () => String(refreshes))}</p>
  {#each Array.from({ length: 20 }, (_, i) => i + 1) as entry (entry)}
    <p>{copy.entry.replace('{entry}', () => String(entry))}</p>
  {/each}
{/snippet}
<div style="block-size: 16rem">
  <Tabs ariaLabel={copy.fitted} fitHeight keyboardActivationMode="manual" tabs={[
    { id: 'summary', label: copy.summary, content: summary },
    { id: 'activity', label: copy.activity, content: activity },
  ]}>
    {#snippet actions()}<Button onclick={() => (refreshes += 1)}>{copy.refresh}</Button>{/snippet}
  </Tabs>
</div>`,
        '  let refreshes = $state(0);',
      ),
      {
        published: 'Published reports appear here.',
        count: 'Refresh count: {count}',
        entry: 'Activity entry {entry}',
        fitted: 'Fitted report',
        summary: 'Summary',
        activity: 'Recent activity',
        refresh: 'Refresh report',
      },
    ),
  }),
  ItemCard: component(
    'Describe one resource in a card with optional actions and sections.',
    localized(
      example(
        'ItemCard, Badge',
        `<ItemCard>
  {#snippet title()}{copy.title}{/snippet}
  <p>reports.csv</p>
  <Badge tone="success">{copy.ready}</Badge>
</ItemCard>`,
      ),
      { title: 'Monthly report', ready: 'Ready' },
    ),
  ),
};

const sampleKeys = (keys) => Object.fromEntries(keys.map((key) => [key, `manual.sample.${key}`]));
const sampleRegions = { east: 'US East', west: 'US West' };
const sampleRegionKeys = {
  east: 'manual.OptionList.Default.east',
  west: 'manual.OptionList.Default.west',
};
const reportDefaults = { report: 'Report', index: 'Index', archive: 'Archive', ...sampleRegions };
const reportKeys = {
  report: 'manual.Tabs.Default.report',
  archive: 'manual.sample.archive',
  ...sampleKeys(['index']),
  ...sampleRegionKeys,
};
const treeDefaults = { reports: 'Reports', monthly: 'Monthly report', archive: 'Archive' };
const treeKeys = {
  reports: 'manual.ResourceTable.Sortable table.reports',
  monthly: 'manual.ItemCard.Default.title',
  archive: 'manual.sample.archive',
};

const records = `  const records = [
    { id: 'report', value: { get name() { return copy.report; }, region: 'east' as const } },
    { id: 'index', value: { get name() { return copy.index; }, region: 'west' as const } },
    { id: 'archive', value: { get name() { return copy.archive; }, region: 'east' as const } },
  ];`;
const columns = `  type Report = (typeof records)[number]['value'];
  const columns = [
    { id: 'name', get header() { return copy.name; }, value: (item: Report) => item.name, rowHeader: true },
    { id: 'region', get header() { return copy.region; }, value: (item: Report) => item.region, text: (item: Report) => copy[item.region] },
  ];`;
const properties = (label) => `  const properties = $derived([{
    property: 'region', label: ${label}, kind: 'option' as const,
    options: [{ value: 'east', label: copy.east }, { value: 'west', label: copy.west }],
  }]);`;
const tree = `  const records = [
    { id: 'reports', value: 'Reports', hasChildren: true },
    { id: 'monthly', value: 'Monthly report', parentId: 'reports' },
    { id: 'archive', value: 'Archive', hasChildren: true },
  ];`;

function collectionExample(imports, body, options = '', extra = '', connect = true) {
  return example(
    `${imports}, columnData`,
    body,
    `  import { createResourceCollection } from '@wolfmcnally/hielo/state';

${records}
${columns}
${extra ? extra + '\n' : ''}  const collection = createResourceCollection({
    local: { records: () => records, ...columnData(columns) },${options ? '\n    ' + options : ''}
  });${connect ? '\n  $effect(() => collection.connect());' : ''}`,
  );
}

const treeLabels = `  const treeNames: Record<string, string> = $derived({
    reports: copy.reports, monthly: copy.monthly, archive: copy.archive,
  });`;
function moveDialogExample(preset) {
  const keys = {
    move: 'manual.MoveDialog.Default.move',
    moved: 'manual.MoveDialog.Default.moved',
    top: 'manual.MoveDialog.Default.top',
    ...treeKeys,
  };
  const initial = preset ? "\n  initialDestination={['archive', 'archived-reports']}" : '';
  const paging = preset ? "['cursor']" : '[]';
  const continuation = preset
    ? `    if (parent === 'archive' && query.page?.kind === 'cursor' && query.page.cursor === undefined) {
      return { items: [], nextCursor: 'archive-reports' };
    }\n`
    : '';
  return localized(
    example(
      'Button, MoveDialog',
      `<Button onclick={() => (open = true)}>{copy.move}</Button>
<MoveDialog bind:open records={current.filter((record) => record.id !== 'archive')} {source} ids={['monthly']}${initial}
  itemLabel={(record) => treeNames[record.id] ?? record.value}
  isDestination={(record) => record.hasChildren === true}
  onMove={(_, target) => { destination = target; open = false; }} />
<p aria-live="polite">{destination !== undefined && copy.moved.replace('{destination}', () => targetName)}</p>`,
      `${tree}
${treeLabels}
  import type { ResourceSource } from '@wolfmcnally/hielo-core';
  let open = $state(false);
  let destination = $state<string | null>();
  const current = $derived(records.map((record) =>
    record.id !== 'monthly' || destination === undefined ? record : {
      id: record.id, value: record.value, ...(destination === null ? {} : { parentId: destination }),
    }
  ));
  const source: ResourceSource<string> = {
    capabilities: { textSearch: false, filtering: false, sorting: false, paging: ${paging}, totalCount: false, matchingCount: false },
    async loadRoots() {
      return { items: current.filter((record) => record.parentId === undefined) };
    },
    async loadChildren(parent${preset ? ', query' : ''}) {
${continuation}      return {
        items: parent === 'archive'
          ? [{ id: 'archived-reports', parentId: 'archive', value: copy.reports, hasChildren: true }]
          : current.filter((record) => record.parentId === parent),
      };
    },
  };
  const targetName = $derived(destination == null ? copy.top : (treeNames[destination] ?? copy.reports));`,
    ),
    {
      move: 'Move monthly report',
      moved: 'Moved to {destination}',
      top: 'top level',
      ...treeDefaults,
    },
    keys,
  );
}

const treeAccess = `  const access = {
    searchable: (value: string) => [value],
    property: (value: string, property: string) => property === 'name' ? value : undefined,
  };`;

const composition = (grid) =>
  localized(
    example(
      'TableRoot, TableHead, TableBody, TableRow, TableHeaderCell, TableBodyCell',
      `<TableRoot label={copy.reports}${grid ? ' grid' : ''}>
  <TableHead>
    <TableRow kind="header">
      <TableHeaderCell column="name">{copy.name}</TableHeaderCell>
      <TableHeaderCell column="status">{copy.status}</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    <TableRow key="monthly">
      <TableHeaderCell column="name">{copy.monthly}</TableHeaderCell>
      <TableBodyCell column="status">{copy.ready}</TableBodyCell>
    </TableRow>
  </TableBody>
</TableRoot>`,
    ),
    {
      reports: 'Reports',
      name: 'Name',
      status: 'Status',
      ready: 'Ready',
      monthly: 'Monthly report',
    },
    { monthly: 'manual.ItemCard.Default.title' },
  );

const shadedRows = localized(
  example(
    'TableRoot, TableHead, TableBody, TableRow, TableHeaderCell, TableBodyCell',
    `<TableRoot label={copy.reports}>
  <TableHead>
    <TableRow kind="header">
      <TableHeaderCell column="name">{copy.name}</TableHeaderCell>
      <TableHeaderCell column="status">{copy.status}</TableHeaderCell>
      <TableHeaderCell column="owner">{copy.owner}</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    {#each reports as report, index (report.id)}
      <TableRow key={report.id} shaded={index % 2 === 1}>
        <TableHeaderCell column="name">{report.name}</TableHeaderCell>
        <TableBodyCell column="status">{report.status}</TableBodyCell>
        <TableBodyCell column="owner">{report.owner}</TableBodyCell>
      </TableRow>
    {/each}
  </TableBody>
</TableRoot>`,
    `  const reports = $derived([
    { id: 'monthly', name: copy.monthly, status: copy.ready, owner: copy.finance },
    { id: 'weekly', name: copy.weekly, status: copy.running, owner: copy.operations },
    { id: 'daily', name: copy.daily, status: copy.ready, owner: copy.support },
  ]);`,
  ),
  {
    reports: 'Reports',
    name: 'Name',
    status: 'Status',
    owner: 'Owner',
    ready: 'Ready',
    running: 'Running',
    monthly: 'Monthly report',
    weekly: 'Weekly report',
    daily: 'Daily report',
    finance: 'Finance',
    operations: 'Operations',
    support: 'Support',
  },
  {
    monthly: 'manual.ItemCard.Default.title',
    ...sampleKeys(['weekly', 'daily', 'finance', 'operations', 'support']),
  },
);

// Rows 41 to 43 of 200 reports, showing columns 1 (Name) and 5 (Status) of 5.
const windowedRows = localized(
  example(
    'TableRoot, TableHead, TableBody, TableRow, TableHeaderCell, TableBodyCell, useHieloLocale',
    `<TableRoot label={copy.reports} rowCount={201} columnCount={5}>
  <TableHead>
    <TableRow kind="header" rowIndex={1}>
      <TableHeaderCell column="name" columnIndex={1}>{copy.name}</TableHeaderCell>
      <TableHeaderCell column="status" columnIndex={5}>{copy.status}</TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    {#each reports as report, index (report.id)}
      <TableRow key={report.id} rowIndex={first + index + 1}>
        <TableHeaderCell column="name" columnIndex={1}>{report.name}</TableHeaderCell>
        <TableBodyCell column="status" columnIndex={5}>{report.status}</TableBodyCell>
      </TableRow>
    {/each}
  </TableBody>
</TableRoot>`,
    `  // Reports 41 to 43 of 200, counted from 1.
  const first = 41;
  const locale = useHieloLocale();
  const reports = $derived([copy.ready, copy.running, copy.ready].map((status, index) => {
    const number = first + index;
    return {
      id: 'r' + number,
      name: copy.reportNumber.replace('{number}', () => locale.format.number(number)),
      status,
    };
  }));`,
  ),
  {
    reports: 'Reports',
    name: 'Name',
    status: 'Status',
    ready: 'Ready',
    running: 'Running',
    reportNumber: 'Report {number}',
  },
  sampleKeys(['reportNumber']),
);

const spanningGrid = example(
  'TableRoot, TableHead, TableBody, TableRow, TableHeaderCell, TableBodyCell',
  `<TableRoot grid label={labels.grid ?? 'Usage grid'}>
  <colgroup><col /></colgroup>
  <colgroup><col span="2" /></colgroup>
  <TableHead>
    <TableRow kind="group">
      <TableHeaderCell column="account" id="{id}-account" rowspan={0}>
        {labels.account ?? 'Account'}
      </TableHeaderCell>
      <TableHeaderCell kind="usage" id="{id}-usage" group colspan={2}>
        {labels.usage ?? 'Usage'}
      </TableHeaderCell>
    </TableRow>
    <TableRow kind="header">
      <TableHeaderCell column="actual" id="{id}-actual" headers="{id}-usage">
        {labels.actual ?? 'Actual'}
      </TableHeaderCell>
      <TableHeaderCell column="forecast" id="{id}-forecast" headers="{id}-usage">
        {labels.forecast ?? 'Forecast'}
      </TableHeaderCell>
    </TableRow>
  </TableHead>
  <TableBody>
    <TableRow key="east">
      <TableHeaderCell column="account" id="{id}-east" headers="{id}-account">{labels.east ?? 'US East'}</TableHeaderCell>
      <td role="gridcell" data-column-key="actual" rowspan="2" headers="{id}-east {id}-west {id}-usage {id}-actual">
        100
      </td>
      <TableBodyCell column="forecast" headers="{id}-east {id}-usage {id}-forecast">120</TableBodyCell>
    </TableRow>
    <TableRow key="west">
      <TableHeaderCell column="account" id="{id}-west" headers="{id}-account">{labels.west ?? 'US West'}</TableHeaderCell>
      <TableBodyCell column="forecast" headers="{id}-west {id}-usage {id}-forecast">140</TableBodyCell>
    </TableRow>
  </TableBody>
</TableRoot>`,
  `  let { labels = {} }: { labels?: {
    grid?: string; account?: string; usage?: string; actual?: string; forecast?: string;
    east?: string; west?: string;
  } } = $props();
  const id = $props.id();`,
);

const tablePrimitives = {
  TableRoot: 'Create the table region and select native table or grid semantics.',
  TableHead: 'Group the header rows in a table.',
  TableBody: 'Group the rows that contain resource data.',
  TableRow: 'Group the cells for a resource or structural row.',
  TableHeaderCell: 'Name a column or identify the resource in a row.',
  TableBodyCell: 'Render a data cell with alignment and grouping options.',
};

// Only these variants take demo-owned labels as props. Other sources run unchanged.
export const variantLabels = {
  'Checkbox.With description': {
    label: 'manual.Checkbox.With description.label',
    description: 'manual.Checkbox.With description.description',
  },
};

export const catalog = {
  ...docs,
  ...Object.fromEntries(
    Object.entries(tablePrimitives).map(([name, description]) => [
      name,
      component(description, {
        'Native table': composition(false),
        'Keyboard grid': composition(true),
        ...(name === 'TableRoot' ? { 'Keyboard spans': spanningGrid } : {}),
        ...(name === 'TableRow' ? { 'Shaded rows': shadedRows } : {}),
        ...(name === 'TableRoot' || name === 'TableRow'
          ? { 'Window of a larger set': windowedRows }
          : {}),
      }),
    ]),
  ),
  Cards: component(
    'Browse a collection as a responsive set of resource cards.',
    localized(
      collectionExample(
        'Cards',
        '<Cards {collection} label={copy.reports} sections={columns} />',
        '',
        '',
        false,
      ),
      { reports: 'Reports', name: 'Name', region: 'Region', ...reportDefaults },
      reportKeys,
    ),
  ),
  FilterChips: component(
    'Review and remove the property constraints applied to a collection.',
    localized(
      collectionExample(
        'FilterChips',
        '<FilterChips {collection} {properties} />',
        "query: { initial: { filter: { kind: 'compare', property: 'region', operator: '=', value: 'east' } } },",
        properties('copy.region'),
      ),
      { name: 'Name', region: 'Region', ...reportDefaults },
      reportKeys,
    ),
  ),
  MoveDialog: component('Select a valid destination for resources in a hierarchy.', {
    Default: moveDialogExample(false),
    'Suggested destination': moveDialogExample(true),
  }),
  Pagination: component('Navigate between pages of resources.', {
    Default: localized(
      collectionExample(
        'Pagination',
        '<Pagination {collection} label={copy.pages} />',
        "query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },",
      ),
      { pages: 'Report pages', name: 'Name', region: 'Region' },
    ),
    'Jump and pause': localized(
      collectionExample(
        'Pagination',
        `<label><input type="checkbox" bind:checked={paused} /> {copy.pause}</label>
<Pagination
  {collection}
  label={copy.pages}
  disabled={paused}
  jumpToPage={{ inputLabel: copy.page, buttonLabel: copy.go, invalidMessage: copy.invalid }}
/>`,
        "query: { initial: { page: { kind: 'offset', index: 1, size: 1 } } },",
        '  let paused = $state(false);',
      ),
      {
        pages: 'Report pages',
        pause: 'Pause paging',
        page: 'Page',
        go: 'Go',
        invalid: 'Enter a page from 1 to 3',
        name: 'Name',
        region: 'Region',
      },
    ),
    'Open-ended': localized(
      example(
        'Pagination',
        `<Pagination {collection} label={copy.pages} openEnd />
<Pagination {collection} label={copy.compact} variant="compact" openEnd />`,
        `  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  const names = ['monthly', 'weekly', 'daily', 'audit', 'billing'];
  // An offset source that never reports a count: pages are numbered once they load.
  const collection = createResourceCollection<string>({
    source: {
      capabilities: {
        textSearch: false,
        filtering: false,
        sorting: false,
        paging: ['offset'],
        totalCount: false,
        matchingCount: false,
        selectAllMatching: false,
      },
      loadRoots: async (query) => {
        const page = query.page?.kind === 'offset' ? query.page : { index: 1, size: 5 };
        const start = (page.index - 1) * page.size;
        const items = names.slice(start, start + page.size);
        return { items: items.map((name) => ({ id: name, value: name })) };
      },
    },
    query: { initial: { page: { kind: 'offset', index: 1, size: 2 } } },
  });
  $effect(() => collection.connect());`,
      ),
      { pages: 'Report pages', compact: 'Report pages, compact' },
    ),
  }),
  PropertyFilter: component(
    'Find resources using typed properties, operators, and values.',
    localized(
      collectionExample(
        'PropertyFilter',
        '<PropertyFilter {collection} {properties} label={copy.filter} />',
        '',
        properties('copy.region'),
      ),
      {
        filter: 'Filter reports',
        name: 'Name',
        region: 'Region',
        ...reportDefaults,
      },
      reportKeys,
    ),
  ),
  ResourceTable: component('Browse, sort, and select resources in rows and columns.', {
    'Sortable table': localized(
      example(
        'ResourceTable',
        '<ResourceTable label={copy.reports} {records} {columns} />',
        records + '\n' + columns,
      ),
      { reports: 'Reports', name: 'Name', region: 'Region', ...reportDefaults },
      reportKeys,
    ),
    'Multiple selection': localized(
      example(
        'ResourceTable',
        "<ResourceTable label={copy.reports} {records} {columns} selection={{ mode: 'multiple' }} />",
        records + '\n' + columns,
      ),
      { reports: 'Reports', name: 'Name', region: 'Region', ...reportDefaults },
      reportKeys,
    ),
    'Multiple sort keys': localized(
      example(
        'ResourceTable',
        '<ResourceTable label={copy.reports} {records} {columns} multiSort="menu" />',
        records + '\n' + columns,
      ),
      { reports: 'Reports', name: 'Name', region: 'Region', ...reportDefaults },
      {
        ...reportKeys,
        reports: 'manual.ResourceTable.Sortable table.reports',
        name: 'manual.ResourceTable.Sortable table.name',
        region: 'manual.ResourceTable.Sortable table.region',
      },
    ),
    'Nested column headings': example(
      'ResourceTable, useHieloLocale, type TableColumn',
      '<ResourceTable label={labels.assets ?? "Nested column assets"} {records} {columns} {columnGroups} />',
      `  let { labels = {} }: { labels?: {
    assets?: string; asset?: string; ownership?: string; name?: string;
    owner?: string; team?: string; region?: string; assetName?: string;
    operations?: string; support?: string; east?: string; west?: string;
  } } = $props();

  const records = [
    { id: 'asset-1', value: { number: 1, owner: 'Ari', team: 'operations' as const, region: 'west' as const } },
    { id: 'asset-2', value: { number: 2, owner: 'Lee', team: 'support' as const, region: 'east' as const } },
  ];
  type Asset = (typeof records)[number]['value'];
  const locale = useHieloLocale();
  const teamNames = $derived({
    operations: labels.operations ?? 'Operations',
    support: labels.support ?? 'Support',
  });
  const regionNames = $derived({ east: labels.east ?? 'East', west: labels.west ?? 'West' });

  const columnGroups = $derived([
    { id: 'asset', header: labels.asset ?? 'Asset details' },
    { id: 'ownership', parent: 'asset', header: labels.ownership ?? 'Ownership' },
  ]);
  const columns: TableColumn<Asset>[] = $derived([
    { id: 'name', header: labels.name ?? 'Name', group: 'asset', value: (asset) => asset.number, text: (asset) => (labels.assetName ?? 'Asset {number}').replace('{number}', () => locale.format.number(asset.number)) },
    { id: 'owner', header: labels.owner ?? 'Owner', group: 'ownership', value: (asset) => asset.owner },
    { id: 'team', header: labels.team ?? 'Team', group: 'ownership', value: (asset) => asset.team, text: (asset) => teamNames[asset.team] },
    { id: 'region', header: labels.region ?? 'Region', value: (asset) => asset.region, text: (asset) => regionNames[asset.region] },
  ]);`,
    ),
    'Group pages and child pages': example(
      'ResourceTable',
      '<ResourceTable label={labels.listing ?? "Grouped resource listing"} {collection} {columns} />',
      `  import type { ResourceSource } from '@wolfmcnally/hielo-core';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';

  let { labels = {} }: { labels?: { listing?: string; name?: string; reports?: string; archive?: string } } = $props();
  type Report = { name: string };
  const columns = $derived([{ id: 'name', header: labels.name ?? 'Name', value: (row: Report) => row.name }]);

  // A deterministic in-memory example of the grouped source contract.
  const source: ResourceSource<Report> = {
    capabilities: {
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: ['cursor'],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    async loadRoots() {
      throw new Error('This example serves grouped pages only');
    },
    grouped: {
      async loadGroupPage(query) {
        const archive = query.page?.kind === 'cursor' && query.page.cursor === 'archive';
        return {
          groups: archive
            ? [{ key: 'archive', get label() { return labels.archive ?? 'Archive'; }, hasChildren: false }]
            : [{ key: 'reports', get label() { return labels.reports ?? 'Reports'; } }],
          snapshot: 'demo-listing',
          matchingGroupCount: 2,
          ...(archive ? {} : { nextCursor: 'archive' }),
        };
      },
      async loadGroupChildren(request) {
        if (request.groupKey !== 'reports') return { status: 'available', items: [] };
        const more = request.cursor === 'more-reports';
        const record = more
          ? { id: 'annual', value: { name: 'annual.csv' } }
          : { id: 'quarterly', value: { name: 'quarterly.csv' } };
        return {
          status: 'available',
          items: [{ kind: 'resource', record }],
          ...(more ? {} : { nextCursor: 'more-reports' }),
        };
      },
    },
  };

  const collection = createResourceCollection({
    source,
    grouped: true,
    query: { initial: { page: { kind: 'cursor', size: 1 } } },
  });`,
    ),
  }),
  ResourceTree: component('Browse resources within a keyboard-navigable hierarchy.', {
    'File hierarchy': localized(
      example(
        'ResourceTree',
        '<ResourceTree label={copy.files} {records} {access} itemLabel={(record) => treeNames[record.id] ?? record.value} />',
        tree + '\n' + treeLabels + '\n' + treeAccess,
      ),
      { files: 'Files', ...treeDefaults },
      treeKeys,
    ),
    'Multiple selection': localized(
      example(
        'ResourceTree',
        "<ResourceTree label={copy.files} {records} {access} itemLabel={(record) => treeNames[record.id] ?? record.value} selection={{ mode: 'multiple' }} />",
        tree + '\n' + treeLabels + '\n' + treeAccess,
      ),
      { files: 'Files', ...treeDefaults },
      treeKeys,
    ),
    'Actions on the selection': localized(
      example(
        'ResourceTree, type ActionEvent',
        `<ResourceTree label={copy.files} {records} {access} itemLabel={(record) => treeNames[record.id] ?? record.value} selection={{ mode: 'multiple' }} {actions} {onAction} />
<p aria-live="polite">{result}</p>`,
        tree +
          '\n' +
          treeLabels +
          '\n' +
          treeAccess +
          `
  const actions = $derived([
    { id: 'share', label: copy.share, placement: 'both' as const },
    { id: 'copy-link', label: copy.copyLink, placement: 'row' as const },
  ]);
  let done = $state<ActionEvent<string>>();
  const result = $derived.by(() => {
    if (!done) return '';
    const { action, records } = done;
    const items = records.map((record) => treeNames[record.id] ?? record.value).join(', ');
    return copy.result.replace(/[{](action|items)[}]/g, (_, key) => key === 'action' ? action : items);
  });
  const onAction = (event: ActionEvent<string>) => {
    done = event;
  };`,
      ),
      {
        files: 'Files',
        share: 'Share',
        copyLink: 'Copy link',
        result: '{action}: {items}',
        ...treeDefaults,
      },
      treeKeys,
    ),
    'Inline create': localized(
      example(
        'ResourceTree, type TreeCreate',
        `<button type="button" onclick={() => tree?.startCreate()}>{copy.newFolder}</button>
<ResourceTree bind:this={tree} label={copy.files} {records} {access} itemLabel={(record) => treeNames[record.id] ?? record.value} {create} />`,
        `  import type { ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';

  let records = $state<ResourceRecord<string>[]>([
    { id: 'reports', value: 'Reports' },
    { id: 'monthly', value: 'Monthly report', parentId: 'reports' },
    { id: 'archive', value: 'Archive' },
  ]);
` +
          treeLabels +
          '\n' +
          treeAccess +
          `
  let tree = $state<{ startCreate(parent?: ResourceId | null): boolean }>();
  let next = 0;
  // The application's command: it owns the new id and publishes the record before resolving.
  const create: TreeCreate = {
    validate: (value, parent) =>
      records.some((record) => (record.parentId ?? null) === parent && (treeNames[record.id] ?? record.value) === value)
        ? copy.exists.replace('{value}', () => value)
        : undefined,
    submit: (parent, value) => {
      const id = \`folder-\${(next += 1)}\`;
      records = [...records, parent === null ? { id, value } : { id, value, parentId: parent }];
      return Promise.resolve(id);
    },
  };`,
      ),
      {
        files: 'Files',
        newFolder: 'New folder',
        exists: '{value} already exists here',
        ...treeDefaults,
      },
      treeKeys,
    ),
  }),
  TablePreferences: component(
    'Let readers choose which columns to display and how to display them.',
    localized(
      collectionExample(
        'TablePreferences, TableRoot, TableHead, TableBody, TableRow, TableHeaderCell, TableBodyCell',
        `
<TablePreferences
  {collection}
  {columns}
  {preferences}
  pageSizes={[1, 2, 3]}
  onConfirm={acceptPreferences}
  onCancel={() => (draftShowPaths = showPaths)}
  onPreferencesChange={(next) => {
    preferences = next;
    showPaths = draftShowPaths;
  }}
>
  {#snippet customPreference()}
    <label><input type="checkbox" bind:checked={draftShowPaths} /> {copy.paths}</label>
  {/snippet}
</TablePreferences>
<p>{copy.policy}</p>
<TableRoot label={copy.reports} density={preferences?.density}>
  <TableHead>
    <TableRow kind="header">
      {#each visibleColumns as column (column.id)}
        <TableHeaderCell column={column.id}>{column.header}</TableHeaderCell>
      {/each}
    </TableRow>
  </TableHead>
  <TableBody>
    {#each collection.rows as row (row.record.id)}
      <TableRow key={row.record.id}>
        {#each visibleColumns as column (column.id)}
          {#if column.id === 'name'}
            <TableHeaderCell column={column.id}>
              {showPaths ? 'reports/' + row.record.value.name : row.record.value.name}
            </TableHeaderCell>
          {:else}
            <TableBodyCell column={column.id}>{column.text?.(row.record.value) ?? column.value(row.record.value)}</TableBodyCell>
          {/if}
        {/each}
      </TableRow>
    {/each}
  </TableBody>
</TableRoot>`,
        "query: { initial: { page: { kind: 'offset', index: 1, size: 2 } } },",
        `  import type { CollectionPreferences } from '@wolfmcnally/hielo-core';

  let preferences = $state.raw<CollectionPreferences>();
  let showPaths = $state(false);
  let draftShowPaths = $state(false);
  const visibleColumns = $derived(
    preferences?.columns?.flatMap((entry) => {
      const column = columns.find(({ id }) => id === entry.id);
      return entry.visible && column !== undefined ? [column] : [];
    }) ?? columns,
  );

  function acceptPreferences(draft: CollectionPreferences): CollectionPreferences {
    const accepted = { ...draft };
    if ((accepted.pageSize ?? 0) > 2) delete accepted.pageSize;
    if (accepted.columns !== undefined) {
      accepted.columns = accepted.columns.map((entry) =>
        entry.id === 'region' ? { ...entry, visible: true } : entry,
      );
    }
    return accepted;
  }
`,
      ),
      {
        name: 'Name',
        region: 'Region',
        reports: 'Reports',
        ...reportDefaults,
        paths: 'Show folder paths',
        policy: 'Reports always show the Region column and up to two rows per page.',
      },
      reportKeys,
    ),
  ),
  TextFilter: component(
    'Find resources by searching across their text fields.',
    localized(
      collectionExample(
        'ResourceTable, TextFilter',
        '<TextFilter {collection} label={copy.search} />\n<ResourceTable {collection} {columns} label={copy.reports} />',
        '',
        '',
        false,
      ),
      {
        search: 'Search reports',
        reports: 'Reports',
        name: 'Name',
        region: 'Region',
        ...reportDefaults,
      },
      reportKeys,
    ),
  ),
};

for (const [componentName, { variants }] of Object.entries(catalog)) {
  for (const [variantName, source] of Object.entries(variants)) {
    const labels = sourceLabels.get(source);
    if (labels) {
      const id = `${componentName}.${variantName}`;
      variantLabels[id] = Object.fromEntries(
        labels.keys.map((prop) => [prop, labels.shared[prop] ?? `manual.${id}.${prop}`]),
      );
    }
  }
}
