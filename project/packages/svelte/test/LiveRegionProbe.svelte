<script lang="ts">
  import { LiveRegion } from '../src/lib/index';

  let { status = '' }: { status?: string } = $props();
</script>

<section data-case="default"><LiveRegion>Draft 1 saved</LiveRegion></section>
<section data-case="assertive"><LiveRegion assertive>Upload failed</LiveRegion></section>
<section data-case="hidden"><LiveRegion visuallyHidden>3 queued</LiveRegion></section>
<p data-case="inline">Last saved: <LiveRegion tag="span">draft 1</LiveRegion>.</p>
<section data-case="class"><LiveRegion class="status">Ready</LiveRegion></section>
<section data-case="empty"><LiveRegion>{status}</LiveRegion></section>
