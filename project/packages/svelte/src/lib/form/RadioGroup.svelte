<!--
  Native radios as one group, named by its FormField's label and described by the field, or, with no
  visible caption, named by ariaLabel outside any field. The radios share a name, so the browser
  moves between them with the arrow keys and submits the chosen value; a form reset restores the
  choice it started with. Native readonly does nothing on radios, so a read-only group disables
  every unchosen radio: an enabled chosen one stays focusable and submitted, and no user action,
  with or without scripts, can change the choice. The bound value and a form reset still can. Like a
  native read-only control it is not required.
-->
<script lang="ts" module>
  export interface RadioOption {
    value: string;
    label: string;
    description?: string | undefined;
    disabled?: boolean | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';

  import { followFormReset } from '../primitives/form-reset.js';
  import { findField, useField } from './field.svelte.js';

  let {
    options,
    value = $bindable(),
    name,
    id: rootId,
    required = false,
    disabled = false,
    readonly = false,
    direction = 'vertical',
    ariaControls,
    ariaLabel,
    class: className,
    onchange,
  }: {
    options: readonly RadioOption[];
    /** The chosen option's value; none is chosen when it matches no option. */
    value?: string | undefined;
    /** The radios' shared form name; a generated one groups them when not given. */
    name?: string | undefined;
    /** The native root ID outside a FormField, whose control ID takes precedence. */
    id?: string | undefined;
    required?: boolean | undefined;
    disabled?: boolean | undefined;
    /** Shows the choice without letting the user change it; an enabled chosen radio stays focusable and submitted. */
    readonly?: boolean | undefined;
    /** Choose a vertical stack or a horizontal row that wraps. */
    direction?: 'vertical' | 'horizontal' | undefined;
    /** The ids, space separated, of the elements whose content the choice controls. */
    ariaControls?: string | undefined;
    /** A nonblank name for a group with no visible caption; only outside a FormField, whose caption names it. */
    ariaLabel?: string | undefined;
    class?: string | undefined;
    /** Called once per change with the chosen value. */
    onchange?: ((value: string) => void) | undefined;
  } = $props();

  // Inside a field its caption names the group; outside one, a nonblank ariaLabel must. The field
  // is fixed at creation; the label is checked whenever it changes, by the value the group shows.
  const field = findField();
  if (field !== undefined || untrack(() => ariaLabel) === undefined) {
    useField('RadioGroup', 'group');
  }
  const label = $derived.by(() => {
    if (field !== undefined) {
      if (ariaLabel !== undefined) {
        throw new Error(
          'RadioGroup takes ariaLabel only outside a FormField, whose caption names it',
        );
      }
      return undefined;
    }
    const name = ariaLabel?.trim();
    if (!name) {
      throw new Error('RadioGroup outside a FormField needs a nonblank ariaLabel');
    }
    return name;
  });
  const id = $props.id();
  const initial = value;

  // A form reset checks each radio's default, the initial choice; the value returns to it.
  const followReset = followFormReset(() => (value = initial));
</script>

<div
  role="radiogroup"
  class={['hielo-radio-group', className]}
  class:hielo-radio-group--horizontal={direction === 'horizontal'}
  id={field?.controlId ?? (rootId || undefined)}
  aria-label={label}
  aria-labelledby={field?.labelId}
  aria-describedby={field?.describedBy}
  aria-invalid={field?.invalid || undefined}
  aria-required={(required && !readonly) || undefined}
  aria-readonly={(readonly && !disabled) || undefined}
  aria-controls={ariaControls}
  {@attach followReset}
>
  {#each options as option, at (option.value)}
    <div class="hielo-radio-group__option">
      <input
        type="radio"
        id="{id}-{at}"
        name={name ?? id}
        value={option.value}
        required={required && !readonly}
        disabled={disabled || option.disabled || (readonly && option.value !== value)}
        aria-describedby={option.description ? `${id}-${at}-description` : undefined}
        defaultChecked={option.value === initial}
        checked={option.value === value}
        onchange={() => {
          value = option.value;
          onchange?.(option.value);
        }}
      />
      <div class="hielo-radio-group__text">
        <label for="{id}-{at}">{option.label}</label>
        {#if option.description}
          <span class="hielo-radio-group__description" id="{id}-{at}-description">
            {option.description}
          </span>
        {/if}
      </div>
    </div>
  {/each}
</div>

<style>
  .hielo-radio-group {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-3);
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
  }

  .hielo-radio-group--horizontal {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .hielo-radio-group__option {
    display: flex;
    align-items: flex-start;
    gap: var(--hielo-space-3);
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

  input:disabled + .hielo-radio-group__text {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-radio-group__text {
    display: flex;
    flex-direction: column;
  }

  .hielo-radio-group__description {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }
</style>
