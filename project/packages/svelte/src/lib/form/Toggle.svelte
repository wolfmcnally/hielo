<!--
  A switch with on and off states: a native checkbox exposed as a switch, labelled and described
  by its FormField. Checked, it submits its value ("on" unless given); a form reset restores the
  state it started in.
-->
<script lang="ts">
  import { useField } from './field.svelte.js';

  let {
    checked = $bindable(false),
    name,
    value,
    disabled = false,
    class: className,
    onchange,
  }: {
    checked?: boolean | undefined;
    name?: string | undefined;
    value?: string | undefined;
    disabled?: boolean | undefined;
    class?: string | undefined;
    /** Called once per change with the new state. */
    onchange?: ((checked: boolean) => void) | undefined;
  } = $props();

  const field = useField('Toggle', 'single');
  const initial = checked;
</script>

<input
  type="checkbox"
  role="switch"
  class={['hielo-toggle', className]}
  id={field.controlId}
  {name}
  {value}
  {disabled}
  aria-describedby={field.describedBy}
  aria-invalid={field.invalid || undefined}
  defaultChecked={initial}
  bind:checked
  onchange={() => onchange?.(checked)}
/>

<style>
  /* The native checkbox drawn as a track whose thumb is a radial gradient: no extra element. */
  .hielo-toggle {
    appearance: none;
    box-sizing: border-box;
    width: 2.25rem;
    height: 1.25rem;
    margin: 0;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: 999px;
    background: radial-gradient(
        circle at 0.6rem 50%,
        var(--hielo-color-text-secondary) 0.4rem,
        transparent calc(0.4rem + 1px)
      )
      var(--hielo-color-background);
    cursor: pointer;
    transition: background-position var(--hielo-motion-duration);
  }

  .hielo-toggle:checked {
    border-color: var(--hielo-color-accent);
    background: radial-gradient(
        circle at calc(100% - 0.6rem) 50%,
        var(--hielo-color-text-on-accent) 0.4rem,
        transparent calc(0.4rem + 1px)
      )
      var(--hielo-color-accent);
  }

  .hielo-toggle:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-toggle[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-toggle:disabled {
    cursor: default;
    opacity: 0.5;
  }

  @media (forced-colors: active) {
    .hielo-toggle {
      appearance: auto;
    }
  }
</style>
