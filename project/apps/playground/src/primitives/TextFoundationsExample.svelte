<!--
  A station's maintainer, watchers (one with a picture, one whose picture fails to load) and help, built
  from Avatar, Link, List and TextContent; then the same parts written as plain elements with the
  layout classes, as a page that Svelte does not render would write it.
-->
<script lang="ts">
  import { Avatar, Button, Icon, Link, List, SpaceBetween, TextContent } from '@wolfmcnally/hielo';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  const copy = useDemoCopy('primitives.textFoundations');
  let padItems = $state(false);

  const inventory = 'data:text/csv,key%2Csize%0Areport-001.csv%2C1024%0A';
  const rule =
    'transition: { days: 30, readingState: DEEP_FROZEN, prefix: "readings/harbour/archive/2026/" }';
  const rules = $derived([
    {
      id: 'archive',
      name: copy('archive', 'Archive logs'),
      note: copy('archiveNote', 'Deep-freezes readings after 30 days.'),
    },
    {
      id: 'expire',
      name: copy('expire', 'Expire incomplete uploads after seven days without activity'),
    },
    {
      id: 'tag',
      name: copy('tag', 'Tag reports'),
      note: copy('tagNote', 'Adds a retention tag.'),
      fixed: true,
    },
  ]);
  let priorityIds = $state<readonly string[]>([]);
  let disableReorder = $state(false);
  const priorityRules = $derived(
    priorityIds.length ? priorityIds.map((id) => rules.find((rule) => rule.id === id)!) : rules,
  );

  // A drawn portrait, taller than wide, and an address that never decodes, so the initials stand
  // in for it.
  const portrait =
    'data:image/svg+xml,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="40" viewBox="0 0 32 40"><rect width="32" height="40" fill="#2f6f5e"/><circle cx="16" cy="16" r="7" fill="#f2d5b8"/><path d="M3 40a13 12 0 0 1 26 0z" fill="#f2d5b8"/></svg>',
    );
  const portrait2x = portrait.replace(
    encodeURIComponent('width="32" height="40"'),
    encodeURIComponent('width="64" height="80"'),
  );
  const portraitCandidates = `${portrait} 1x, ${portrait2x} 2x`;
  const missing = 'data:image/png;base64,AAAA';
  const watchers = [
    ['ML', 'Mira Lind', portrait, portraitCandidates],
    ['OK', 'Oskar Karlsson'],
    ['TS', 'Tove Strand', missing],
  ];
</script>

{#snippet retentionSentence()}
  {#each copy('retentionSentence', 'Marks readings older than {age} as {class}.').split(/(\{age\}|\{class\})/) as part, index (index)}
    {#if part === '{age}'}
      <strong>{copy('age', '30 days')}</strong>
    {:else if part === '{class}'}
      <code>DEEP_FROZEN</code>
    {:else}{part}{/if}
  {/each}
{/snippet}

<div class="region" data-testid="text-region">
  <h3>{copy('components', 'With the components')}</h3>
  <SpaceBetween data-testid="text-components">
    <div class="owner">
      <Avatar initials="AH" />
      <span>
        {copy('maintenance', 'Astrid Holm maintains {station}').replace(
          '{station}',
          'harbour-station',
        )}
      </span>
    </div>
    <SpaceBetween direction="horizontal" size={2}>
      {#each watchers as [initials, name, src, srcset] (name)}
        <Avatar {src} {srcset} {initials} ariaLabel={name} />
      {/each}
      <Avatar ariaLabel={copy('unassigned', 'Unassigned')} />
    </SpaceBetween>
    <List plain size={4} aria-label={copy('related', 'Related')}>
      <li><Link href="#/primitives/text-foundations">{copy('access', 'Access policies')}</Link></li>
      <li>
        <Link href={inventory} download="harbour-station.csv">
          {copy('export', 'Export inventory')}
        </Link>
      </li>
      <li>
        <Link
          href="https://example.com/station-guide"
          external
          style="font-size: var(--hielo-font-size-3); font-weight: var(--hielo-font-weight-strong)"
        >
          {copy('stationGuide', 'Station guide')}
        </Link>
      </li>
    </List>
    <List ordered divided start={3} data-testid="text-steps">
      <li>{copy('chooseReading', 'Choose a reading state.')}</li>
      <li>
        {copy('turnOn', 'Turn on versioning.')}
        <ul>
          <li>{copy('openStation', 'Open station settings.')}</li>
          <li>{copy('enableSave', 'Enable versioning and save.')}</li>
        </ul>
      </li>
    </List>
    <h4 id="text-rules-heading">{copy('rules', 'Rules on this station')}</h4>
    <label>
      <input type="checkbox" bind:checked={padItems} />
      {copy('padItems', 'Pad list items')}
    </label>
    <List
      divided
      itemPadding={padItems ? 3 : undefined}
      items={rules}
      key={(rule) => rule.id}
      aria-labelledby="text-rules-heading"
      data-testid="text-rules"
    >
      {#snippet icon(rule)}{#if !rule.fixed}<Icon name="settings" />{/if}{/snippet}
      {#snippet content(rule)}
        {#if rule.fixed}
          {rule.name}
        {:else}
          <Link href="#/primitives/text-foundations">{rule.name}</Link>
        {/if}
      {/snippet}
      {#snippet secondary(rule)}{#if rule.note}{rule.note}{/if}{/snippet}
      {#snippet actions(rule)}
        {#if !rule.fixed}<Button
            ariaLabel={copy('editNamed', 'Edit {rule}').replace('{rule}', () => rule.name)}
          >
            {copy('edit', 'Edit')}
          </Button>{/if}
      {/snippet}
    </List>
    <h4 id="text-priority-heading">{copy('rulePriority', 'Rule priority')}</h4>
    <label>
      <input type="checkbox" bind:checked={disableReorder} />
      {copy('disableReorder', 'Disable reordering')}
    </label>
    <List
      ordered
      divided
      items={priorityRules}
      key={(rule) => rule.id}
      reorder={{
        label: (rule) => rule.name,
        onReorder: (next) => (priorityIds = next.map((rule) => rule.id)),
        disabled: disableReorder,
      }}
      aria-labelledby="text-priority-heading"
      data-testid="text-priority"
    >
      {#snippet content(rule)}{rule.name}{/snippet}
    </List>
    <TextContent>
      <h4>{copy('lifecycle', 'Lifecycle rules')}</h4>
      <p>{@render retentionSentence()}</p>
      <ul>
        <li>{copy('applies', 'Rules apply to new and existing readings.')}</li>
        <li>
          {#each copy('historySentence', 'See the {link} for changes.').split(/(\{link\})/) as part, index (index)}
            {#if part === '{link}'}
              <a href="#/primitives/text-foundations">{copy('history', 'rule history')}</a>
            {:else}{part}{/if}
          {/each}
        </li>
      </ul>
      <List plain size={3} data-testid="text-nested-list">
        <li>
          {copy('owner', 'Owner:')}
          <Link href="#/primitives/text-foundations">Astrid Holm</Link>
        </li>
        <li>{copy('reviewed', 'Reviewed: {date}').replace('{date}', '2026-11-20')}</li>
      </List>
      <pre data-testid="text-code"><code>{rule}</code></pre>
    </TextContent>
  </SpaceBetween>

  <h3>{copy('classes', 'With the classes')}</h3>
  <div class="hielo-text-content" data-testid="text-classes">
    <div class="owner">
      <span class="hielo-avatar" aria-hidden="true">AH</span>
      <span>
        {#each copy('maintenance', 'Astrid Holm maintains {station}').split(/(\{station\})/) as part, index (index)}
          {#if part === '{station}'}
            <a class="hielo-link" href="#/primitives/text-foundations">harbour-station</a>
          {:else}{part}{/if}
        {/each}
      </span>
    </div>
    <h4>{copy('lifecycle', 'Lifecycle rules')}</h4>
    <p>{@render retentionSentence()}</p>
    <ul class="hielo-list hielo-list--plain hielo-list--size-3" role="list">
      <li>{copy('owner', 'Owner:')} <a href="#/primitives/text-foundations">Astrid Holm</a></li>
      <li>{copy('reviewed', 'Reviewed: {date}').replace('{date}', '2026-11-20')}</li>
    </ul>
    <ul class="hielo-list" aria-label={copy('summary', 'Rule summary')}>
      <li>
        <div class="hielo-list-item">
          <div class="hielo-list-item__icon" aria-hidden="true">⚙</div>
          <div class="hielo-list-item__main">
            <div class="hielo-list-item__row">
              <div class="hielo-list-item__content">{copy('archive', 'Archive logs')}</div>
            </div>
            <div class="hielo-list-item__secondary">
              {copy('archiveNote', 'Deep-freezes readings after 30 days.')}
            </div>
          </div>
        </div>
      </li>
    </ul>
  </div>
</div>

<style>
  .region {
    max-width: 36rem;
    margin-block: var(--hielo-space-4);
    padding: var(--hielo-space-4);
    border: 1px dashed var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
  }

  h3 {
    margin-block: var(--hielo-space-4) var(--hielo-space-3);
    font-size: var(--hielo-font-size-2);
  }

  .owner {
    display: flex;
    gap: var(--hielo-space-3);
    align-items: center;
  }
</style>
