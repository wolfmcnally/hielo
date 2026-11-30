<!-- A native checkbox with a visible label. Indeterminate is exposed as mixed. -->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { followFormReset } from './form-reset.js';

  let {
    checked = $bindable(false),
    indeterminate = $bindable(false),
    disabled = false,
    label,
    description,
    children,
    name,
    value,
    class: className,
    onchange,
  }: {
    checked?: boolean | undefined;
    indeterminate?: boolean | undefined;
    disabled?: boolean | undefined;
    description?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    class?: string | undefined;
    onchange?: ((checked: boolean) => void) | undefined;
    // A visible label is required, as text or as a snippet.
  } & (
    { label: string; children?: undefined } | { label?: undefined; children: Snippet }
  ) = $props();

  const id = $props.id();
  // A form reset returns both states to where they started.
  const initial = { checked, indeterminate };
  const followReset = followFormReset(() => ({ checked, indeterminate } = initial));

  function handleChange(event: Event & { currentTarget: HTMLInputElement }) {
    // The browser clears indeterminate on activation; checking from mixed is the rule.
    if (indeterminate) {
      indeterminate = false;
      checked = true;
      event.currentTarget.checked = true;
    } else {
      checked = event.currentTarget.checked;
    }
    onchange?.(checked);
  }
</script>

<div class={['hielo-checkbox', className]}>
  <input
    id="{id}-input"
    type="checkbox"
    {name}
    {value}
    {disabled}
    {checked}
    {indeterminate}
    defaultChecked={initial.checked}
    aria-describedby={description ? `${id}-description` : undefined}
    onchange={handleChange}
    {@attach followReset}
  />
  <div class="hielo-checkbox__text">
    <label for="{id}-input">
      {#if children}{@render children()}{:else}{label}{/if}
    </label>
    {#if description}
      <span class="hielo-checkbox__description" id="{id}-description">{description}</span>
    {/if}
  </div>
</div>

<style>
  .hielo-checkbox {
    color-scheme: var(--hielo-color-scheme);
    display: inline-flex;
    align-items: flex-start;
    gap: var(--hielo-space-3);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  input {
    flex: none;
    width: 1rem;
    height: 1rem;
    margin: calc((1lh - 1rem) / 2) 0 0;
    accent-color: var(--hielo-color-accent);
  }

  input:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  input:disabled + .hielo-checkbox__text {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-checkbox__text {
    display: flex;
    flex-direction: column;
  }

  .hielo-checkbox__description {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }
</style>
