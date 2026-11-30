<script lang="ts">
  import {
    Button,
    Container,
    ContentLayout,
    Form,
    FormField,
    Header,
    Input,
  } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives');
  let pageName = $state('');
  let panelName = $state('');

  function readName(event: SubmitEvent & { currentTarget: HTMLFormElement }): string {
    event.preventDefault();
    return String(new FormData(event.currentTarget).get('name') ?? '');
  }
</script>

{#snippet editor(headingId: string, save: (name: string) => void)}
  <Form aria-labelledby={headingId} onsubmit={(event) => save(readName(event))}>
    <FormField label={copy('form.name', 'Name')}>
      <Input name="name" required />
    </FormField>
    {#snippet actions()}
      <Button type="submit" variant="primary">
        {copy('layoutFoundations.saveSettings', 'Save settings')}
      </Button>
    {/snippet}
  </Form>
{/snippet}

<ContentLayout padding="inset" maxContentWidth="32rem" data-testid="page-form-layout">
  {#snippet header()}
    <Header level={3} headingId="page-form-title">
      {copy('form.pageSettings', 'Page settings')}
    </Header>
  {/snippet}
  {@render editor('page-form-title', (name) => (pageName = name))}
  <p>{copy('form.submitted', 'Submitted:')} <output>{pageName}</output></p>
</ContentLayout>

<Container data-testid="embedded-form-layout">
  {#snippet header()}
    <Header level={3} headingId="panel-form-title">
      {copy('form.panelSettings', 'Panel settings')}
    </Header>
  {/snippet}
  {@render editor('panel-form-title', (name) => (panelName = name))}
  <p>{copy('form.submitted', 'Submitted:')} <output>{panelName}</output></p>
</Container>
