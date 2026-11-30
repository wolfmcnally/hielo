<script lang="ts">
  import { untrack } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import LiveRegion from '../primitives/LiveRegion.svelte';

  let {
    query,
    count,
    composing,
    emptyText,
  }: {
    /** The committed text answered by the current options, while the popup is open. */
    query: string | undefined;
    count: number;
    composing: boolean;
    emptyText?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const announcer = createAnnouncer();
  let lastQuery: string | undefined;

  $effect(() => {
    if (query === undefined) {
      lastQuery = undefined;
      announcer.announce('');
    } else if (!composing) {
      const { matches, sentence } = locale.messages.states;
      const total = matches({ count, countText: locale.format.number(count) });
      const message =
        count === 0 && emptyText ? sentence({ first: total, second: emptyText }) : total;
      // The cleanup cancels a pending write during composition. Cancelling the composition
      // keeps a count already spoken, but can still deliver a current count that was pending.
      if (query !== lastQuery || message !== untrack(() => announcer.polite)) {
        lastQuery = query;
        announcer.announce(message);
      }
    }
    return () => announcer.dispose();
  });
</script>

<!-- Keep the visually hidden region mounted outside the popup, including before typing opens it. -->
<LiveRegion {announcer} class="hielo-choice-result-count" />
