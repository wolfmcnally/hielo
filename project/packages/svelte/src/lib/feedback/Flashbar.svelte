<!--
  Page-level notifications, stacked in the order given. Each one that arrives after the first
  render is announced once, assertively for an error and politely otherwise. The optional stack
  disclosure keeps the first notification visible. When a notification is removed or hidden
  while focused, focus moves to a visible neighbour, the disclosure button, or the region.
-->
<script lang="ts" module>
  import type { FeedbackType } from './severity.js';

  export interface FlashbarItem {
    /** Unique among the items; a notification is announced once per id. */
    id: string;
    type?: FeedbackType | undefined;
    header?: string | undefined;
    content?: string | undefined;
    /** Longer text behind a disclosure, collapsed at first. */
    details?: string | undefined;
    action?: { label: string; onClick: () => void } | undefined;
    /** Shows the dismiss button; remove the item from `items` here. */
    onDismiss?: (() => void) | undefined;
  }
</script>

<script lang="ts">
  import { tick, untrack } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { activeElementOf } from '../a11y/focus.js';
  import Button from '../primitives/Button.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Alert from './Alert.svelte';
  import { severityLabel } from './severity.js';

  let {
    items,
    collapsible = false,
    ariaLabel,
    class: className,
  }: {
    items: readonly FlashbarItem[];
    /** Let the user collapse the stack to its first item. Starts expanded. */
    collapsible?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  let region = $state<HTMLElement>();
  let toggle = $state<HTMLButtonElement>();
  let expanded = $state(true);
  const canCollapse = $derived(collapsible && items.length > 1);
  const shownItems = $derived(collapsible && !expanded ? items.slice(0, 1) : items);
  const hiddenCount = $derived(items.length - shownItems.length);
  const elements: Record<string, HTMLElement | null | undefined> = Object.create(null);
  const t = $derived(locale.messages);
  const join = (parts: string[]) =>
    parts.reduce((first, second) => t.states.sentence({ first, second }));

  // Arrivals waiting to be announced, per region. A batch is published at once and the next
  // one only after the announcer has written it, so a steady stream of arrivals cannot keep
  // replacing a pending message and silence the region.
  const SPACING_MS = 150;
  const queues = {
    polite: {
      messages: [] as string[],
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
    },
    assertive: {
      messages: [] as string[],
      timer: undefined as ReturnType<typeof setTimeout> | undefined,
    },
  };
  function publish(region: 'polite' | 'assertive') {
    const queue = queues[region];
    if (queue.messages.length === 0) {
      queue.timer = undefined;
      return;
    }
    announcer.announce(join(queue.messages), { assertive: region === 'assertive' });
    queue.messages = [];
    queue.timer = setTimeout(() => publish(region), SPACING_MS);
  }
  $effect(() => () => {
    clearTimeout(queues.polite.timer);
    clearTimeout(queues.assertive.timer);
  });

  // Ids already received; those in the first render are page content, not arrivals.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, not state
  const seen = new Set(untrack(() => items.map((item) => item.id)));
  $effect(() => {
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const parts = [item.header, item.content].filter((part): part is string => !!part);
      const severity = severityLabel(t, item.type ?? 'info');
      const message =
        parts.length === 0 ? severity : t.feedback.announcement({ severity, text: join(parts) });
      queues[item.type === 'error' ? 'assertive' : 'polite'].messages.push(message);
    }
    for (const region of ['polite', 'assertive'] as const) {
      if (queues[region].timer === undefined) publish(region);
    }
  });

  // Recover focus using the visible order. A focused item can leave it without being removed.
  let shown: string[] = untrack(() => shownItems.map((item) => item.id));
  $effect.pre(() => {
    const previous = shown;
    shown = shownItems.map((item) => item.id);
    const ids = new Set(shown);
    const active = activeElementOf(region);
    const index = previous.findIndex(
      (id) => !ids.has(id) && active !== null && elements[id]?.contains(active) === true,
    );
    const toggleDisappears = !canCollapse && active === untrack(() => toggle);
    if (index === -1 && !toggleDisappears) return;
    const position = index === -1 ? 0 : previous.slice(0, index).filter((id) => ids.has(id)).length;
    void tick().then(() => {
      // Focus can still be on the newly hidden item until the browser updates layout.
      const now = activeElementOf(region);
      const body = region?.ownerDocument.body ?? document.body;
      if (now !== null && now !== body && now !== active) return;
      const next = shown[Math.min(position, shown.length - 1)];
      ((next === undefined ? undefined : elements[next]) ?? toggle ?? region)?.focus();
    });
  });
</script>

<LiveRegion {announcer} />
<section
  bind:this={region}
  class={['hielo-flashbar', className]}
  aria-label={ariaLabel ?? locale.messages.feedback.notifications}
  tabindex="-1"
>
  {#if canCollapse}
    <div class="hielo-flashbar__disclosure">
      <Button bind:element={toggle} aria-expanded={expanded} onclick={() => (expanded = !expanded)}>
        {expanded
          ? t.choice.showFewer
          : t.choice.showMore({ count: hiddenCount, countText: locale.format.number(hiddenCount) })}
      </Button>
    </div>
  {/if}
  {#if items.length > 0}
    <ul class="hielo-flashbar__list" role="list">
      {#each items as item, index (item.id)}
        <li
          class="hielo-flashbar__item"
          hidden={index >= shownItems.length}
          tabindex="-1"
          bind:this={elements[item.id]}
        >
          {#snippet action()}
            <Button onclick={() => item.action?.onClick()}>{item.action?.label}</Button>
          {/snippet}
          <Alert
            type={item.type ?? 'info'}
            header={item.header}
            onDismiss={item.onDismiss}
            action={item.action ? action : undefined}
          >
            {#if item.content}<div>{item.content}</div>{/if}
            {#if item.details}
              <details class="hielo-flashbar__details">
                <summary>{locale.messages.feedback.details}</summary>
                <div>{item.details}</div>
              </details>
            {/if}
          </Alert>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .hielo-flashbar__disclosure {
    margin-block-end: var(--hielo-space-2);
  }

  .hielo-flashbar:focus-visible,
  .hielo-flashbar__item:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-flashbar__list {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-flashbar__item {
    border-radius: var(--hielo-radius-2);
  }

  .hielo-flashbar__details summary {
    cursor: pointer;
    color: var(--hielo-color-text-secondary);
  }

  .hielo-flashbar__details summary:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }
</style>
