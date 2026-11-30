<!--
  Supplies the catalogue and locale for the Hielo components inside it. `messages` is partial:
  each group merges over the enclosing catalogue (English outside any provider), so a nested
  provider changes only what it names. `locale` formats every number Hielo renders and the
  default text of number and date cells; it is inherited when omitted.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { provideHieloLocale, useHieloLocale } from './context.svelte.js';
  import { createFormatters } from './format.js';
  import { mergeMessages, type HieloMessagesInput } from './messages.js';

  let {
    locale,
    messages,
    children,
  }: {
    locale?: string | undefined;
    messages?: HieloMessagesInput | undefined;
    children: Snippet;
  } = $props();

  const parent = useHieloLocale();
  const merged = $derived(mergeMessages(parent.messages, messages));
  const resolved = $derived(locale ?? parent.locale);
  const format = $derived(createFormatters(resolved));
  provideHieloLocale({
    get locale() {
      return resolved;
    },
    get messages() {
      return merged;
    },
    get format() {
      return format;
    },
  });
</script>

{@render children()}
