<script module lang="ts">
  export const englishLabels = {
    list: 'List',
    grid: 'Grid',
    map: 'Map',
    chart: 'Chart',
    showChart: 'Show chart',
    size: 'Size',
    small: 'Small',
    large: 'Large',
    viewStatus: 'View:',
    sizeStatus: 'Size:',
    none: 'none',
  };
</script>

<script lang="ts">
  import { Button, SegmentedControl, SpaceBetween } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });
  const viewLabelId = $props.id();

  let view = $state<string | undefined>('list');
  let size = $state<string | undefined>();
</script>

<SpaceBetween direction="horizontal" align="center" class="row">
  <SegmentedControl
    ariaLabelledby={viewLabelId}
    options={[
      { id: 'list', text: copy.list },
      { id: 'grid', text: copy.grid },
      { id: 'map', text: copy.map, disabled: true },
      { id: 'chart', text: copy.chart },
    ]}
    bind:selectedId={view}
  />
  <Button onclick={() => (view = 'chart')}>{copy.showChart}</Button>
  <SegmentedControl
    ariaLabel={copy.size}
    options={[
      { id: 'small', text: copy.small },
      { id: 'large', text: copy.large },
    ]}
    bind:selectedId={size}
  />
</SpaceBetween>
<p>
  <span id={viewLabelId}>{copy.viewStatus}</span>
  <span data-testid="segmented-view">{view}</span> · {copy.sizeStatus}
  <span data-testid="segmented-size">{size ?? copy.none}</span>
</p>
