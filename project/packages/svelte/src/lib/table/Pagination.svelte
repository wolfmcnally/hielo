<!--
  Page controls. Numbered pages appear only for offset pages with a known page count; cursor
  pages and unknown counts get Previous and Next with the current page number, never a total
  the source did not supply. With `openEnd`, an offset listing of unknown count is numbered
  up to the last page the collection has confirmed, followed by a note that more pages may
  exist until the collection knows the exact end.
-->
<script lang="ts" generics="T">
  import {
    pageWindow,
    queriesEqual,
    scopesEqual,
    type CollectionQuery,
    type PageControl,
  } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { moveFocus } from '../a11y/focus.js';
  import FormField from '../form/FormField.svelte';
  import Input from '../form/Input.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import { followFormReset } from '../primitives/form-reset.js';
  import '../primitives/no-select.css';
  import type { ResourceCollection } from '../state/collection.svelte.js';
  import '../primitives/visually-hidden.css';

  let {
    collection,
    label,
    variant = 'normal',
    disabled = false,
    jumpToPage,
    openEnd = false,
    announcePageChanges = true,
    onNavigate,
  }: {
    collection: ResourceCollection<T>;
    label?: string | undefined;
    variant?: 'normal' | 'compact' | undefined;
    /** Prevents all page navigation. */
    disabled?: boolean | undefined;
    /** Localized copy for the optional jump control on known offset pages. */
    jumpToPage?: { inputLabel: string; buttonLabel: string; invalidMessage: string } | undefined;
    /**
     * Numbers an offset listing of unknown count up to its confirmed pages (the collection's
     * `pageFrontier`); an unconfirmed current page shows as text.
     */
    openEnd?: boolean | undefined;
    /** Set false when the surrounding collection view announces page changes. */
    announcePageChanges?: boolean | undefined;
    /** Called after a page control is activated, with the requested page. */
    onNavigate?: ((page: number) => void) | undefined;
  } = $props();

  const locale = useHieloLocale();
  const index = $derived(collection.pageIndex);
  const count = $derived(
    collection.query.page?.kind === 'offset' ? collection.counts.pageCount : undefined,
  );
  const frontier = $derived(openEnd ? collection.pageFrontier : undefined);
  // Open-ended numbering starts only once the current page itself is confirmed.
  const known = $derived(
    frontier !== undefined && index !== undefined && index <= frontier.confirmed
      ? frontier
      : undefined,
  );
  const atEnd = $derived(
    frontier?.exhausted === true && index !== undefined && index >= frontier.confirmed,
  );
  const controls = $derived.by((): (PageControl | { kind: 'more' })[] | undefined => {
    if (variant !== 'normal' || index === undefined) return undefined;
    if (count !== undefined) return pageWindow(index, count);
    if (known === undefined) return undefined;
    const window = pageWindow(index, known.confirmed);
    return known.exhausted ? window : [...window, { kind: 'more' }];
  });
  const canNext = $derived(collection.canNextPage && !atEnd);

  const announcer = createAnnouncer();
  let requested:
    { collection: ResourceCollection<T>; query: CollectionQuery; page: number } | undefined;
  $effect(() => {
    const current = collection;
    const query = current.query;
    const page = index;
    const settled = current.status === 'loaded' && !current.stale;
    const enabled = announcePageChanges;
    return untrack(() => {
      if (requested === undefined) return;
      if (
        !enabled ||
        requested.collection !== current ||
        !scopesEqual(requested.query, query) ||
        requested.query.page?.kind !== query.page?.kind ||
        requested.query.page?.size !== query.page?.size
      ) {
        requested = undefined;
        return;
      }
      if (page !== requested.page) {
        // A controlled collection can still be on the original query while considering a request.
        if (!queriesEqual(requested.query, query)) requested = undefined;
        return;
      }
      if (!settled) return;
      requested = undefined;
      announcer.announce(locale.messages.states.page({ pageText: locale.format.number(page) }));
      // Cancel the delayed write if the accepted page is superseded or this pager unmounts.
      return () => announcer.dispose();
    });
  });

  function navigate(page: number, change: () => void) {
    if (announcePageChanges) requested = { collection, query: collection.query, page };
    change();
    onNavigate?.(page);
  }

  // With `openEnd`, a page number of this pager that the frontier removes while it has focus
  // hands focus to a control that remains here. Known counts keep their default behaviour.
  let nav = $state<HTMLElement>();
  let displaced: HTMLElement | undefined;
  $effect.pre(() => {
    void controls;
    const active = frontier === undefined ? null : nav?.ownerDocument.activeElement;
    displaced =
      active instanceof HTMLElement &&
      nav?.contains(active) &&
      active.classList.contains('hielo-pagination__page')
        ? active
        : undefined;
  });
  $effect(() => {
    void controls;
    const document = nav?.ownerDocument;
    const lost = document?.activeElement === null || document?.activeElement === document?.body;
    if (nav && displaced && !displaced.isConnected && lost) {
      const steps = [...nav.querySelectorAll<HTMLButtonElement>('.hielo-pagination__step')];
      const target =
        nav.querySelector<HTMLButtonElement>('[aria-current="page"]') ??
        steps.find((step) => !step.disabled && step.getAttribute('aria-disabled') !== 'true') ??
        steps[0];
      if (target) moveFocus(target);
    }
    displaced = undefined;
  });

  // The current page's accent, Pagination's own state style, given through Button's inline style
  // so that it holds over Button's hover and disabled looks.
  const CURRENT =
    'border-color: var(--hielo-color-accent); background: var(--hielo-color-accent); color: var(--hielo-color-text-on-accent)';

  let jumpBox = $state<HTMLElement>();
  // A native reset restores the field's value; the draft and validation follow it.
  const followReset = followFormReset(() => {
    draft = jumpBox?.querySelector('input')?.value;
    invalid = false;
  });
  let draft = $state<string>();
  let invalid = $state(false);

  $effect(() => {
    // Any accepted page change replaces the draft with the current page.
    void index;
    draft = undefined;
    invalid = false;
  });

  function jump() {
    // The live value, so a form reset or any change without an input event is what is read.
    const input = jumpBox?.querySelector('input');
    if (disabled || !jumpToPage || count === undefined || count < 1 || !input) return;
    input.focus();
    let entered = input.value.trim();
    for (let digit = 0; digit < 10; digit += 1) {
      entered = entered.replaceAll(locale.format.number(digit), String(digit));
    }
    const target = /^\d+$/.test(entered) ? Number(entered) : NaN;
    invalid = !Number.isSafeInteger(target) || target < 1 || target > count;
    if (invalid) return;
    draft = undefined;
    if (target !== index) {
      navigate(target, () => collection.goToPage(target));
    }
  }

  function go(step: 1 | -1) {
    if (!disabled && (step === 1 ? canNext : collection.canPreviousPage)) {
      const target = (index ?? 1) + step;
      navigate(target, () => {
        if (step === 1) {
          collection.nextPage();
        } else {
          collection.previousPage();
        }
      });
    }
  }
</script>

{#if index !== undefined}
  <nav
    bind:this={nav}
    class="hielo-pagination"
    aria-label={label ?? locale.messages.pagination.label}
  >
    <Button
      class="hielo-pagination__step"
      {disabled}
      aria-disabled={!disabled && !collection.canPreviousPage ? 'true' : undefined}
      onclick={() => go(-1)}
    >
      {locale.messages.pagination.previous}
    </Button>
    {#if controls}
      <ul class="hielo-pagination__pages">
        {#each controls as control, at (control.kind === 'page' ? control.index : `${control.kind}-${at}`)}
          <li>
            {#if control.kind === 'page'}
              <Button
                class="hielo-pagination__page"
                narrow
                ariaLabel={locale.messages.pagination.page({
                  pageText: locale.format.number(control.index),
                })}
                {disabled}
                aria-current={control.index === index ? 'page' : undefined}
                style={control.index === index ? CURRENT : undefined}
                onclick={() => {
                  if (!disabled && control.index !== index) {
                    navigate(control.index, () => collection.goToPage(control.index));
                  }
                }}
              >
                {locale.format.number(control.index)}
              </Button>
            {:else if control.kind === 'gap'}
              <span class="hielo-pagination__gap hielo-no-select" aria-hidden="true">…</span>
            {:else}
              <span class="hielo-pagination__gap hielo-no-select">
                <span aria-hidden="true">…</span>
                <span class="hielo-visually-hidden">{locale.messages.pagination.morePages}</span>
              </span>
            {/if}
          </li>
        {/each}
      </ul>
    {:else}
      {@const total = count !== undefined && count > 0 ? count : known?.confirmed}
      <span class="hielo-pagination__current">
        {#if variant === 'compact' && known !== undefined && !known.exhausted}
          {locale.messages.pagination.pageAtLeast({
            pageText: locale.format.number(index),
            countText: locale.format.number(known.confirmed),
          })}
        {:else}
          {locale.messages.pagination.page({
            pageText:
              variant === 'compact' && total !== undefined
                ? `${locale.format.number(index)} / ${locale.format.number(total)}`
                : locale.format.number(index),
          })}
        {/if}
      </span>
    {/if}
    <Button
      class="hielo-pagination__step"
      {disabled}
      aria-disabled={!disabled && !canNext ? 'true' : undefined}
      onclick={() => go(1)}
    >
      {locale.messages.pagination.next}
    </Button>
    {#if jumpToPage && count !== undefined && count > 0}
      <div class="hielo-pagination__jump" bind:this={jumpBox} {@attach followReset}>
        <FormField
          label={jumpToPage.inputLabel}
          error={invalid
            ? jumpToPage.invalidMessage.trim() || locale.messages.fields.error
            : undefined}
        >
          <Input
            inputmode="numeric"
            {disabled}
            value={draft ?? locale.format.number(index)}
            oninput={(event) => {
              draft = event.currentTarget.value;
              invalid = false;
            }}
            onkeydown={(event) => {
              if (event.key === 'Enter' && !event.isComposing) {
                event.preventDefault();
                jump();
              }
            }}
          />
          {#snippet secondaryControl()}
            <Button {disabled} onclick={jump}>{jumpToPage.buttonLabel}</Button>
          {/snippet}
        </FormField>
      </div>
    {/if}
  </nav>
  {#if announcePageChanges}
    <LiveRegion {announcer} class="hielo-no-select" />
  {/if}
{/if}

<style>
  .hielo-pagination {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  .hielo-pagination__pages {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-1);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hielo-pagination__gap,
  .hielo-pagination__current {
    padding: 0 var(--hielo-space-2);
    color: var(--hielo-color-text-secondary);
  }
</style>
