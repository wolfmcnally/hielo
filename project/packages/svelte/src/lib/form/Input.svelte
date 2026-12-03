<!--
  A native single-line input, labelled and described by its FormField. Native input attributes
  pass through; the field owns the id and the ARIA wiring. The bound value is a string even for
  number inputs. A form reset restores the value it started with. A clear label adds a Clear button
  while there is text the user may edit. Clearing reports one input and one change at once, and
  no second change when the user leaves.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';

  import Button from '../primitives/Button.svelte';
  import { useField } from './field.svelte.js';

  let {
    value = $bindable(''),
    type = 'text',
    class: className,
    clearLabel,
    prefixContent,
    suffixContent,
    ...rest
  }: Omit<
    HTMLInputAttributes,
    'id' | 'type' | 'value' | 'defaultValue' | 'class' | 'aria-describedby' | 'aria-invalid'
  > & {
    /** The field names the control; a name of the caller's own would replace its label. */
    'aria-label'?: never;
    'aria-labelledby'?: never;
    value?: string | undefined;
    type?: 'text' | 'email' | 'password' | 'search' | 'url' | 'tel' | 'number' | undefined;
    class?: string | undefined;
    /** A localized label that enables an explicit Clear button. */
    clearLabel?: string | undefined;
    /** Passive content before the native textbox. */
    prefixContent?: Snippet | undefined;
    /** Passive content after the native textbox and before Clear. */
    suffixContent?: Snippet | undefined;
  } = $props();

  const field = useField('Input', 'single');
  const initial = value;
  const fieldAttributes = $derived({
    id: field.controlId,
    'aria-label': undefined,
    'aria-labelledby': undefined,
    'aria-describedby': field.describedBy,
    'aria-invalid': field.invalid || undefined,
  });
  const clearText = $derived(clearLabel?.trim());
  const adorned = $derived(Boolean(prefixContent || suffixContent));
  let input = $state<HTMLInputElement>();

  // Clear has reported the empty text as committed, and the user has not edited since.
  let clearGuard: AbortController | undefined;

  function disarmClearGuard() {
    clearGuard?.abort();
    clearGuard = undefined;
  }

  // After a programmatic clear, Chromium and Firefox fire a trailing trusted change of '' when the
  // user leaves the input; WebKit does not. Clear has already reported that change, so the trailing
  // one is stopped before any listener sees it. Armed lazily only when `clear()` runs; disarmed by
  // the first trusted input or change on this input or on unmount.
  function armClearGuard(element: HTMLInputElement) {
    disarmClearGuard();
    const view = element.ownerDocument.defaultView;
    if (!view) return;
    const controller = new AbortController();
    clearGuard = controller;
    const settle = (event: Event) => {
      if (event.target !== element || !event.isTrusted) return;
      if (event.type === 'change' && element.value === '') {
        event.stopImmediatePropagation();
      }
      disarmClearGuard();
    };
    view.addEventListener('input', settle, { capture: true, signal: controller.signal });
    view.addEventListener('change', settle, { capture: true, signal: controller.signal });
  }

  $effect(() => () => disarmClearGuard());

  function bindNumber(element: HTMLInputElement) {
    // Svelte's native number binding converts edits to numbers. Read the native string instead.
    const readValue = () => {
      value = element.value;
    };
    if (untrack(() => value) === initial && element.value !== element.defaultValue) {
      // Adopt edits made before hydration.
      readValue();
    }
    $effect.pre(() => {
      // Reassigning an equal value would erase incomplete edits such as a leading minus sign.
      if (element.value !== value) element.value = value;
    });

    const listeners = new AbortController();
    const { signal } = listeners;
    element.addEventListener('input', readValue, { signal });
    element.ownerDocument.addEventListener(
      'reset',
      (event) => {
        if (event.target !== element.form) return;
        // Keyboard activation can flush microtasks before the browser resets the form controls.
        setTimeout(() => {
          if (!event.defaultPrevented && !signal.aborted) readValue();
        }, 0);
      },
      { capture: true, signal },
    );
    return () => listeners.abort();
  }

  function clear() {
    if (input === undefined) return;
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
    armClearGuard(input);
    input.focus();
  }
</script>

{#snippet control()}
  {#if type === 'number'}
    <input
      {...rest}
      type="number"
      class={['hielo-input', className]}
      {...fieldAttributes}
      defaultValue={initial}
      bind:this={input}
      {@attach bindNumber}
    />
  {:else}
    <input
      {...rest}
      {type}
      class={['hielo-input', className]}
      {...fieldAttributes}
      defaultValue={initial}
      bind:this={input}
      bind:value
    />
  {/if}
{/snippet}

{#if clearText || adorned}
  <div class={[clearText && 'hielo-input-clearable', adorned && 'hielo-input-adorned']}>
    {#if prefixContent}
      <span>{@render prefixContent()}</span>
    {/if}
    {@render control()}
    {#if suffixContent}
      <span>{@render suffixContent()}</span>
    {/if}
    {#if clearText && value !== ''}
      <Button
        class="hielo-input-clear"
        onmousedown={(event) => event.preventDefault()}
        onclick={clear}
      >
        {clearText}
      </Button>
    {/if}
  </div>
{:else}
  {@render control()}
{/if}

<style>
  .hielo-input {
    box-sizing: border-box;
    width: 100%;
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-2);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-background);
    color: var(--hielo-color-text);
    font: inherit;
  }

  :is(.hielo-input-clearable, .hielo-input-adorned) {
    display: flex;
    align-items: center;
    gap: var(--hielo-space-2);
  }

  :is(.hielo-input-clearable, .hielo-input-adorned) > .hielo-input {
    flex: 1;
    min-width: 0;
  }

  .hielo-input-adorned:has(> .hielo-input[hidden]) {
    display: none;
  }

  /* Nothing the user may edit, however the input became unavailable (a fieldset included). */
  .hielo-input-clearable
    > .hielo-input:is(:disabled, :read-only, [hidden], [inert])
    ~ :global(.hielo-input-clear) {
    display: none;
  }

  .hielo-input-clearable > .hielo-input::-webkit-search-cancel-button {
    display: none;
  }

  .hielo-input:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-input[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-input:disabled {
    color: var(--hielo-color-text-secondary);
    background: var(--hielo-color-surface);
  }
</style>
