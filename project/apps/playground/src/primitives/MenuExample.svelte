<script lang="ts">
  import { AdaptiveColor, Color } from '@wolfmcnally/color';
  import {
    Menu,
    SpaceBetween,
    type Announcer,
    type MenuGroup,
    type MenuItem,
  } from '@wolfmcnally/hielo';
  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  let { announcer }: { announcer: Announcer } = $props();
  const copy = useDemoCopy('primitives.menu');
  let resultId = $state<string>();
  const result = $derived(resultId === undefined ? '' : outcome(resultId));

  const actions = $derived<(MenuItem | MenuGroup)[]>([
    {
      id: 'archive',
      text: copy('archive', 'Archive'),
      disabled: true,
      disabledReason: copy('archiveDisabled', 'Archiving is turned off'),
    },
    { id: 'open', text: copy('open', 'Open') },
    {
      id: 'edit',
      text: copy('edit', 'Edit'),
      items: [
        { id: 'rename', text: copy('rename', 'Rename') },
        {
          id: 'duplicate',
          text: copy('duplicate', 'Duplicate'),
          description: copy('duplicateDescription', 'Copies the resource and its tags'),
        },
        {
          id: 'move',
          text: copy('move', 'Move'),
          disabled: true,
          disabledReason: copy('moveDisabled', 'The resource is read-only'),
        },
      ],
    },
    {
      id: 'share',
      text: copy('share', 'Share'),
      items: [{ id: 'copy-link', text: copy('copyLink', 'Copy link') }],
    },
    { id: 'delete', text: copy('delete', 'Delete') },
  ]);
  // Checkbox and radio items show the caller's state; the caller changes it when they report.
  const view = $state({ ruler: true, grid: false, fit: 'fit-width', theme: 'light' });
  const display = $derived<(MenuItem | MenuGroup)[]>([
    {
      id: 'zoom',
      text: copy('zoom', 'Zoom'),
      content: zoomLabel,
      description: copy('zoomDescription', 'Changes the text size'),
      shortcut: 'Ctrl+=',
    },
    {
      id: 'show',
      items: [
        {
          id: 'ruler',
          text: copy('showRuler', 'Show ruler'),
          kind: 'checkbox',
          checked: view.ruler,
        },
        {
          id: 'grid',
          text: copy('showGrid', 'Show grid'),
          kind: 'checkbox',
          checked: view.grid,
          icon: 'grip',
          shortcut: "Ctrl+'",
        },
        {
          id: 'minimap',
          text: copy('showMinimap', 'Show minimap'),
          kind: 'checkbox',
          disabled: true,
          disabledReason: copy('minimapDisabled', 'Needs a wider window'),
        },
      ],
    },
    {
      id: 'fit',
      items: [
        {
          id: 'fit-width',
          text: copy('fitWidth', 'Fit width'),
          kind: 'radio',
          checked: view.fit === 'fit-width',
        },
        {
          id: 'fit-page',
          text: copy('fitPage', 'Fit page'),
          kind: 'radio',
          checked: view.fit === 'fit-page',
        },
      ],
    },
    {
      id: 'theme',
      text: copy('theme', 'Theme'),
      items: [
        {
          id: 'light',
          text: copy('light', 'Light'),
          kind: 'radio',
          checked: view.theme === 'light',
          swatch: '#ffffff',
        },
        {
          id: 'dark',
          text: copy('dark', 'Dark'),
          kind: 'radio',
          checked: view.theme === 'dark',
          swatch: '#1f2328',
        },
        {
          id: 'system',
          text: copy('system', 'System'),
          kind: 'radio',
          checked: view.theme === 'system',
        },
      ],
    },
  ]);

  // After a command the application may focus its own content; the menu must not take it back.
  let documentArea = $state<HTMLTextAreaElement>();

  function change(id: string) {
    if (id === 'zoom') {
      documentArea?.focus();
    } else if (id === 'ruler' || id === 'grid') {
      view[id] = !view[id];
    } else if (id.startsWith('fit-')) {
      view.fit = id;
    } else {
      view.theme = id;
    }
    run(id);
  }

  // Icon and swatch triggers draw no text; their label is their name. The swatch shows the ink.
  const tools = $derived<MenuItem[]>([
    { id: 'pen', text: copy('pen', 'Pen') },
    { id: 'highlighter', text: copy('highlighter', 'Highlighter') },
    { id: 'eraser', text: copy('eraser', 'Eraser') },
  ]);
  const inkText = $derived({
    black: copy('black', 'Black'),
    blue: copy('blue', 'Blue'),
    red: copy('red', 'Red'),
  });
  const inks = [
    { id: 'black', colour: Color.from8Bit(31, 35, 40) },
    {
      id: 'blue',
      colour: new AdaptiveColor(
        Color.from8Bit(9, 105, 218).withOpacity(0.37123456),
        Color.from8Bit(108, 192, 255).withOpacity(0.63987654),
      ),
    },
    { id: 'red', colour: '#d1242f' },
  ] as const;
  let ink = $state('black');
  const chosen = $derived(inks.find(({ id }) => id === ink)!);
  const inkItems = $derived<MenuItem[]>(
    inks.map(({ id, colour }) => ({
      id,
      text: inkText[id],
      kind: 'radio',
      checked: ink === id,
      swatch: colour,
    })),
  );

  const regions = $derived.by<MenuItem[]>(() => {
    const label = copy('regionNumber', 'Region {number}');
    return Array.from({ length: 30 }, (_, i) => ({
      id: `region-${i + 1}`,
      text: label.replace('{number}', String(i + 1)),
    }));
  });

  let linkOptionsExpanded = $state(false);
  let includeDetails = $state(false);
  const sharing = $derived<MenuGroup[]>([
    {
      id: 'link-options',
      text: copy('linkOptions', 'Link options'),
      disclosure: {
        expanded: linkOptionsExpanded,
        onToggle: (expanded) => (linkOptionsExpanded = expanded),
      },
      items: [
        {
          id: 'include-details',
          text: copy('includeDetails', 'Include resource details'),
          kind: 'checkbox',
          checked: includeDetails,
        },
      ],
    },
  ]);

  function share(id: string) {
    if (id === 'include-details') {
      includeDetails = !includeDetails;
      linkOptionsExpanded = false;
    }
    run(id);
  }

  let publishLookupFails = true;

  // The fixture stands in for a deployment service and lets delayed replies finish in any order.
  async function loadDeploymentActions(query: string): Promise<readonly MenuItem[]> {
    const term = query.trim().toLowerCase();
    await new Promise<void>((resolve) => setTimeout(resolve, term === 'revision' ? 800 : 300));
    if (term === 'publish' && publishLookupFails) {
      publishLookupFails = false;
      throw new Error('Deployment actions are temporarily unavailable');
    }
    const actions: MenuItem[] = [
      { id: 'review-revision', text: copy('reviewRevision', 'Review pending revisions') },
      { id: 'publish-release', text: copy('publishRelease', 'Publish release') },
    ];
    return actions.filter((item) => item.text.toLowerCase().includes(term));
  }

  function outcome(id: string): string {
    return id === 'delete'
      ? copy('deleteFailed', 'Delete failed: the resource is locked')
      : copy('ran', 'Ran {id}').replace('{id}', () => id);
  }

  // The action owner reports the real outcome; the menu itself announces nothing.
  function run(id: string) {
    resultId = id;
    announcer.announce(outcome(id));
  }
</script>

{#snippet zoomLabel()}
  <strong>Aa</strong> {copy('zoom', 'Zoom')}
{/snippet}

<SpaceBetween direction="horizontal" align="center" class="row">
  <Menu label={copy('actions', 'Actions')} items={actions} onItemClick={run} />
  <Menu label={copy('display', 'Display')} items={display} onItemClick={change} />
  <Menu label={copy('penTools', 'Pen tools')} icon="edit" items={tools} onItemClick={run} />
  <Menu
    label={copy('inkColour', 'Ink colour')}
    ariaLabel={copy('inkSelection', 'Ink colour, {colour}').replace('{colour}', inkText[chosen.id])}
    swatch={chosen.colour}
    items={[{ id: 'inks', items: inkItems }]}
    onItemClick={(id) => {
      ink = id;
      run(id);
    }}
  />
  <Menu
    label={copy('openOptions', 'More open options')}
    variant="primary"
    primaryAction={{ text: copy('open', 'Open'), onClick: () => run('open') }}
    items={[{ id: 'preview', text: copy('preview', 'Preview') }]}
    onItemClick={run}
  />
  <Menu label={copy('region', 'Region')} items={regions} onItemClick={run} />
  <button type="button" class="plain">{copy('afterMenus', 'After the menus')}</button>
</SpaceBetween>
<textarea bind:this={documentArea} aria-label={copy('document', 'Document')} rows="2"></textarea>
<p>{copy('lastResult', 'Last result:')} <span data-testid="menu-result">{result}</span></p>
<Menu label={copy('share', 'Share')} items={sharing} onItemClick={share} />
<Menu
  label={copy('searchableActions', 'Searchable actions')}
  searchable
  items={[...actions, ...sharing]}
  onItemClick={(id) => (id === 'include-details' ? share(id) : run(id))}
/>
<Menu
  label={copy('deploymentActions', 'Deployment actions')}
  searchable
  loadOptions={loadDeploymentActions}
  onItemClick={run}
/>
