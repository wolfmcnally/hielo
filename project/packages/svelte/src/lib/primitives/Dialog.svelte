<!--
  A modal dialog on the native <dialog> element: the page behind is inert, Escape, the close
  button and the backdrop dismiss it, and focus returns to where it was. The caller can refuse
  every route while busy, or ask to decide each attempt.
-->
<script lang="ts" module>
  export type DismissReason = 'escape' | 'close-button' | 'backdrop';
  /** A user's attempt to dismiss; `preventDefault()` keeps the dialog open. */
  export type DismissRequest = { readonly reason: DismissReason; preventDefault(): void };
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { captureFocus, type CapturedFocus } from '../a11y/focus.js';
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import { useHieloLocale } from '../locale/context.svelte.js';

  let {
    open = $bindable(false),
    header,
    children,
    footer,
    size = 'medium',
    width,
    height,
    placement = 'center',
    contentInset = 'default',
    closeLabel,
    closeButton,
    returnFocus,
    class: className,
    dismissDisabledReason,
    onDismissRequest,
    onDismiss,
  }: {
    open?: boolean | undefined;
    header: string | Snippet;
    children: Snippet;
    footer?: Snippet | undefined;
    size?: 'small' | 'medium' | 'large' | 'x-large' | 'xx-large' | 'max' | undefined;
    /** CSS width. Takes precedence over the size preset, within the viewport gutters. */
    width?: string | undefined;
    /** CSS height. Defaults to the content height, within the viewport gutters. */
    height?: string | undefined;
    /** Where the modal sits vertically, within the viewport gutters. */
    placement?: 'center' | 'top' | 'bottom' | undefined;
    /** Use 'none' when the body content supplies its own spacing. */
    contentInset?: 'default' | 'none' | undefined;
    closeLabel?: string | undefined;
    /** Header close control: omit for the default, use false to hide it, or supply a snippet. */
    closeButton?:
      | false
      | Snippet<
          [
            {
              dismiss: () => void;
              label: string;
              disabled: boolean;
              disabledReason: string | undefined;
            },
          ]
        >
      | undefined;
    /**
     * Receives focus on close when the element focused before opening is gone; a function is
     * asked at that moment, for a target that may have changed while the dialog was open.
     */
    returnFocus?: HTMLElement | null | (() => HTMLElement | null | undefined) | undefined;
    class?: string | undefined;
    /** While set, every user route is refused and the close button shows this reason. */
    dismissDisabledReason?: string | undefined;
    /** Asked before an enabled user route closes the dialog; it may prevent the close. */
    onDismissRequest?: ((request: DismissRequest) => void) | undefined;
    /** A user route was accepted: called after `open` becomes false. */
    onDismiss?: ((reason: DismissReason) => void) | undefined;
  } = $props();
  const locale = useHieloLocale();

  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();
  let captured: CapturedFocus | undefined;
  let pressedBackdrop = false;
  const refused = $derived(!!dismissDisabledReason);
  const dismissLabel = $derived(closeLabel ?? locale.messages.dialogs.close);
  // A dialog that may refuse takes Escape itself: `closedby="none"` stops the browser's close
  // request, which a second, held or unfocused Escape would otherwise make uncancellable.
  const guarded = $derived(refused || !!onDismissRequest);

  // `open` drives the native element. Each dismissal sets it false and reports its reason
  // once; any other native close only brings `open` into line.
  $effect(() => {
    if (!dialog) {
      return;
    }
    if (open && !dialog.open) {
      captured = captureFocus(dialog.ownerDocument);
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  });

  function dismiss(reason: DismissReason) {
    if (!open || refused) {
      return;
    }
    let prevented = false;
    onDismissRequest?.({ reason, preventDefault: () => (prevented = true) });
    if (prevented) {
      return;
    }
    open = false;
    onDismiss?.(reason);
  }

  function dismissFromCloseButton() {
    dismiss('close-button');
  }

  // Escape inside a guarded dialog. It yields to a composition, to a search field the browser
  // clears, to a dialog nested in it, to a layer inside that handled the key, and to an open
  // popover the browser closes first.
  function onkeydown(event: KeyboardEvent) {
    const target = event.target;
    if (
      !guarded ||
      event.key !== 'Escape' ||
      event.isComposing ||
      (target instanceof HTMLInputElement &&
        target.type === 'search' &&
        target.value !== '' &&
        !target.readOnly &&
        !target.disabled) ||
      (target instanceof Element && target.closest('dialog') !== dialog) ||
      event.defaultPrevented ||
      // The native Auto state: the attribute empty or "auto" in any case.
      dialog?.querySelector(':is([popover=""], [popover="auto" i]):popover-open')
    ) {
      return;
    }
    event.preventDefault();
    dismiss('escape');
  }

  function oncancel(event: Event) {
    // Escape in an ordinary dialog, or `requestClose()`. Prevented so `open` stays the single
    // source of truth; if the browser closes anyway, `onclose` only synchronizes.
    event.preventDefault();
    dismiss('escape');
  }

  function onclose() {
    if (dialog?.open) {
      // A stale close that arrived after the dialog reopened.
      return;
    }
    open = false;
    const restore = captured;
    captured = undefined;
    // The close event arrives after the browser has already moved focus. Restore only when
    // focus was lost (the opener is gone) or is still in the dialog, including a dialog nested
    // in it, never over a control the user or the consumer has focused since.
    const active = dialog?.ownerDocument.activeElement;
    if (!active || active === dialog?.ownerDocument.body || dialog?.contains(active)) {
      restore?.restore(typeof returnFocus === 'function' ? returnFocus() : returnFocus);
    }
  }

  function outside(event: PointerEvent | MouseEvent) {
    if (!dialog || event.target !== dialog) {
      return false;
    }
    const box = dialog.getBoundingClientRect();
    return (
      event.clientX < box.left ||
      event.clientX > box.right ||
      event.clientY < box.top ||
      event.clientY > box.bottom
    );
  }

  function onpointerdown(event: PointerEvent) {
    pressedBackdrop = outside(event);
  }

  function onclick(event: MouseEvent) {
    if (pressedBackdrop && outside(event)) {
      dismiss('backdrop');
    }
    pressedBackdrop = false;
  }
</script>

<dialog
  bind:this={dialog}
  class={['hielo-dialog', `hielo-dialog--${size}`, className]}
  class:hielo-dialog--sized={width !== undefined || height !== undefined}
  class:hielo-dialog--top={placement === 'top'}
  class:hielo-dialog--bottom={placement === 'bottom'}
  style:width
  style:height
  aria-labelledby="{id}-header"
  closedby={guarded ? 'none' : undefined}
  {onkeydown}
  {oncancel}
  {onclose}
  {onpointerdown}
  {onclick}
>
  <div class="hielo-dialog__panel">
    <header class="hielo-dialog__header">
      <h2 class="hielo-dialog__title" id="{id}-header">
        {#if typeof header === 'string'}{header}{:else}{@render header()}{/if}
      </h2>
      {#if closeButton}
        {@render closeButton({
          dismiss: dismissFromCloseButton,
          label: dismissLabel,
          disabled: refused,
          disabledReason: dismissDisabledReason,
        })}
      {:else if closeButton !== false}
        <Button
          variant="icon"
          ariaLabel={dismissLabel}
          disabled={refused}
          disabledReason={dismissDisabledReason}
          onclick={dismissFromCloseButton}
        >
          {#snippet icon()}<Icon name="close" />{/snippet}
        </Button>
      {/if}
    </header>
    <div class="hielo-dialog__body" class:hielo-dialog__body--flush={contentInset === 'none'}>
      {@render children()}
    </div>
    {#if footer}
      <footer class="hielo-dialog__footer">{@render footer()}</footer>
    {/if}
  </div>
</dialog>

<style>
  :global(html:has(dialog.hielo-dialog:modal)) {
    overflow: hidden;
  }

  .hielo-dialog {
    --_hielo-dialog-gutter: 16px;
    color-scheme: var(--hielo-color-scheme);
    width: var(--_hielo-dialog-width);
    max-width: calc(100vw - 2 * var(--_hielo-dialog-gutter));
    max-height: calc(100dvh - 2 * var(--_hielo-dialog-gutter));
    overflow: auto;
    padding: 0;
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-2);
    background: var(--hielo-color-surface-raised);
    box-shadow: var(--hielo-shadow-overlay);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  .hielo-dialog--sized,
  .hielo-dialog--x-large,
  .hielo-dialog--xx-large,
  .hielo-dialog--max {
    box-sizing: border-box;
  }

  .hielo-dialog::backdrop {
    background: var(--hielo-color-backdrop);
  }

  .hielo-dialog--top {
    inset-block-start: var(--_hielo-dialog-gutter);
    margin-block-start: 0;
  }

  .hielo-dialog--bottom {
    inset-block-end: var(--_hielo-dialog-gutter);
    margin-block-end: 0;
  }

  .hielo-dialog--small {
    --_hielo-dialog-width: 24rem;
  }

  .hielo-dialog--medium {
    --_hielo-dialog-width: 36rem;
  }

  .hielo-dialog--large {
    --_hielo-dialog-width: 52rem;
  }

  .hielo-dialog--x-large {
    --_hielo-dialog-width: 64rem;
  }

  .hielo-dialog--xx-large {
    --_hielo-dialog-width: 80rem;
  }

  .hielo-dialog--max {
    --_hielo-dialog-width: 100vw;
  }

  .hielo-dialog__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-4);
    padding: var(--hielo-space-4) var(--hielo-space-5);
    border-bottom: 1px solid var(--hielo-color-border);
  }

  .hielo-dialog__title {
    margin: 0;
    overflow-wrap: anywhere;
    font-size: var(--hielo-font-size-3);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-dialog__body {
    padding: var(--hielo-space-5);
  }

  .hielo-dialog__body--flush {
    padding: 0;
  }

  .hielo-dialog__footer {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: var(--hielo-space-3);
    padding: var(--hielo-space-4) var(--hielo-space-5);
    border-top: 1px solid var(--hielo-color-border);
  }
</style>
