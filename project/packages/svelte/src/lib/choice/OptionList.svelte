<!--
  A listbox of options on the option contract, for an application that composes its own picker
  or panel: one tab stop that names its active option through `aria-activedescendant`. Arrows,
  Home, End and typed characters move the active option; Space and Enter choose it (toggle it
  when `multiple`). Entering the list makes the first chosen option active, else the first.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import type { ChoiceEntry, ChoiceOption, ChoiceStatus } from './options.js';

  type Name =
    | { ariaLabel: string; ariaLabelledby?: undefined }
    | { ariaLabel?: undefined; ariaLabelledby: string };

  interface Common {
    entries: readonly ChoiceEntry[];
    /** Adds non-interactive decoration below the option's text, hidden from assistive technology. */
    optionContent?: Snippet<[ChoiceOption]> | undefined;
    /** Ids of elements that describe the listbox, separated by spaces. */
    describedBy?: string | undefined;
    status?: ChoiceStatus;
    errorText?: string | undefined;
    onretry?: (() => void) | undefined;
    /** Renders only the options in and near view, in a scrolling region of this height. */
    virtualization?: Virtualization | undefined;
    class?: string | undefined;
  }

  /** The props of `OptionList`: single or multiple selection, and a required name. */
  export type OptionListProps = Common &
    Name &
    (
      | {
          multiple?: false | undefined;
          /** The chosen option's value. */
          value?: string | undefined;
          values?: undefined;
          onchange?: ((value: string) => void) | undefined;
        }
      | {
          multiple: true;
          value?: undefined;
          /** The chosen options' values. */
          values?: readonly string[];
          onchange?: ((values: readonly string[]) => void) | undefined;
        }
    );
</script>

<script lang="ts">
  import { untrack } from 'svelte';

  import ChoiceStatusView from './ChoiceStatus.svelte';
  import Listbox from './Listbox.svelte';
  import { firstOptionIndex, indexOptionLabels, indexOptionValues } from './option-index.js';
  import { createOptionKeys, flattenOptions, optionId } from './options.js';

  let {
    entries,
    optionContent,
    multiple = false,
    value = $bindable(),
    values = $bindable([]),
    ariaLabel,
    ariaLabelledby,
    describedBy,
    status,
    errorText,
    onretry,
    onchange,
    virtualization,
    class: className,
  }: OptionListProps = $props();

  const id = $props.id();
  let active = $state<string>();
  let focused = $state(false);
  let listbox = $state<ReturnType<typeof Listbox>>();
  const flat = $derived(flattenOptions(entries));
  const positions = $derived(indexOptionValues(flat));
  const prefixes = $derived(indexOptionLabels(flat));
  const keys = createOptionKeys({ typeahead: () => prefixes });
  const activeIndex = $derived(active === undefined ? -1 : (positions.get(active) ?? -1));
  const selectedValues = $derived.by(() => {
    if (!multiple) {
      return undefined;
    }
    return new Set<string>(values);
  });
  const isSelected = (candidate: string) =>
    multiple ? selectedValues!.has(candidate) : candidate === value;

  function selectedIndex(): number {
    const chosen = multiple
      ? firstOptionIndex(positions, values)
      : value === undefined
        ? undefined
        : positions.get(value);
    return chosen ?? 0;
  }

  let previousPositions: ReadonlyMap<string, number> | undefined;

  // Entering the list, or losing the active option to a change of entries, settles on the
  // first chosen option shown, else the first option. A retained option is revealed when
  // its index changes on refresh, so manual scrolling can still leave a pinned option clipped.
  $effect(() => {
    const current = positions;
    const before = previousPositions;
    previousPositions = current;
    if (!focused) {
      return;
    }

    const index = activeIndex;
    if (index < 0) {
      const fallback = selectedIndex();
      const next = flat[fallback];
      active = next?.value;
      // A virtual list may hold the fallback anywhere, such as entries loaded after entry.
      if (next && virtualization) {
        untrack(() => listbox?.reveal(fallback));
      }
    } else if (virtualization && before !== current && active !== undefined) {
      const oldIndex = before?.get(active);
      if (oldIndex !== undefined && oldIndex !== index) {
        untrack(() => listbox?.reveal(index));
      }
    }
  });

  function choose(option: ChoiceOption) {
    if (option.disabled) {
      return;
    }
    active = option.value;
    if (multiple) {
      values = values.includes(option.value)
        ? values.filter((candidate) => candidate !== option.value)
        : [...values, option.value];
      (onchange as ((next: readonly string[]) => void) | undefined)?.(values);
    } else if (value !== option.value) {
      value = option.value;
      (onchange as ((next: string) => void) | undefined)?.(option.value);
    }
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      const option = flat[activeIndex];
      if (option) {
        event.preventDefault();
        choose(option);
      }
      return;
    }
    const next = keys.move(event.key, activeIndex, flat.length, true, listbox?.pageTarget);
    if (next !== undefined) {
      event.preventDefault();
      active = flat[next]?.value;
      listbox?.reveal(next);
    }
  }
</script>

<div class={['hielo-option-list', className]}>
  <Listbox
    bind:this={listbox}
    {id}
    {entries}
    {flat}
    {optionContent}
    {multiple}
    {isSelected}
    {virtualization}
    active={focused && activeIndex >= 0 ? activeIndex : undefined}
    tabindex={0}
    aria-label={ariaLabel}
    aria-labelledby={ariaLabelledby}
    aria-describedby={describedBy}
    aria-activedescendant={focused && activeIndex >= 0 ? optionId(id, activeIndex) : undefined}
    {onkeydown}
    onfocus={() => {
      // Each entry starts on the first chosen option, else the first.
      const index = selectedIndex();
      const entry = flat[index];
      active = entry?.value;
      focused = true;
      if (entry) {
        listbox?.reveal(index);
      }
    }}
    onblur={() => (focused = false)}
    onpick={(option) => {
      listbox?.getElement()?.focus();
      choose(option);
    }}
  />
  <ChoiceStatusView
    {status}
    empty={flat.length === 0}
    {errorText}
    {onretry}
    retryFocus={listbox?.getElement()}
  />
</div>
