<script lang="ts" module>
  export type TextProbe =
    | 'avatar'
    | 'picture'
    | 'link'
    | 'external'
    | 'list'
    | 'items'
    | 'divided-items'
    | 'padded-list'
    | 'prose'
    | 'forward';
</script>

<script lang="ts">
  import Avatar from '../src/lib/primitives/Avatar.svelte';
  import Link from '../src/lib/primitives/Link.svelte';
  import List from '../src/lib/layout/List.svelte';
  import TextContent from '../src/lib/layout/TextContent.svelte';
  import HieloLocale from '../src/lib/locale/HieloLocale.svelte';

  let { probe }: { probe: TextProbe } = $props();
  const rules = [
    { id: 'a', name: 'Archive', note: 'After 30 days' },
    { id: 'e', name: 'Expire', note: 'After a year' },
  ];
</script>

{#if probe === 'avatar'}
  <Avatar initials=" jd " ariaLabel="Jane Doe" />
  <Avatar initials="Ä𐐀x" />
  <Avatar initials="éva" />
  <Avatar ariaLabel="  " />
{:else if probe === 'picture'}
  <Avatar src="/p.png" initials="AH" ariaLabel="Astrid Holm" />
  <Avatar src="/p.png" initials="AH" />
  <Avatar src="  " initials="AH" />
{:else if probe === 'link'}
  <Link href="/report.csv" download="report.csv" rel="nofollow" target="_self">Report</Link>
{:else if probe === 'external'}
  <Link href="https://example.com" external>Docs</Link>
  <Link href="https://example.com" external target="_self" rel="noopener">Same</Link>
  <Link href="https://example.com/a.csv" external download="a.csv">Get</Link>
  <Link href="https://example.com" external aria-label="Guide" aria-describedby="note">x</Link>
  <HieloLocale messages={{ links: { newTab: 'Neuer Tab' } }}>
    <Link href="https://example.com" external>Hilfe</Link>
  </HieloLocale>
  <Link href="https://example.com" external target="_BLANK">Up</Link>
  <Link href="https://example.com/a.csv" external target="_blank" download="a.csv">Tab</Link>
  <Link href="/x" target="_blank">Plain</Link>
{:else if probe === 'list'}
  <List>
    <li>a</li>
    <li>b</li>
  </List>
  <List ordered plain size={4} start={3} reversed><li>1</li></List>
  <List ordered divided type="A" start={3}>
    <li>Choose</li>
    <li>Save</li>
  </List>
{:else if probe === 'items' || probe === 'divided-items'}
  <List ordered divided={probe === 'divided-items'} start={2} items={rules} key={(rule) => rule.id}>
    {#snippet icon(rule)}<i>{rule.id}</i>{/snippet}
    {#snippet content(rule)}{rule.name}{/snippet}
    {#snippet actions(rule)}<button>Edit {rule.name}</button>{/snippet}
    {#snippet secondary(rule)}{rule.note}{/snippet}
  </List>
  <List items={rules} key={(rule) => rule.id}>
    {#snippet content(rule)}{rule.name}{/snippet}
  </List>
{:else if probe === 'padded-list'}
  <List ordered divided size={4} itemPadding={3} start={3}>
    <li>Choose</li>
    <li>Save</li>
  </List>
  <List ordered divided itemPadding={2} start={2} items={rules} key={(rule) => rule.id}>
    {#snippet content(rule)}{rule.name}{/snippet}
  </List>
{:else if probe === 'prose'}
  <TextContent>
    <h3>Title</h3>
    <p class="mine">Text with <code>code</code> and <a href="/x">a link</a>.</p>
    <pre><code>x = 1</code></pre>
  </TextContent>
{:else}
  <Avatar id="av" class="mine" style="color: red" data-probe="av" title="av" />
  <Link id="li" class="mine" style="color: red" data-probe="li" aria-label="li">x</Link>
  <List id="ls" class="mine" style="color: red" data-probe="ls" aria-label="ls"><li>x</li></List>
  <TextContent id="tc" class="mine" style="color: red" data-probe="tc" aria-label="tc">
    x
  </TextContent>
{/if}
