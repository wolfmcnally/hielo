<script module lang="ts">
  export const englishLabels = {
    refresh: 'Refresh symbol',
    saved: 'Saved',
    settings: 'Settings',
    quota: 'Quota nearly reached',
    untoned: 'Untoned',
    stock: 'Stock glyph inside the provider',
    pinned: 'Pinned',
    alternate: 'Use alternate glyphs',
    loadingReports: 'Loading reports',
  };
</script>

<script lang="ts">
  import {
    Icon,
    IconProvider,
    SpaceBetween,
    Spinner,
    type IconGlyph,
    type IconSet,
  } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  const pin: IconGlyph = {
    shapes: [
      { kind: 'circle', cx: 8, cy: 6, r: 3.5 },
      { kind: 'path', d: 'M8 9.5V14.5' },
    ],
  };
  const brand: IconSet = {
    pin,
    refresh: {
      viewBox: '0 0 24 24',
      shapes: [{ kind: 'path', d: 'M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5' }],
    },
  };
  const alternate: IconSet = {
    ...brand,
    refresh: { shapes: [{ kind: 'circle', cx: 8, cy: 8, r: 5 }] },
  };
  let useAlternate = $state(false);

  const pinImageUrl = `${import.meta.env.BASE_URL}parity-external-pin.png`;
  let namedImageFailed = $state(false);
  let decorativeImageFailed = $state(false);
</script>

<SpaceBetween>
  <SpaceBetween direction="horizontal" align="center">
    <Icon name="refresh" ariaLabel={copy.refresh} />
    <span><Icon name="success" /> {copy.saved}</span>
    <Icon name="settings" ariaLabel={copy.settings} size="large" />
  </SpaceBetween>

  <SpaceBetween direction="horizontal" align="center">
    <Icon name="warning" ariaLabel={copy.quota} tone="warning" />
    <span data-testid="untoned-icon"><Icon name="warning" /> {copy.untoned}</span>
  </SpaceBetween>

  <IconProvider glyphs={useAlternate ? alternate : brand}>
    <SpaceBetween direction="horizontal" align="center">
      <span data-testid="provided-icon"><Icon name="refresh" ariaLabel={copy.refresh} /></span>
      <span><Icon name="success" /> {copy.stock}</span>
      <span data-testid="provided-pin"><Icon name="pin" /> {copy.pinned}</span>
      <Icon glyph={pin} ariaLabel={copy.pinned} />
    </SpaceBetween>
  </IconProvider>
  <label><input type="checkbox" bind:checked={useAlternate} /> {copy.alternate}</label>

  <SpaceBetween direction="horizontal" align="center">
    <span data-testid="named-external-icon">
      {#if namedImageFailed}
        {copy.pinned}
      {:else}
        <img
          class="image-icon"
          src={pinImageUrl}
          alt={copy.pinned}
          onerror={() => (namedImageFailed = true)}
        />
      {/if}
    </span>
    <span data-testid="decorative-external-icon">
      {#if !decorativeImageFailed}
        <img
          class="image-icon"
          src={pinImageUrl}
          alt=""
          onerror={() => (decorativeImageFailed = true)}
        />
      {/if}
      {copy.pinned}
    </span>
  </SpaceBetween>

  <SpaceBetween direction="horizontal" align="center">
    <span><Spinner /> {copy.loadingReports}</span>
    <Spinner ariaLabel={copy.loadingReports} size="large" />
  </SpaceBetween>
</SpaceBetween>

<style>
  .image-icon {
    display: inline-block;
    width: 1em;
    height: 1em;
    object-fit: contain;
    vertical-align: -0.125em;
  }
</style>
