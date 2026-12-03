<!--
  The trigger, filter and dropdown Select and Multiselect share: one combobox that holds focus
  and claims the field, a panel with the listbox and its status, and the WAI-ARIA combobox keys.
  Without filtering the combobox is a select-only button; with filtering it is a text input
  that filters as the user types (Space types a space, Home and End move the caret). The active
  option is kept by value, so it never points at a different option after results change.
  Tab reaches a header action or Retry when present, or closes without choosing.
  Escape closes, and a second Escape clears the filter text.
  With `virtualization` the listbox windows its rows and scrolls itself inside the panel, which
  fits it to the room its header and footer leave; the listbox reveals the active option when
  the list opens on it and whenever it moves, and a minimum keeps the list from vanishing.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import '../primitives/visually-hidden.css';

  import { firstFocusable } from '../a11y/focus.js';
  import { useField } from '../form/field.svelte.js';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import { followFormReset } from '../primitives/form-reset.js';
  import Icon from '../primitives/Icon.svelte';
  import '../primitives/no-select.css';
  import ChoiceResultCount from './ChoiceResultCount.svelte';
  import ChoiceStatusView from './ChoiceStatus.svelte';
  import Dropdown from './Dropdown.svelte';
  import Listbox from './Listbox.svelte';
  import { firstOptionIndex, indexOptionLabels, indexOptionValues } from './option-index.js';
  import {
    choiceMatchRanges,
    createOptionKeys,
    filterEntries,
    flattenOptions,
    optionId,
    type ChoiceEntry,
    type ChoiceMatchRange,
    type ChoiceOption,
    type PickerStatus,
  } from './options.js';

  let {
    component,
    options,
    chosen,
    multiple = false,
    closeOnSelect = false,
    text,
    selectedContent,
    inlineTokens,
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
    virtualization,
    onretry,
    onfilter,
    onpick,
    element = $bindable(),
  }: {
    component: string;
    options: readonly ChoiceEntry[];
    /** The chosen options; identity is their value. */
    chosen: readonly ChoiceOption[];
    multiple?: boolean | undefined;
    closeOnSelect?: boolean | undefined;
    /** What the closed control shows: the choice, or the placeholder when empty. */
    text: string | undefined;
    selectedContent?: Snippet<[ChoiceOption]> | undefined;
    /** Interactive tokens inside the field boundary, following the combobox and its popup. */
    inlineTokens?: Snippet | undefined;
    placeholder: string;
    /** `auto` filters the options here; `manual` reports the text and shows options as given. */
    filtering?: 'none' | 'auto' | 'manual' | undefined;
    settledQuery?: string | null | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    compact?: boolean | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    /** Header content outside option navigation, with the current logical list in order. */
    dropdownHeader?: Snippet<[readonly ChoiceOption[]]> | undefined;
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
    onpick: (option: ChoiceOption) => void;
    element?: HTMLElement | undefined;
  } = $props();

  // svelte-ignore state_referenced_locally
  const field = useField(component, 'single');
  const id = $props.id();
  const listId = `${id}-listbox`;
  const editable = $derived(filtering !== 'none' && !readonly);
  const unavailable = $derived(disabled || readonly);

  let frame = $state<HTMLDivElement>();
  let open = $state(false);
  let query = $state('');
  let composing = $state(false);
  const announcesCount = $derived(
    !readonly && (filtering === 'auto' || (filtering === 'manual' && settledQuery !== undefined)),
  );
  const countedQuery = $derived(
    open &&
      !unavailable &&
      status === undefined &&
      announcesCount &&
      (filtering === 'auto' || settledQuery === query)
      ? query
      : undefined,
  );
  const matchQuery = $derived(
    editable && (filtering === 'auto' || settledQuery === undefined || settledQuery === query)
      ? query
      : undefined,
  );
  // The active option, by value; it shows only while it is among the options shown.
  let active = $state<string>();
  let header = $state<HTMLElement>();
  let listbox = $state<ReturnType<typeof Listbox>>();
  let dropdown = $state<ReturnType<typeof Dropdown>>();

  // Initial loading and errors block selection. Continuations keep the accepted options live.
  const shown = $derived(
    status === 'loading' || status === 'error'
      ? []
      : filtering === 'auto'
        ? filterEntries(options, query)
        : [...options],
  );
  const flat = $derived(flattenOptions(shown));
  const positions = $derived(indexOptionValues(flat));
  const prefixes = $derived(indexOptionLabels(flat));
  const keys = createOptionKeys({ typeahead: () => prefixes });
  const activeIndex = $derived(active === undefined ? -1 : (positions.get(active) ?? -1));
  const activeId = $derived(open && activeIndex >= 0 ? optionId(listId, activeIndex) : undefined);
  const chosenValues = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot set rebuilt from chosen
    const set = new Set<string>();
    for (const option of chosen) {
      set.add(option.value);
    }
    return set;
  });
  const isChosen = (value: string) => chosenValues.has(value);

  function show(edge: 'first' | 'last' | 'chosen' = 'chosen') {
    if (unavailable) {
      return;
    }
    open = true;
    if (edge === 'last') {
      active = flat.at(-1)?.value;
      return;
    }
    const first =
      edge === 'chosen'
        ? firstOptionIndex(
            positions,
            chosen.map((option) => option.value),
          )
        : undefined;
    active = flat[first ?? 0]?.value;
  }

  let lastReveal: { entries: readonly ChoiceEntry[]; index: number } | undefined;

  // Entries can move the active row without moving its option index, for example by adding a
  // group heading. In that case the dropdown's active id stays the same, so ask it to reveal too.
  $effect(() => {
    const index = activeIndex;
    if (!virtualization || !open || index < 0) {
      lastReveal = undefined;
      return;
    }
    const entries = shown;
    const sameIndexRefresh = lastReveal?.index === index && lastReveal.entries !== entries;
    lastReveal = { entries, index };
    untrack(() => {
      listbox?.reveal(index);
      if (sameIndexRefresh) {
        dropdown?.reveal();
      }
    });
  });

  function close() {
    open = false;
  }

  // Disabling the trigger need not blur a focused control inside the panel.
  $effect(() => {
    if (unavailable || !editable) {
      composing = false;
    }
    if (unavailable) {
      close();
      active = undefined;
    }
  });

  function pick(option: ChoiceOption) {
    if (unavailable || option.disabled) {
      return;
    }
    active = option.value;
    onpick(option);
    if (!multiple || closeOnSelect) {
      close();
    }
    if (!multiple) {
      setQuery('');
    }
    element?.focus();
  }

  function setQuery(next: string) {
    if (query !== next) {
      query = next;
      onfilter?.(next);
    }
  }

  function applyFilter(value: string) {
    if (unavailable) return;
    setQuery(value);
    open = true;
    active = undefined;
  }

  function onkeydown(event: KeyboardEvent) {
    if (unavailable) return;
    // Keys that compose text through an input method are the method's.
    if (event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey) {
      return;
    }
    const key = event.key;
    if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault();
        show(event.altKey ? 'chosen' : key === 'ArrowUp' ? 'last' : 'chosen');
      } else if (!editable && (key === 'Enter' || key === ' ')) {
        event.preventDefault();
        show();
      } else if (editable && key === 'Escape' && query !== '') {
        event.preventDefault();
        setQuery('');
      }
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (key === 'Tab') {
      const headerAction = !event.shiftKey && header && firstFocusable(header);
      if (!headerAction && !(status === 'error' && onretry)) {
        close();
      }
    } else if (key === 'Enter' || (!editable && key === ' ')) {
      event.preventDefault();
      const option = flat[activeIndex];
      if (option) {
        pick(option);
      }
    } else if (!event.altKey && !(editable && key.length === 1)) {
      const from = activeIndex;
      const next = keys.move(key, from, flat.length, !editable, listbox?.pageTarget);
      if (next !== undefined) {
        event.preventDefault();
        active = flat[next]?.value;
        // A new active option is revealed by the dropdown, and in a windowed list by the effect
        // above; a navigation key that stays on it, such as Page Down on the last, brings it
        // back into view as OptionList does. In a windowed list any such key does, typeahead
        // included, and since the list scrolls only itself the panel also keeps it in view.
        if (next === from && (virtualization || key.length > 1)) {
          listbox?.reveal(next);
          if (virtualization) {
            dropdown?.reveal();
          }
        }
      }
    } else if (event.altKey && key === 'ArrowUp') {
      event.preventDefault();
      close();
    }
  }

  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    const panel = element?.ownerDocument.getElementById(`${id}-panel`);
    if (open && next !== element && !panel?.contains(next)) {
      close();
    }
  }

  // A form reset clears the filter text, which the browser may clear without an input event.
  const followReset = followFormReset(() => {
    composing = false;
    close();
    setQuery('');
  });

  function retry() {
    if (unavailable) {
      return;
    }
    onretry?.();
    element?.focus();
  }

  const fieldAttributes = $derived({
    id: field.controlId,
    'aria-labelledby': field.labelId,
    'aria-describedby': field.describedBy,
    'aria-invalid': field.invalid || undefined,
  });

  const common = $derived({
    ...fieldAttributes,
    role: 'combobox',
    'aria-haspopup': 'listbox' as const,
    'aria-expanded': open ? ('true' as const) : ('false' as const),
    'aria-controls': listId,
    'aria-activedescendant': activeId,
    onkeydown,
    onfocusout,
  });
</script>

<div
  bind:this={frame}
  class="hielo-picker"
  class:hielo-picker--with-tokens={inlineTokens !== undefined && chosen.length > 0}
  {@attach followReset}
>
  {#if readonly}
    <input
      {...fieldAttributes}
      class="hielo-picker__control hielo-picker__control--readonly"
      type="text"
      {readonly}
      {disabled}
      {placeholder}
      value={text ?? ''}
      defaultValue={text ?? ''}
      onkeydown={(event) => {
        if (event.key === 'Enter' && !event.isComposing) event.preventDefault();
      }}
    />
  {:else if editable}
    <input
      {...common}
      bind:this={element}
      class="hielo-picker__control"
      class:hielo-picker__control--compact={compact}
      type="text"
      autocomplete="off"
      aria-autocomplete="list"
      placeholder={text ?? placeholder}
      {disabled}
      value={query}
      onclick={() => {
        if (!open) {
          show();
        }
      }}
      oncompositionstart={() => {
        composing = true;
      }}
      oncompositionend={(event) => {
        if (!composing) return;
        composing = false;
        const { value } = event.currentTarget;
        if (value !== query) applyFilter(value);
      }}
      oninput={(event) => {
        if (composing || (event instanceof InputEvent && event.isComposing)) return;
        applyFilter(event.currentTarget.value);
      }}
    />
  {:else}
    <button
      {...common}
      bind:this={element}
      class="hielo-picker__control"
      class:hielo-picker__control--compact={compact}
      type="button"
      {disabled}
      onclick={() => {
        element?.focus();
        if (open) {
          close();
        } else {
          show();
        }
      }}
    >
      {#if selectedContent && chosen[0]}
        <span class="hielo-visually-hidden hielo-no-select">{text}</span>
        <span class="hielo-picker__text" aria-hidden="true">
          {@render selectedContent(chosen[0])}
        </span>
      {:else}
        <span
          class={[
            'hielo-picker__text',
            'hielo-no-select',
            text === undefined && 'hielo-picker__placeholder',
          ]}
        >
          {text ?? placeholder}
        </span>
      {/if}
      <Icon name="chevron-down" />
    </button>
  {/if}
  {#if announcesCount}
    <ChoiceResultCount query={countedQuery} count={flat.length} {composing} />
  {/if}
  {#if !readonly}
    <Dropdown
      bind:this={dropdown}
      id="{id}-panel"
      {open}
      anchor={element}
      placementAnchor={inlineTokens ? frame : undefined}
      {activeId}
      tabindex={dropdownHeader ? -1 : undefined}
      onclose={close}
    >
      {#if dropdownHeader}
        <div class="hielo-picker__supplement" bind:this={header}>
          {@render dropdownHeader(flat)}
        </div>
      {/if}
      <Listbox
        bind:this={listbox}
        id={listId}
        entries={shown}
        {flat}
        {optionContent}
        {optionLabel}
        {optionMatch}
        matchRanges={(option) =>
          matchQuery === undefined ? [] : choiceMatchRanges(option.label, matchQuery)}
        {multiple}
        isSelected={isChosen}
        active={activeIndex >= 0 ? activeIndex : undefined}
        aria-labelledby={field.labelId}
        tabindex={dropdownHeader ? -1 : undefined}
        aria-busy={status === 'loading' || undefined}
        {virtualization}
        style={virtualization && `min-block-size: min(6rem, ${virtualization.height})`}
        onpick={pick}
      />
      <ChoiceStatusView
        {status}
        empty={flat.length === 0}
        announceEmpty={!announcesCount}
        {errorText}
        onretry={onretry && retry}
        retryFocus={open && !disabled ? element : undefined}
      />
      {#if dropdownFooter}
        <div class="hielo-picker__supplement">{@render dropdownFooter()}</div>
      {/if}
    </Dropdown>
  {/if}
  {#if inlineTokens}
    <div class="hielo-picker__tokens" hidden={chosen.length === 0}>
      {@render inlineTokens()}
    </div>
  {/if}
</div>

<style>
  .hielo-picker__supplement {
    padding: var(--hielo-space-2) var(--hielo-space-5);
  }

  .hielo-picker {
    display: block;
  }

  .hielo-picker__control {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--hielo-space-2);
    width: 100%;
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-2);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-background);
    color: var(--hielo-color-text);
    font: inherit;
    text-align: start;
  }

  .hielo-picker__control--compact {
    inline-size: fit-content;
    min-inline-size: var(--hielo-target-min);
    max-inline-size: 100%;
  }

  input.hielo-picker__control--compact {
    field-sizing: content;
    min-inline-size: min(100%, max(12ch, var(--hielo-target-min)));
  }

  .hielo-picker__control--readonly {
    background: var(--hielo-color-surface);
  }

  button.hielo-picker__control {
    cursor: pointer;
  }

  .hielo-picker__control:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-picker__control[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-picker__control:disabled {
    color: var(--hielo-color-text-secondary);
    background: var(--hielo-color-surface);
    cursor: default;
  }

  .hielo-picker--with-tokens {
    min-inline-size: 0;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-background);
  }

  .hielo-picker--with-tokens:has(> .hielo-picker__control[aria-invalid='true']) {
    border-color: var(--hielo-color-status-error);
  }

  .hielo-picker--with-tokens:has(> .hielo-picker__control:disabled) {
    background: var(--hielo-color-surface);
  }

  .hielo-picker--with-tokens > .hielo-picker__control {
    min-height: calc(var(--hielo-control-height) - 2px);
    border: 0;
    background: transparent;
  }

  .hielo-picker--with-tokens > .hielo-picker__control:focus-visible {
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-picker__tokens {
    padding: 0 var(--hielo-space-2) var(--hielo-space-2);
  }

  .hielo-picker__tokens :global(.hielo-token-list__items) {
    min-inline-size: 0;
    max-inline-size: 100%;
  }

  .hielo-picker__tokens :global(.hielo-token) {
    box-sizing: border-box;
  }

  .hielo-picker__text {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .hielo-picker__placeholder {
    color: var(--hielo-color-text-secondary);
  }
</style>
