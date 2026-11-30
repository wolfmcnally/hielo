<!--
  A downstream application restyling one region: the Harbour section sets its own accent,
  surfaces and large corners through public tokens (theming-example.css) and follows the page
  theme by carrying the same data-hielo-theme the page has. The default section beside it is
  the same markup without the class.
-->
<script lang="ts">
  import {
    Box,
    Button,
    Checkbox,
    Menu,
    SpaceBetween,
    StatusIndicator,
    type MenuItem,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import './theming-example.css';

  const copy = useDemoCopy('primitives.theming');

  let { theme }: { theme: 'light' | 'dark' } = $props();

  const items = $derived<MenuItem[]>([
    { id: 'dock', text: copy('dock', 'Dock') },
    { id: 'sail', text: copy('sail', 'Sail') },
    { id: 'anchor', text: copy('anchor', 'Anchor') },
  ]);
</script>

<div class="sections">
  <section
    class="hielo-example-brand panel"
    data-hielo-theme={theme}
    aria-labelledby="theming-harbour"
    data-testid="theming-harbour"
  >
    <Box as="h3" id="theming-harbour" fontSize={2}>{copy('harbour', 'Harbour')}</Box>
    {@render controls(copy('harbourSchedule', 'Harbour schedule'))}
    <div class="panel inner" data-hielo-density="compact" data-testid="theming-compact">
      <Box as="h4" fontSize={2}>{copy('compact', 'Compact panel')}</Box>
      <Button>{copy('moor', 'Moor')}</Button>
    </div>
  </section>
  <section class="panel" aria-labelledby="theming-default" data-testid="theming-default">
    <Box as="h3" id="theming-default" fontSize={2}>{copy('default', 'Default')}</Box>
    {@render controls(copy('dockSchedule', 'Dock schedule'))}
  </section>
</div>

{#snippet controls(menu: string)}
  <SpaceBetween direction="horizontal" align="center" class="row">
    <Button variant="primary">{copy('launch', 'Launch')}</Button>
    <Button>{copy('moor', 'Moor')}</Button>
    <Menu label={menu} {items} onItemClick={() => {}} />
  </SpaceBetween>
  <Checkbox label={copy('tideAlerts', 'Tide alerts')} />
  <StatusIndicator type="success">{copy('berth', 'Berth ready')}</StatusIndicator>
{/snippet}

<style>
  .sections {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-5);
  }

  .panel {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-4);
    padding: var(--hielo-space-5);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
  }

  .inner {
    padding: var(--hielo-space-4);
  }
</style>
