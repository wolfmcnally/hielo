<script lang="ts">
  import { Menubar, type Announcer, type MenubarMenu } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.menubar');

  let { announcer }: { announcer: Announcer } = $props();
  let result = $state('');

  const view = $state({ ruler: true, grid: false, fit: 'fit-width', theme: 'light' });
  const menus: MenubarMenu[] = $derived([
    {
      id: 'file',
      text: copy('file', 'File'),
      items: [
        { id: 'new', text: copy('new', 'New') },
        { id: 'open', text: copy('open', 'Open') },
      ],
    },
    {
      id: 'edit',
      text: copy('edit', 'Edit'),
      items: [
        { id: 'undo', text: copy('undo', 'Undo') },
        {
          id: 'redo',
          text: copy('redo', 'Redo'),
          disabled: true,
          disabledReason: copy('nothingToRedo', 'Nothing to redo'),
        },
        { id: 'copy', text: copy('copy', 'Copy') },
      ],
    },
    {
      id: 'view',
      text: copy('view', 'View'),
      items: [
        {
          id: 'zoom',
          text: copy('zoom', 'Zoom'),
          description: copy('zoomDescription', 'Changes the text size'),
          shortcut: 'Ctrl+=',
        },
        {
          id: 'show',
          items: [
            {
              id: 'ruler',
              text: copy('ruler', 'Show ruler'),
              kind: 'checkbox',
              checked: view.ruler,
            },
            {
              id: 'grid',
              text: copy('grid', 'Show grid'),
              kind: 'checkbox',
              checked: view.grid,
              icon: 'grip',
              shortcut: "Ctrl+'",
            },
            {
              id: 'minimap',
              text: copy('minimap', 'Show minimap'),
              kind: 'checkbox',
              disabled: true,
              disabledReason: copy('widerWindow', 'Needs a wider window'),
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
      ],
    },
  ]);

  function run(itemId: string, menuId: string) {
    if (itemId === 'ruler' || itemId === 'grid') {
      view[itemId] = !view[itemId];
    } else if (itemId.startsWith('fit-')) {
      view.fit = itemId;
    } else if (['light', 'dark', 'system'].includes(itemId)) {
      view.theme = itemId;
    }
    result = `${menuId}: ${itemId}`;
    announcer.announce(copy('ran', 'Ran {id}').replace('{id}', () => itemId));
  }
</script>

<button type="button" class="plain">{copy('before', 'Before the menubar')}</button>
<Menubar ariaLabel={copy('editor', 'Editor')} {menus} onItemClick={run} />
<button type="button" class="plain">{copy('after', 'After the menubar')}</button>
<p>{copy('result', 'Last result:')} <span data-testid="menubar-result">{result}</span></p>
