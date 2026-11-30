<!--
  The path to the current page, in a navigation landmark. Every item but the last is a link; the
  last is the current page. When the path is wider than its region, the middle items collapse,
  from the first onward, behind a "Show path" button whose panel lists them as links; the first
  and last items always show. On the server and before measuring, nothing is collapsed.
-->
<script lang="ts" module>
  export interface BreadcrumbItem {
    text: string;
    href: string;
  }
</script>

<script lang="ts">
  import { tick } from 'svelte';
  import type { Attachment } from 'svelte/attachments';
  import '../primitives/visually-hidden.css';

  import { createAvailableWidth } from '../layout/available-width.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Link from '../primitives/Link.svelte';
  import Popover from '../primitives/Popover.svelte';

  let {
    items,
    ariaLabel,
    onfollow,
    class: className,
  }: {
    items: readonly BreadcrumbItem[];
    /** The landmark's name; the catalogue's `navigation.breadcrumbs` by default. */
    ariaLabel?: string | undefined;
    onfollow?: ((item: BreadcrumbItem, event: MouseEvent) => void) | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.navigation);
  const available = createAvailableWidth();
  // Each item's width and the overflow button's, from a hidden copy of the whole path.
  let widths = $state<{ items: number[]; overflow: number }>();

  const measure: Attachment<HTMLElement> = (copy) => {
    // Read the items so the copy is measured again when they change.
    void items.length;
    const update = () => {
      const entries = [...copy.children].map((child) => child.getBoundingClientRect().width);
      widths = { items: entries.slice(0, -1), overflow: entries.at(-1) ?? 0 };
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(copy);
    return () => observer.disconnect();
  };

  // How many middle items collapse: none while unmeasured or when the whole path fits.
  const collapsed = $derived.by(() => {
    const width = available.width;
    if (width === undefined || widths === undefined || items.length < 3) {
      return 0;
    }
    const sizes = widths.items;
    const total = sizes.reduce((sum, size) => sum + size, 0);
    if (total <= width) {
      return 0;
    }
    // Keep the first and last items and the overflow button, then trailing middle items that fit.
    let used = sizes[0]! + sizes.at(-1)! + widths.overflow;
    let shown = 0;
    for (let i = items.length - 2; i >= 1 && used + sizes[i]! <= width; i -= 1) {
      used += sizes[i]!;
      shown += 1;
    }
    return items.length - 2 - shown;
  });
  const hidden = $derived(items.slice(1, 1 + collapsed));

  // A resize can remove the focused link or the open overflow button; focus then moves to the
  // item now in the second place (the overflow button, or the link that replaced it).
  let nav = $state<HTMLElement>();
  $effect.pre(() => {
    void collapsed;
    const document = nav?.ownerDocument;
    if (!nav || !document || !nav.contains(document.activeElement)) {
      return;
    }
    void tick().then(() => {
      const active = document.activeElement;
      if (nav && (active === null || active === document.body)) {
        nav
          .querySelector<HTMLElement>('.hielo-breadcrumbs__item:nth-child(2) :is(a, button)')
          ?.focus();
      }
    });
  });
  const last = $derived(items.length - 1);

  function follow(item: BreadcrumbItem, event: MouseEvent) {
    if (
      !event.defaultPrevented &&
      event.button === 0 &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey
    ) {
      onfollow?.(item, event);
    }
  }
</script>

{#snippet crumb(item: BreadcrumbItem, index: number, measuring = false)}
  {#if index === last}
    <span class="hielo-breadcrumbs__current" aria-current="page">{item.text}</span>
  {:else}
    <Link href={item.href} onclick={measuring ? undefined : (event) => follow(item, event)}>
      {item.text}
    </Link>
  {/if}
{/snippet}

<nav
  bind:this={nav}
  {@attach available.attach}
  class={['hielo-breadcrumbs', className]}
  aria-label={ariaLabel ?? t.breadcrumbs}
>
  <ol class="hielo-breadcrumbs__list">
    {#each items as item, index (index)}
      {#if index === 1 && collapsed > 0}
        <li class="hielo-breadcrumbs__item">
          <Popover header={t.showPath}>
            {#snippet trigger()}<span aria-hidden="true">…</span><span
                class="hielo-visually-hidden"
              >
                {t.showPath}
              </span>{/snippet}
            <ol class="hielo-breadcrumbs__hidden">
              {#each hidden as entry, index (index)}
                <li>{@render crumb(entry, index + 1)}</li>
              {/each}
            </ol>
          </Popover>
        </li>
      {/if}
      {#if index === 0 || index > collapsed}
        <li class="hielo-breadcrumbs__item">{@render crumb(item, index)}</li>
      {/if}
    {/each}
  </ol>
  <div class="hielo-breadcrumbs__measure" aria-hidden="true" inert>
    <ol {@attach measure} class="hielo-breadcrumbs__list hielo-breadcrumbs__copy">
      {#each items as item, index (index)}
        <li class="hielo-breadcrumbs__item">{@render crumb(item, index, true)}</li>
      {/each}
      <li class="hielo-breadcrumbs__item"><Button>…</Button></li>
    </ol>
  </div>
</nav>

<style>
  .hielo-breadcrumbs {
    position: relative;
    min-width: 0;
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    color: var(--hielo-color-text);
  }

  .hielo-breadcrumbs__list {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    margin: 0;
    padding: 0;
    list-style: none;
    white-space: nowrap;
  }

  .hielo-breadcrumbs__item {
    display: flex;
    align-items: center;
  }

  /* A separator before every item but the first; decorative, so it is drawn, not text. */
  .hielo-breadcrumbs__item + .hielo-breadcrumbs__item::before {
    content: '';
    width: 0.4em;
    height: 0.4em;
    margin-inline: var(--hielo-space-2);
    border-block-start: 1.5px solid var(--hielo-color-text-secondary);
    border-inline-end: 1.5px solid var(--hielo-color-text-secondary);
    transform: rotate(45deg);
  }

  .hielo-breadcrumbs__item + .hielo-breadcrumbs__item:dir(rtl)::before {
    transform: rotate(-45deg);
  }

  .hielo-breadcrumbs__current {
    font-weight: var(--hielo-font-weight-strong);
  }

  /* Where even the first and last items do not fit, the current page's name is cut short. */
  .hielo-breadcrumbs__item:last-child {
    min-width: 0;
  }

  .hielo-breadcrumbs__item:last-child .hielo-breadcrumbs__current {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  /* The measuring copy: laid out at its natural width inside a clipped box, so it is never
     seen, reached or a cause of scrolling. */
  .hielo-breadcrumbs__measure {
    position: absolute;
    inset: 0;
    overflow: hidden;
    visibility: hidden;
    pointer-events: none;
  }

  .hielo-breadcrumbs__copy {
    width: max-content;
  }

  .hielo-breadcrumbs__hidden {
    display: grid;
    gap: var(--hielo-space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
</style>
