<script lang="ts">
  import { AdaptiveColor, Color } from '@wolfmcnally/color';
  import Menu from '../src/lib/primitives/Menu.svelte';
  import Menubar from '../src/lib/primitives/Menubar.svelte';

  const items = [{ id: 'open', text: 'Open' }];
  const run = () => {};
  const fixed = new Color(0.25, 0.375, 0.875, 0.63987654);
  const adaptive = new AdaptiveColor(new Color(0.125, 0.5, 0.75, 0.37123456), fixed);
</script>

<Menu label="Pen tools" icon="edit" {items} onItemClick={run} />
<Menu label="Ink colour" ariaLabel="Ink colour, blue" swatch="#0969da" {items} onItemClick={run} />
<Menu label="Actions" {items} onItemClick={run} />
<Menu
  label="Adaptive ink"
  swatch={adaptive}
  items={[
    {
      id: 'ink',
      text: 'Ink',
      items: [
        { id: 'adaptive', text: 'Adaptive', swatch: adaptive },
        { id: 'fixed', text: 'Fixed', swatch: fixed },
        { id: 'variable', text: 'Variable', swatch: 'var(--ink)' },
        { id: 'system', text: 'System', swatch: 'ButtonText' },
      ],
    },
  ]}
  onItemClick={run}
/>
<Menu label="Fixed ink" swatch={fixed} {items} onItemClick={run} />
<Menubar
  ariaLabel="Palette"
  menus={[
    {
      id: 'swatches',
      text: 'Swatches',
      items: [
        {
          id: 'palette',
          text: 'Palette',
          items: [{ id: 'bar-adaptive', text: 'Adaptive', swatch: adaptive }],
        },
      ],
    },
  ]}
  onItemClick={run}
/>
