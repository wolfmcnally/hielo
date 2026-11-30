<script module lang="ts">
  export const englishLabels = {
    alignment: 'Text alignment',
    start: 'Align start',
    center: 'Align center',
    end: 'Align end',
    justify: 'Justify',
    status: 'Alignment:',
  };
</script>

<script lang="ts">
  import { IconProvider, SegmentedControl, type IconGlyph, type IconSet } from '@wolfmcnally/hielo';

  let { labels }: { labels?: Partial<typeof englishLabels> } = $props();
  const copy = $derived({ ...englishLabels, ...labels });

  // Three lines of text, aligned or justified.
  const lines = (d: string): IconGlyph => ({ shapes: [{ kind: 'path', d }] });
  const glyphs: IconSet = {
    'align-start': lines('M2.5 4h11M2.5 8h7M2.5 12h9'),
    'align-center': lines('M2.5 4h11M4.5 8h7M3.5 12h9'),
    'align-end': lines('M2.5 4h11M6.5 8h7M4.5 12h9'),
    justify: lines('M2.5 4h11M2.5 8h11M2.5 12h11'),
  };

  let align = $state<string | undefined>('start');
</script>

<IconProvider {glyphs}>
  <SegmentedControl
    ariaLabel={copy.alignment}
    options={[
      { id: 'start', icon: 'align-start', ariaLabel: copy.start },
      { id: 'center', icon: 'align-center', ariaLabel: copy.center },
      { id: 'end', icon: 'align-end', ariaLabel: copy.end },
      { id: 'justify', icon: 'justify', text: copy.justify },
    ]}
    bind:selectedId={align}
  />
</IconProvider>
<p>{copy.status} <span data-testid="segmented-align">{align}</span></p>
