<script lang="ts">
  import Divider from '../src/lib/layout/Divider.svelte';
</script>

<div style="width: 360px">
  <Divider id="wide"><strong>Uploaded documents</strong></Divider>
</div>
<div style="width: 110px">
  <Divider id="narrow">Uninterruptedsectionlabel</Divider>
</div>
<Divider id="plain" class="probe" />
<div style="display:flex; align-items:center; height:32px">
  <span>Start</span>
  <Divider id="vertical" orientation="vertical">Ignored vertical content</Divider>
  <span>End</span>
</div>
