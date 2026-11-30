<script lang="ts">
  import CalendarGrid from '../src/lib/date/CalendarGrid.svelte';

  let { ariaLabel, labelledBy }: { ariaLabel?: string; labelledBy?: string } = $props();
</script>

<span id="calendar-caption">Report dates</span>
<CalendarGrid
  {ariaLabel}
  {labelledBy}
  focusDate="2026-11-11"
  today="2026-11-11"
  onselect={() => {}}
/>
