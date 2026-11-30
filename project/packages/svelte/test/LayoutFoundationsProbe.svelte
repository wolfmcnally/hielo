<script lang="ts">
  import ColumnLayout, { type ColumnCount } from '../src/lib/layout/ColumnLayout.svelte';
  import Container from '../src/lib/layout/Container.svelte';
  import ContentLayout from '../src/lib/layout/ContentLayout.svelte';
  import Divider from '../src/lib/layout/Divider.svelte';
  import Header, { type HeadingLevel } from '../src/lib/layout/Header.svelte';

  let {
    probe,
    columns,
    level,
  }: {
    probe:
      | 'columns'
      | 'container'
      | 'container-body'
      | 'header'
      | 'sticky'
      | 'page'
      | 'divider'
      | 'forward';
    columns?: ColumnCount;
    level?: HeadingLevel;
  } = $props();
</script>

{#if probe === 'columns'}
  <ColumnLayout {columns}>
    <div>a</div>
    {#if false}<div>hidden</div>{/if}
    <div>b</div>
    <div>c</div>
  </ColumnLayout>
{:else if probe === 'container'}
  <Container>
    {#snippet header()}<span>Head</span><span>More</span>{/snippet}
    <p>Body</p>
    {#snippet footer()}<button type="button">Save</button>{/snippet}
  </Container>
{:else if probe === 'container-body'}
  <Container><p>Body</p></Container>
{:else if probe === 'header'}
  <Header {level} headingId="h">
    Settings
    {#snippet description()}Storage and access{/snippet}
    {#snippet actions()}<button type="button">Edit</button>{/snippet}
  </Header>
{:else if probe === 'sticky'}
  <Header sticky stickyOffset="0.5rem">Activity</Header>
  <Header sticky>Archive</Header>
  <Header stickyOffset="0.5rem">Notes</Header>
  <Header style="inset-block-start: 3rem; color: red">Authored</Header>
  <Header sticky stickyOffset="1rem" style="inset-block-start: 3rem">Both</Header>
  <Header sticky stickyOffset="0; position: static">Injected</Header>
  <Header sticky stickyOffset="nonsense">Nonsense</Header>
  <Header sticky stickyOffset="calc(var(--top, 0.5rem) + (4px * 2))">Nested</Header>
  <Header sticky stickyOffset="calc(" style="color: red">Unterminated</Header>
{:else if probe === 'page'}
  <main>
    <ContentLayout>
      {#snippet header()}<Header level={1}>Station</Header>{/snippet}
      <Container>
        {#snippet header()}<Header level={2}>General</Header>{/snippet}
        <ColumnLayout columns={3}>
          <div>Region</div>
          <div>Owner</div>
        </ColumnLayout>
        <Divider />
        <ColumnLayout><div>Size</div></ColumnLayout>
      </Container>
    </ContentLayout>
  </main>
{:else if probe === 'divider'}
  <Divider aria-hidden="true" />
{:else}
  <ColumnLayout id="cl" class="mine" style="color: red" data-probe="cl" aria-label="cl">
    x
  </ColumnLayout>
  <Container id="co" class="mine" style="color: red" data-probe="co" aria-label="co">x</Container>
  <Header id="he" class="mine" style="color: red" data-probe="he" aria-label="he">x</Header>
  <ContentLayout id="ct" class="mine" style="color: red" data-probe="ct" aria-label="ct">
    x
  </ContentLayout>
  <Divider id="di" class="mine" style="color: red" data-probe="di" aria-label="di" />
{/if}
