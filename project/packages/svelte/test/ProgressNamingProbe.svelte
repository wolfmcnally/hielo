<script lang="ts">
  import ProgressBar from '../src/lib/feedback/ProgressBar.svelte';

  let finished = $state(false);
</script>

<p id="copy-task">Copy task</p>
<p id="report-context">Monthly report</p>
<p id="network-help">Network may be slow</p>
<p id="queue-help">One item in the queue</p>

<ProgressBar
  value={45}
  label="Visible copy label"
  ariaLabel="Fallback copy name"
  ariaLabelledby="  copy-task report-context  "
  describedBy="  network-help queue-help  "
  description="Copying files"
  status={finished ? 'success' : 'in-progress'}
  resultText="Copy complete"
>
  {#snippet additionalInfo()}Keep this tab open.{/snippet}
  {#snippet resultAction()}<button type="button">Open report</button>{/snippet}
</ProgressBar>

<ProgressBar value={25} label="Visible upload label" ariaLabel="  Upload progress  " />
<ProgressBar value={10} label="Visible download label" ariaLabel=" " ariaLabelledby=" " />
<ProgressBar value={5} label="Visible retry label" ariaLabelledby="missing-target" />
<button type="button" onclick={() => (finished = true)}>Finish copy</button>
