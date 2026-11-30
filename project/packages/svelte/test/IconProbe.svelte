<!--
  Icons inside and around nested providers. Each icon's label names the layer that should draw it; `own` draws its own glyph.
-->
<script lang="ts">
  import Icon from '../src/lib/primitives/Icon.svelte';
  import IconProvider from '../src/lib/primitives/IconProvider.svelte';
  import type { IconGlyph, IconSet } from '../src/lib/primitives/icon-glyphs';

  const outer: IconSet = {
    refresh: { viewBox: '0 0 24 24', shapes: [{ kind: 'path', d: 'M1 outer' }] },
    custom: { shapes: [{ kind: 'path', d: 'M1 custom' }] },
  };
  const inner: IconSet = { refresh: { shapes: [{ kind: 'path', d: 'M1 inner' }] } };
  const own: IconGlyph = {
    viewBox: '0 0 20 20',
    shapes: [
      { kind: 'path', d: 'M1 own' },
      { kind: 'circle', cx: 10, cy: 10, r: 3, fill: 'currentColor' },
    ],
  };
</script>

<Icon name="refresh" ariaLabel="before" />
<IconProvider glyphs={outer}>
  <Icon name="refresh" ariaLabel="outer" />
  <IconProvider glyphs={inner}>
    <Icon name="refresh" ariaLabel="inner" />
    <Icon name="custom" ariaLabel="inherited" />
    <Icon name="close" ariaLabel="stock" />
    <Icon name="constructor" ariaLabel="prototype" />
    <Icon name="missing" ariaLabel="missing" />
    <Icon glyph={own} ariaLabel="own" />
  </IconProvider>
</IconProvider>
<Icon name="refresh" ariaLabel="after" />
