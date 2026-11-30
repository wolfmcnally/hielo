<!--
  A panel anchored to an edge of the viewport, for help or supporting detail beside the page.
  The page remains interactive by default and with a visual-only backdrop. An explicitly
  modal backdrop makes the page inert using the native dialog element.
-->
<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import type { Attachment } from 'svelte/attachments';

  import { captureFocus } from '../a11y/focus.js';
  import Header from '../layout/Header.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';

  let {
    open = $bindable(false),
    autoFocus = true,
    returnFocus,
    placement = 'end',
    stickyOffset,
    contentInset = 'default',
    backdrop = 'none',
    header,
    role,
    ariaLabel,
    ariaLabelledby,
    actions: headerActions,
    closeLabel,
    closePlacement = 'header',
    closeAction,
    footer,
    children,
    class: className,
  }: {
    open?: boolean | undefined;
    /** Move and restore focus for this nonmodal opening. True by default. */
    autoFocus?: boolean | undefined;
    /** Fallback when the previous element cannot take focus. A function resolves on close. */
    returnFocus?: HTMLElement | null | (() => HTMLElement | null | undefined) | undefined;
    /** Which viewport edge holds the drawer on a wide screen. */
    placement?: 'start' | 'end' | 'top' | 'bottom' | undefined;
    /** Occupied space in pixels at the viewport's block start. Applies while docked. */
    stickyOffset?: number | undefined;
    /** Use the standard body gutters or let the body reach both inline edges. */
    contentInset?: 'default' | 'none' | undefined;
    /** No backdrop, visual dimming, or a modal backdrop that blocks the page. */
    backdrop?: 'none' | 'dim' | 'modal' | undefined;
    /** The visible heading. It supplies the accessible name by default. */
    header: string;
    /** Nonmodal landmark role. A modal drawer always uses its native dialog role. */
    role?: 'complementary' | 'region' | undefined;
    /** Accessible name when the heading is insufficient. */
    ariaLabel?: string | undefined;
    /** Space-separated IDs of elements that name the drawer, taking precedence over ariaLabel. */
    ariaLabelledby?: string | undefined;
    /** Controls shown beside the heading, before any header close control. */
    actions?: Snippet | undefined;
    /** The default close button's name; the catalogue's `dialogs.close` by default. */
    closeLabel?: string | undefined;
    /** Where to put the close control. Defaults to 'header'. */
    closePlacement?: 'header' | 'footer' | undefined;
    /** Replaces the default button. Render a named control that invokes the supplied close function. */
    closeAction?: Snippet<[close: () => void]> | undefined;
    /** Content after the body that can stay visible during scrolling on wide screens. */
    footer?: Snippet | undefined;
    children: Snippet;
    class?: string | undefined;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const modal = $derived(backdrop === 'modal');
  const offset = $derived(
    stickyOffset !== undefined && Number.isFinite(stickyOffset) && stickyOffset > 0
      ? `${stickyOffset}px`
      : undefined,
  );
  const name = $derived(ariaLabel?.trim() || undefined);
  const nameIds = $derived(ariaLabelledby?.trim() || undefined);
  let drawerElement = $state<HTMLElement>();
  let stickyFooterHeight = $state(0);

  const measureFooter: Attachment<HTMLElement> = (element) => {
    const drawer = element.parentElement!;
    const measure = () => {
      const height = element.offsetHeight;
      // Keep room to see and navigate the body above a pinned footer.
      stickyFooterHeight = drawer.clientHeight - height >= 148 ? height : 0;
    };
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(drawer);
    observer.observe(element);
    return () => {
      observer.disconnect();
      stickyFooterHeight = 0;
    };
  };

  /** Focuses the open drawer, including when automatic focus is disabled. */
  export function focus(): void {
    drawerElement?.focus();
  }

  function close(): void {
    open = false;
  }

  // On opening, focus moves to the drawer; when it closes with focus inside, focus goes back.
  const focusDrawer: Attachment<HTMLElement> = (drawer) => {
    const dialog = drawer instanceof HTMLDialogElement ? drawer : undefined;
    // Read the setting on open. Changing it while open does not replay a focus transition.
    if (!dialog && !untrack(() => autoFocus)) {
      return;
    }
    const document = drawer.ownerDocument;
    const previous = captureFocus(document);
    if (dialog) {
      dialog.showModal();
    } else {
      drawer.focus();
    }
    return () => {
      // The closing update can remove the opener or render a new fallback.
      void tick().then(() => {
        if (drawerElement?.isConnected) {
          return;
        }
        const active = document.activeElement;
        if (active && active !== document.body && !drawer.contains(active)) {
          return;
        }
        const fallback = typeof returnFocus === 'function' ? returnFocus() : returnFocus;
        previous.restore(fallback?.ownerDocument === document ? fallback : undefined);
      });
    };
  };
</script>

{#snippet closeControl()}
  {#if closeAction}
    {@render closeAction(close)}
  {:else}
    <Button variant="icon" ariaLabel={closeLabel ?? locale.messages.dialogs.close} onclick={close}>
      {#snippet icon()}<Icon name="close" />{/snippet}
    </Button>
  {/if}
{/snippet}

{#snippet headerControls()}
  {@render headerActions?.()}
  {#if closePlacement === 'header'}{@render closeControl()}{/if}
{/snippet}

{#if open}
  {#if backdrop === 'dim'}
    <div class="hielo-drawer__backdrop" aria-hidden="true"></div>
  {/if}
  <!-- Escape is handled inside the drawer. -->
  <svelte:element
    this={modal ? 'dialog' : 'aside'}
    bind:this={drawerElement}
    {@attach focusDrawer}
    class={['hielo-drawer', className]}
    class:hielo-drawer--start={placement === 'start'}
    class:hielo-drawer--top={placement === 'top'}
    class:hielo-drawer--bottom={placement === 'bottom'}
    class:hielo-drawer--dim={backdrop === 'dim'}
    class:hielo-drawer--modal={modal}
    style:--_hielo-drawer-sticky-offset={offset}
    style:--_hielo-drawer-footer-inset={stickyFooterHeight ? `${stickyFooterHeight}px` : undefined}
    role={modal ? undefined : role}
    aria-label={name ?? (nameIds ? header : undefined)}
    aria-labelledby={nameIds ?? (name ? undefined : `${id}-heading`)}
    tabindex={modal ? undefined : -1}
    onkeydown={(event: KeyboardEvent) => {
      if (!modal && event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        close();
      }
    }}
    oncancel={(event: Event) => {
      event.preventDefault();
      close();
    }}
    onclose={close}
  >
    <Header
      headingId="{id}-heading"
      actions={headerActions || closePlacement === 'header' ? headerControls : undefined}
    >
      {header}
    </Header>
    <div class="hielo-drawer__body" class:hielo-drawer__body--flush={contentInset === 'none'}>
      {@render children()}
    </div>
    {#if footer || closePlacement === 'footer'}
      <div
        class="hielo-drawer__footer"
        class:hielo-drawer__footer--sticky={stickyFooterHeight > 0}
        {@attach measureFooter}
      >
        {@render footer?.()}
        {#if closePlacement === 'footer'}{@render closeControl()}{/if}
      </div>
    {/if}
  </svelte:element>
{/if}

<style>
  :global(html:has(dialog.hielo-drawer--modal:modal)) {
    overflow: hidden;
  }

  .hielo-drawer__backdrop {
    position: fixed;
    inset: 0;
    z-index: 9;
    background: var(--hielo-color-backdrop);
    pointer-events: none;
  }

  .hielo-drawer {
    --_hielo-drawer-sticky-offset: 0px;
    /* Leave a usable scrollport when viewport chrome takes up most of the height. */
    --_hielo-drawer-block-start: min(var(--_hielo-drawer-sticky-offset), max(0px, 100dvh - 148px));
    position: fixed;
    inset-block: var(--_hielo-drawer-block-start) 0;
    inset-inline-end: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-3);
    box-sizing: border-box;
    width: min(360px, 100vw);
    padding: var(--hielo-space-4);
    overflow-y: auto;
    border-inline-start: 1px solid var(--hielo-color-border);
    background: var(--hielo-color-surface-raised);
    box-shadow: var(--hielo-shadow-overlay);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
  }

  .hielo-drawer--modal {
    inset-inline-start: auto;
    height: auto;
    max-width: none;
    max-height: none;
    margin: 0;
    border-block: 0;
    border-inline-end: 0;
    overscroll-behavior: contain;
  }

  .hielo-drawer--modal:not([open]) {
    display: none;
  }

  .hielo-drawer--modal::backdrop {
    background: var(--hielo-color-backdrop);
  }

  .hielo-drawer--start {
    inset-inline-start: 0;
    inset-inline-end: auto;
    border-inline-start: 0;
    border-inline-end: 1px solid var(--hielo-color-border);
  }

  .hielo-drawer--top,
  .hielo-drawer--bottom {
    inset-inline: 0;
    width: auto;
    max-block-size: min(50dvh, 100dvh - var(--_hielo-drawer-block-start));
    border-inline-start: 0;
  }

  .hielo-drawer--top {
    inset-block-end: auto;
    border-block-end: 1px solid var(--hielo-color-border);
  }

  .hielo-drawer--bottom {
    inset-block-start: auto;
    border-block-start: 1px solid var(--hielo-color-border);
  }

  .hielo-drawer__body--flush {
    margin-inline: calc(-1 * var(--hielo-space-4));
  }

  .hielo-drawer__footer {
    flex: none;
    margin-block-start: auto;
  }

  @media (width > 600px) {
    .hielo-drawer {
      scroll-padding-block-end: var(--_hielo-drawer-footer-inset, 0px);
    }

    .hielo-drawer__footer--sticky {
      position: sticky;
      inset-block-end: 0;
      background: var(--hielo-color-surface-raised);
    }
  }

  /* Keep the nonmodal drawer in the page flow on small screens. */
  @media (max-width: 600px) {
    .hielo-drawer:not(.hielo-drawer--modal) {
      position: static;
      width: auto;
      max-block-size: none;
      box-shadow: none;
      border-inline: 0;
      border-block-end: 0;
      border-block-start: 1px solid var(--hielo-color-border);
    }

    .hielo-drawer.hielo-drawer--dim {
      position: relative;
      inset: auto;
    }
  }

  .hielo-drawer:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }
</style>
