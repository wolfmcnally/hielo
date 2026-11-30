<!--
  Chooses several options, in a FormField: the popup listbox is multiselectable, a pick toggles
  an option and the list stays open by default. Dismissible tokens can show below or inside
  the field. The choice is the options themselves, so tokens keep their labels while the
  shown options change. With a name it submits one field per chosen value; disabled, nothing.
  A form reset restores the initial choice.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import { followFormReset } from '../primitives/form-reset.js';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import type { ChoiceEntry, ChoiceMatchRange, ChoiceOption, PickerStatus } from './options.js';
  import Picker from './Picker.svelte';
  import TokenGroup from './TokenGroup.svelte';

  let {
    options,
    selected = $bindable([]),
    name,
    placeholder,
    filtering = 'none',
    settledQuery,
    disabled = false,
    tokenLimit,
    hideTokens = false,
    inlineTokens = false,
    enableSelectAll = false,
    closeOnSelect = false,
    status,
    errorText,
    dropdownHeader,
    dropdownFooter,
    optionContent,
    optionLabel,
    optionMatch,
    virtualization,
    onretry,
    onfilter,
    onchange,
    class: className,
  }: {
    options: readonly ChoiceEntry[];
    /** The chosen options, in the order chosen, compared with the options by value. */
    selected?: readonly ChoiceOption[];
    name?: string | undefined;
    placeholder?: string | undefined;
    filtering?: 'none' | 'auto' | 'manual' | undefined;
    /** Manual results: the exact text accepted with options, or null while none are accepted. */
    settledQuery?: string | null | undefined;
    disabled?: boolean | undefined;
    /** How many tokens show before a show-more toggle. */
    tokenLimit?: number | undefined;
    /** Omit the token list when the selected options are displayed elsewhere. */
    hideTokens?: boolean | undefined;
    /** Show tokens inside the control. Ignored when `hideTokens` is set. */
    inlineTokens?: boolean | undefined;
    /** Enables bulk selection for complete local `options`. Ignored with manual filtering. */
    enableSelectAll?: boolean | undefined;
    /** Closes the dropdown after an option is toggled. */
    closeOnSelect?: boolean | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    /** A heading or actions before the listbox, outside option navigation. */
    dropdownHeader?: Snippet | undefined;
    /** Supplemental, noninteractive content after the listbox and its status. */
    dropdownFooter?: Snippet | undefined;
    /** Supplemental, decorative and noninteractive content in each option. */
    optionContent?: Snippet<[ChoiceOption]> | undefined;
    optionLabel?: Snippet<[ChoiceOption]> | undefined;
    /** Presents a matched label using ranges in its original text. Keep it noninteractive. */
    optionMatch?: Snippet<[ChoiceOption, readonly ChoiceMatchRange[]]> | undefined;
    /** Renders only the options in and near view, in a list of this height that scrolls itself. */
    virtualization?: Virtualization | undefined;
    onretry?: (() => void) | undefined;
    onfilter?: ((text: string) => void) | undefined;
    onchange?: ((selected: readonly ChoiceOption[]) => void) | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const t = $derived(locale.messages.choice);
  const initial = selected;
  const followReset = followFormReset(() => (selected = initial));
  let control = $state<HTMLElement>();
  const bulkSelection = $derived(enableSelectAll && filtering !== 'manual');
  const selectedValues = $derived(new Set(selected.map((option) => option.value)));

  function change(next: readonly ChoiceOption[]) {
    selected = next;
    onchange?.(next);
  }

  function toggle(option: ChoiceOption) {
    change(
      selected.some((chosen) => chosen.value === option.value)
        ? selected.filter((chosen) => chosen.value !== option.value)
        : [...selected, option],
    );
  }

  const tokens = $derived(
    selected.map((option) => ({
      id: option.value,
      label: option.label,
      description: option.description,
    })),
  );
</script>

{#snippet bulkHeader(shown: readonly ChoiceOption[])}
  {@const additions = shown.filter(
    (option) => !option.disabled && !selectedValues.has(option.value),
  )}
  {@render dropdownHeader?.()}
  <div class="hielo-multiselect__actions">
    <Button
      aria-disabled={disabled || status !== undefined || additions.length === 0}
      onclick={() => change([...selected, ...additions])}
    >
      {filtering === 'auto' ? t.selectAllMatches : t.selectAll}
    </Button>
    <Button aria-disabled={disabled || selected.length === 0} onclick={() => change([])}>
      {t.clearSelection}
    </Button>
  </div>
{/snippet}

{#snippet chosenTokens()}
  <TokenGroup
    items={tokens}
    label={t.chosenList}
    limit={tokenLimit}
    {disabled}
    returnFocus={() => control}
    ondismiss={(value) => change(selected.filter((option) => option.value !== value))}
  />
{/snippet}

<div class={['hielo-multiselect', className]} {@attach followReset}>
  <Picker
    bind:element={control}
    component="Multiselect"
    {options}
    chosen={selected}
    multiple
    inlineTokens={!hideTokens && inlineTokens ? chosenTokens : undefined}
    {closeOnSelect}
    text={selected.length > 0
      ? t.chosen({ count: selected.length, countText: locale.format.number(selected.length) })
      : undefined}
    placeholder={placeholder ?? t.chosen({ count: 0, countText: locale.format.number(0) })}
    {filtering}
    {settledQuery}
    {disabled}
    {status}
    {errorText}
    dropdownHeader={bulkSelection ? bulkHeader : dropdownHeader}
    {dropdownFooter}
    {optionContent}
    {optionLabel}
    {optionMatch}
    {virtualization}
    {onretry}
    {onfilter}
    onpick={toggle}
  />
  {#if !hideTokens && !inlineTokens}
    {@render chosenTokens()}
  {/if}
  {#if name !== undefined && !disabled}
    {#each selected as option (option.value)}
      <input type="hidden" {name} value={option.value} />
    {/each}
  {/if}
</div>

<style>
  .hielo-multiselect {
    display: flex;
    flex-direction: column;
    gap: var(--hielo-space-2);
  }

  .hielo-multiselect__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-2);
  }
</style>
