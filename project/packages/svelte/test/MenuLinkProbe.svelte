<script lang="ts">
  import Menu from '../src/lib/primitives/Menu.svelte';

  let command = $state('');
</script>

<Menu
  label="Actions"
  items={[
    { id: 'command', text: 'Rename' },
    { id: 'report', text: 'Report', href: '#report' },
    { id: 'export', text: 'Export report', href: '#export', target: '_blank', rel: 'noopener' },
    {
      id: 'locked',
      text: 'Locked report',
      href: '#locked',
      disabled: true,
      disabledReason: 'No access',
    },
  ]}
  onItemClick={(id) => (command = id)}
/>
<output>{command}</output>
