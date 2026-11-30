<!--
  A button that stays pressed or not: a Button reporting `aria-pressed`. Activating it flips
  `pressed`; while unavailable (disabled, loading or `aria-disabled`) it does not flip.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Button, { type ButtonProps } from './Button.svelte';

  let {
    pressed = $bindable(false),
    pressedIcon,
    element = $bindable(),
    onclick,
    class: className,
    ...rest
  }: ButtonProps & { pressed?: boolean | undefined; pressedIcon?: Snippet | undefined } = $props();

  const button = $derived({
    ...rest,
    icon: pressed ? (pressedIcon ?? rest.icon) : rest.icon,
  } as ButtonProps);
</script>

<Button
  {...button}
  bind:element
  class={['hielo-toggle-button', className].filter(Boolean).join(' ')}
  aria-pressed={pressed ? 'true' : 'false'}
  onclick={(event) => {
    // Button stops a disabled, loading or aria-disabled activation before it reaches here.
    pressed = !pressed;
    onclick?.(event);
  }}
/>

<style>
  /* Pressed reads like a primary button; the doubled class outranks Button's own hover. */
  :global(
    .hielo-toggle-button.hielo-toggle-button[aria-pressed='true']:not(
        :disabled,
        [aria-disabled='true']
      )
  ) {
    border-color: var(--hielo-color-accent);
    background: var(--hielo-color-accent);
    color: var(--hielo-color-text-on-accent);
  }

  :global(
    .hielo-toggle-button.hielo-toggle-button[aria-pressed='true']:not(
        :disabled,
        [aria-disabled='true']
      ):hover
  ) {
    border-color: var(--hielo-color-accent-hover);
    background: var(--hielo-color-accent-hover);
  }
</style>
