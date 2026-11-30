<script lang="ts">
  import Menu from '../src/lib/primitives/Menu.svelte';
  let activation = $state('');
</script>

<Menu
  label="Actions"
  items={[
    { id: 'view', text: 'View', description: 'Read the report' },
    { id: 'save', text: 'Save', ariaLabel: 'Save the first report', description: 'Save a copy' },
    {
      id: 'remove',
      text: 'Remove',
      ariaLabel: 'Remove the selected report',
      disabled: true,
      disabledReason: 'The report is locked',
    },
  ]}
  onItemClick={(id) => (activation = id)}
/>

<output>{activation}</output>
