<!--
  Chooses one option from a list of grouped options, in a FormField. The choice is the option
  itself, so its label stays while the shown options change (remote results, a filter). With a
  name it submits the chosen value; with nothing chosen, or disabled, it submits nothing. A form
  reset restores the initial choice.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import { followFormReset } from '../primitives/form-reset.js';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import type { ChoiceEntry, ChoiceMatchRange, ChoiceOption, PickerStatus } from './options.js';
  import Picker from './Picker.svelte';

  let {
    options,
    selected = $bindable(),
    name,
    placeholder,
    filtering = 'none',
    settledQuery,
    disabled = false,
    readonly = false,
    compact = false,
    status,
    errorText,
    dropdownHeader,
    dropdownFooter,
    optionContent,
    optionLabel,
    optionMatch,
    selectedContent,
    virtualization,
    onretry,
    onfilter,
    onchange,
    class: className,
  }: {
    options: readonly ChoiceEntry[];
    /** The chosen option, compared with the options by value. */
    selected?: ChoiceOption | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    /** `auto` filters as the user types; `manual` reports the text through `onfilter`. */
    filtering?: 'none' | 'auto' | 'manual' | undefined;
    /** Manual results: the exact text accepted with options, or null while none are accepted. */
    settledQuery?: string | null | undefined;
    disabled?: boolean | undefined;
    /** Shows the label in a read-only text field and keeps submitting the selected value. */
    readonly?: boolean | undefined;
    /** Fits the trigger to its contents and available width. */
    compact?: boolean | undefined;
    /** Loading or failed options; the list shows the state and, on error, Retry. */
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
    /** Noninteractive visual content for the chosen option in the button trigger. */
    selectedContent?: Snippet<[ChoiceOption]> | undefined;
    /** Renders only the options in and near view, in a list of this height that scrolls itself. */
    virtualization?: Virtualization | undefined;
    onretry?: (() => void) | undefined;
    onfilter?: ((text: string) => void) | undefined;
    onchange?: ((option: ChoiceOption) => void) | undefined;
    class?: string | undefined;
  } = $props();

  const locale = useHieloLocale();
  const initial = selected;
  const followReset = followFormReset(() => (selected = initial));
</script>

<div class={['hielo-select', className]} {@attach followReset}>
  <Picker
    component="Select"
    {options}
    chosen={selected ? [selected] : []}
    text={selected?.label}
    {selectedContent}
    placeholder={placeholder ?? locale.messages.choice.choose}
    {filtering}
    {settledQuery}
    {disabled}
    {readonly}
    {compact}
    {status}
    {errorText}
    {dropdownHeader}
    {dropdownFooter}
    {optionContent}
    {optionLabel}
    {optionMatch}
    {virtualization}
    {onretry}
    {onfilter}
    onpick={(option) => {
      if (option.value !== selected?.value) {
        selected = option;
        onchange?.(option);
      }
    }}
  />
  {#if name !== undefined && selected !== undefined && !disabled}
    <input type="hidden" {name} value={selected.value} />
  {/if}
</div>
