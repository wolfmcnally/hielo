<!--
  A row's or the page's selection control. It is a native checkbox or radio whose state the
  table owns: activation reports a toggle (with Shift, for range selection) and the rendered
  state follows the controller, for every radio in a group. A disabled row's control stays focusable so its reason can be
  read; activating it changes nothing.
-->
<script lang="ts">
  import { createTooltip } from '../overlay/tooltip.svelte.js';
  import '../primitives/visually-hidden.css';

  let {
    type,
    checked,
    indeterminate = false,
    label,
    name,
    disabled = false,
    disabledReason,
    onToggle,
  }: {
    type: 'checkbox' | 'radio';
    checked: boolean;
    indeterminate?: boolean | undefined;
    label: string;
    name?: string | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
    onToggle: (shift: boolean) => void;
  } = $props();

  const id = $props.id();
  let input = $state<HTMLInputElement>();
  let tooltip = $state<HTMLElement>();
  const withReason = $derived(disabled && disabledReason !== undefined && disabledReason !== '');
  const reason = createTooltip(
    () => input,
    () => tooltip,
    () => withReason,
  );

  function sync() {
    if (input) {
      input.indeterminate = indeterminate;
      input.checked = checked;
    }
  }
  $effect(sync);
  // A radio click also unchecks the group's previously checked radio, natively, so after a
  // click every control of the group returns to the state.
  const SYNC = 'hielo-selection-sync';
  $effect(() => {
    const element = input;
    element?.addEventListener(SYNC, sync);
    return () => element?.removeEventListener(SYNC, sync);
  });
  function syncGroup() {
    const group =
      type === 'radio' && name !== undefined && input
        ? [...input.ownerDocument.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter(
            (radio) => radio.name === name,
          )
        : [];
    if (group.length === 0) {
      sync();
    }
    for (const radio of group) {
      radio.dispatchEvent(new Event(SYNC));
    }
  }

  // Shift held on the Space press that will click the control. Chromium and WebKit give that
  // click the keyboard's modifiers; Firefox does not, so the press is remembered here, for the
  // one trusted keyboard click that follows it and no later activation: it expires after the
  // key's release and when focus leaves.
  let spaceShift = false;
  function onkeydown(event: KeyboardEvent) {
    if (event.key === ' ') {
      spaceShift = event.shiftKey;
    }
  }
  function onkeyup(event: KeyboardEvent) {
    if (event.key === ' ') {
      setTimeout(() => (spaceShift = false));
    }
  }

  function onblur() {
    spaceShift = false;
    reason.hold('focus', false);
  }
  function onclick(event: MouseEvent) {
    // Shift+Space and Shift+click select a range. A click the keyboard made has no pointer
    // detail; one a script made is not trusted.
    const shift = event.shiftKey || (event.isTrusted && event.detail === 0 && spaceShift);
    spaceShift = false;
    if (disabled) {
      event.preventDefault();
      return;
    }
    onToggle(shift);
    // The rendered state is the controller's, which may not follow the click (a controlled
    // consumer can decline it). Cancelling the click would revert the input after the
    // component updated it, so let it toggle and then agree with the state once it settles.
    queueMicrotask(syncGroup);
  }
</script>

<input
  bind:this={input}
  {type}
  {name}
  class="hielo-selection"
  {checked}
  aria-label={label}
  aria-disabled={disabled ? 'true' : undefined}
  aria-describedby={withReason ? `${id}-reason` : undefined}
  {onclick}
  {onkeydown}
  {onkeyup}
  onfocus={() => reason.hold('focus', true)}
  {onblur}
  onpointerenter={() => reason.hold('hover', true)}
  onpointerleave={() => reason.hold('hover', false)}
/>
{#if withReason}
  <span class="hielo-visually-hidden" id="{id}-reason">{disabledReason}</span>
  <span
    class="hielo-selection__reason"
    popover="manual"
    aria-hidden="true"
    bind:this={tooltip}
    onpointerenter={() => reason.hold('hover', true)}
    onpointerleave={() => reason.hold('hover', false)}
  >
    {disabledReason}
  </span>
{/if}

<style>
  .hielo-selection {
    width: max(1rem, var(--hielo-target-min));
    height: max(1rem, var(--hielo-target-min));
    margin: 0;
    accent-color: var(--hielo-color-accent);
  }

  .hielo-selection[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .hielo-selection:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-selection__reason {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: var(--hielo-space-2) var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface-raised);
    box-shadow: var(--hielo-shadow-overlay);
    color: var(--hielo-color-text);
    font-size: var(--hielo-font-size-1);
  }
</style>
