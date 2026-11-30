<script lang="ts">
  import { EmptyState, IconProvider } from '../src/lib/index';
</script>

<section data-case="both">
  <EmptyState heading="No stations" description="Nothing stored yet.">
    Read <a href="/stations">about stations</a>.
    {#snippet action()}<button>Add station</button>{/snippet}
  </EmptyState>
</section>
<section data-case="content-only">
  <EmptyState heading="No matches">
    <ul><li>Check the spelling</li></ul>
  </EmptyState>
</section>
<section data-case="default">
  <EmptyState heading="No stations" description="Nothing stored yet.">
    {#snippet action()}<button>Add station</button>{/snippet}
  </EmptyState>
</section>
<section data-case="heading-only"><EmptyState heading="No resources" /></section>
<section data-case="icon">
  <EmptyState icon="info" heading="No stations" description="Nothing stored yet." />
</section>
<section data-case="unknown-icon">
  <EmptyState icon="no-such-glyph" heading="No stations" description="Nothing stored yet." />
</section>
<section data-case="provider-empty-key">
  <IconProvider glyphs={{ '': { shapes: [{ kind: 'circle', cx: 8, cy: 8, r: 3 }] } }}>
    <EmptyState icon="" heading="No stations" />
  </IconProvider>
</section>
<section data-case="region-first">
  <EmptyState
    icon="info"
    heading="No stations"
    headingLevel={2}
    labelledByHeading
    description="Nothing stored yet."
  >
    Read <a href="/stations">about stations</a>.
    {#snippet action()}<button>Add station</button>{/snippet}
  </EmptyState>
</section>
<section data-case="region-second">
  <EmptyState heading="No matches" labelledByHeading />
</section>
