<script lang="ts">
  import { HieloLocale } from '@wolfmcnally/hielo';
  import type { Component } from 'svelte';

  import { demoLabel, demoMessages, type DemoLocale } from './locale.js';

  let {
    locale,
    variant,
  }: {
    locale: DemoLocale;
    variant: {
      id: string;
      component: Component<{ labels?: Record<string, string | undefined> }>;
      labels?: Readonly<Record<string, string>>;
    };
  } = $props();

  const copy = $derived(
    variant.labels &&
      Object.fromEntries(
        Object.entries(variant.labels).map(([prop, key]) => [prop, demoLabel(locale.tag, key)]),
      ),
  );
</script>

<div class="hielo-demo" lang={locale.tag} dir={locale.dir}>
  <HieloLocale locale={locale.tag} messages={demoMessages[locale.tag]}>
    {#if copy}
      <variant.component labels={copy} />
    {:else}
      <variant.component />
    {/if}
  </HieloLocale>
</div>
