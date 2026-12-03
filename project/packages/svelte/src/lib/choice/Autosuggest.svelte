<!--
  A text input that suggests values while the user types, in a FormField: the WAI-ARIA
  combobox with list autocomplete. The text is free; picking a suggestion writes the option's
  value (not its label) into the text. Down and Up move the active suggestion, Enter picks it,
  Escape closes the list and a second Escape clears the text. The input submits its own text.
  Tab reaches authored header actions, Retry, Load more and footer actions in native order.
  With `enteredTextLabel`, an idle list starts with the typed text itself, unless it is blank or
  some option's exact value; picking it keeps the text.
-->
<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLInputAttributes } from 'svelte/elements';

  import { firstFocusable } from '../a11y/focus.js';
  import { useField } from '../form/field.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import type { Virtualization } from '../virtual/row-window.svelte.js';
  import { followFormReset } from '../primitives/form-reset.js';
  import ChoiceResultCount from './ChoiceResultCount.svelte';
  import ChoiceStatusView from './ChoiceStatus.svelte';
  import Dropdown from './Dropdown.svelte';
  import Listbox from './Listbox.svelte';
  import { indexOptionValues } from './option-index.js';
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
  import {
    createChoiceRequests,
    type ChoicePage,
    type ChoiceRequest,
    type ChoiceRequestController,
    type ChoiceRequestState,
  } from './requests.js';

  let {
    value = $bindable(''),
    options = [],
    loadOptions,
    filtering = 'auto',
    settledQuery,
    status: suppliedStatus,
    errorText,
    emptyText,
    onretry,
    onselect,
    optionLabel,
    optionMatch,
    enteredTextLabel,
    virtualization,
    dropdownHeader,
    dropdownFooter,
    class: className,
    ...rest
  }: Omit<
    HTMLInputAttributes,
    | 'id'
    | 'type'
    | 'value'
    | 'class'
    | 'role'
    | 'aria-describedby'
    | 'aria-invalid'
    | 'aria-label'
    | 'aria-labelledby'
    | 'onselect'
  > & {
    value?: string | undefined;
    options?: readonly ChoiceEntry[] | undefined;
    /** Supplies paged results in place of options, filtering, settledQuery, status and onretry. */
    loadOptions?:
      ((request: ChoiceRequest, signal: AbortSignal) => Promise<ChoicePage>) | undefined;
    /** `auto` shows the options that contain the text; `manual` shows them as given. */
    filtering?: 'auto' | 'manual' | undefined;
    /** Manual results: the exact text accepted with options, or null while none are accepted. */
    settledQuery?: string | null | undefined;
    status?: PickerStatus;
    errorText?: string | undefined;
    /** Plain text shown while idle when there are no supplied suggestions. */
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    /** An option was picked; `value` now holds its value. */
    onselect?: ((option: ChoiceOption) => void) | undefined;
    optionLabel?: Snippet<[ChoiceOption]> | undefined;
    /** Presents a matched label using ranges in its original text. Keep it noninteractive. */
    optionMatch?: Snippet<[ChoiceOption, readonly ChoiceMatchRange[]]> | undefined;
    /** Offers the typed text as the first option, labelled by this; omitted, no such option. */
    enteredTextLabel?: ((text: string) => string) | undefined;
    /** Renders suggestions in and near view, in a list of this height that scrolls itself. */
    virtualization?: Virtualization | undefined;
    /** A heading or actions before the listbox, outside option navigation. */
    dropdownHeader?: Snippet | undefined;
    /** Content below the suggestions and status in the open dropdown. */
    dropdownFooter?: Snippet | undefined;
    class?: string | undefined;
  } = $props();

  const field = useField('Autosuggest', 'single');
  const id = $props.id();
  const listId = `${id}-listbox`;
  const keys = createOptionKeys();
  const initial = value;
  const locale = useHieloLocale();
  const messages = $derived(locale.messages);
  let input = $state<HTMLInputElement>();
  let listbox = $state<ReturnType<typeof Listbox>>();
  let dropdown = $state<ReturnType<typeof Dropdown>>();
  let header = $state<HTMLDivElement>();
  let moreButton = $state<HTMLButtonElement>();
  let open = $state(false);
  let composing = $state(false);
  let draft = $state(initial);
  let pages: ChoiceRequestController | undefined;
  let loaded = $state.raw<{ load: NonNullable<typeof loadOptions>; state: ChoiceRequestState }>();
  const page = $derived(
    open && !rest.disabled && loaded && loaded.load === loadOptions && loaded.state.text === value
      ? loaded.state
      : undefined,
  );
  const status: PickerStatus = $derived.by(() => {
    if (!loadOptions) return suppliedStatus;
    if (!page || page.status === 'idle' || page.status === 'loading') return 'loading';
    if (page.status === 'error' || page.status === 'loading-more') return page.status;
    return undefined;
  });
  const matchQuery = $derived(
    loadOptions
      ? page?.text
      : filtering === 'auto' || settledQuery === undefined || settledQuery === value
        ? value
        : undefined,
  );
  const canLoadMore = $derived(page?.nextCursor !== undefined);
  const moreFailed = $derived(page?.status === 'load-more-error');
  const retry = $derived(loadOptions ? () => pages?.refresh() : onretry);
  const scrollTabindex = $derived(dropdownHeader || dropdownFooter || canLoadMore ? -1 : undefined);
  const announcesCount = $derived(
    loadOptions !== undefined || filtering === 'auto' || settledQuery !== undefined,
  );
  const countedQuery = $derived(
    open &&
      !rest.disabled &&
      status === undefined &&
      (loadOptions ? page?.status === 'ready' : filtering === 'auto' || settledQuery === value)
      ? value
      : undefined,
  );

  const followReset = followFormReset(() => {
    composing = false;
    value = initial;
  });

  // Also clear the draft when the caller writes a new value.
  $effect.pre(() => {
    void value;
    composing = false;
  });
  let active = $state<string>();
  // The entered row and a supplied option can share a value, one replacing the other.
  let activeEntered = $state(false);

  $effect(() => {
    const load = loadOptions;
    if (!load || !open || rest.disabled) return;
    const controller = createChoiceRequests({
      initialText: untrack(() => value),
      limit: 50,
      deduplicateValues: true,
      createAbortHandle: () => new AbortController(),
      // This controller creates a native AbortController above.
      load: (request, signal) => load(request, signal as AbortSignal),
    });
    active = undefined;
    pages = controller;
    const unsubscribe = controller.subscribe((state) => {
      loaded = { load, state };
    });
    controller.refresh();
    return () => {
      unsubscribe();
      controller.dispose();
      pages = undefined;
      loaded = undefined;
    };
  });

  $effect(() => {
    const query = value;
    const controller = pages;
    if (controller === undefined) return;
    untrack(() => {
      if (controller.state.text !== query) {
        active = undefined;
        controller.setQuery(query);
      }
    });
  });

  $effect.pre(() => {
    if (
      !canLoadMore &&
      open &&
      !rest.disabled &&
      moreButton &&
      moreButton.ownerDocument.activeElement === moreButton
    ) {
      input?.focus();
    }
  });

  function loadMore() {
    if (!canLoadMore || status === 'loading-more') return;
    input?.focus();
    pages?.loadMore();
  }

  const shown = $derived(
    status === 'loading' || status === 'error'
      ? []
      : loadOptions
        ? (page?.options ?? [])
        : filtering === 'auto'
          ? filterEntries(options, value)
          : [...options],
  );
  const suggestions = $derived(flattenOptions(shown));
  const suggestionPositions = $derived(indexOptionValues(suggestions));
  const suppliedPositions = $derived(
    loadOptions || filtering === 'manual'
      ? suggestionPositions
      : indexOptionValues(flattenOptions(options)),
  );
  const windowing = $derived(suggestions.length > 0 ? virtualization : undefined);
  // The typed text as an option, while the list is idle: never blank, and never when any
  // supplied option, shown or not, already has exactly that value.
  const entered = $derived.by((): ChoiceOption | undefined => {
    if (
      !enteredTextLabel ||
      (status !== undefined && !(loadOptions && status === 'loading-more')) ||
      value.trim() === ''
    ) {
      return undefined;
    }
    return suppliedPositions.has(value) ? undefined : { value, label: enteredTextLabel(value) };
  });
  const listed = $derived(entered ? [entered, ...shown] : shown);
  const flatListed = $derived(entered ? [entered, ...suggestions] : suggestions);
  const enteredOffset = $derived(entered === undefined ? 0 : 1);
  const activeIndex = $derived.by(() => {
    if (active === undefined) return -1;
    if (activeEntered) return entered?.value === active ? 0 : -1;
    const index = suggestionPositions.get(active);
    return index === undefined ? -1 : index + enteredOffset;
  });
  const activeId = $derived(open && activeIndex >= 0 ? optionId(listId, activeIndex) : undefined);

  function optionAt(index: number): ChoiceOption | undefined {
    return index < enteredOffset ? entered : suggestions[index - enteredOffset];
  }

  $effect(() => {
    if (windowing && open && activeIndex >= 0) {
      const index = activeIndex;
      // A changed group heading can move a row without changing its option index.
      void listed;
      untrack(() => listbox?.reveal(index));
      untrack(() => dropdown?.reveal());
    }
  });

  function pick(option: ChoiceOption) {
    if (option.disabled) {
      return;
    }
    value = option.value;
    open = false;
    onselect?.(option);
    input?.focus();
  }

  function setInputValue(text: string) {
    if (composing) {
      draft = text;
    } else {
      value = text;
    }
  }

  function openForInput() {
    open = true;
    active = undefined;
  }

  function onkeydown(event: KeyboardEvent) {
    if (composing || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.metaKey) {
      return;
    }
    const key = event.key;
    if (key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
        open = false;
      } else if (value !== '') {
        event.preventDefault();
        value = '';
      }
    } else if (key === 'Tab') {
      const headerAction = open && !event.shiftKey && header && firstFocusable(header);
      if (
        !headerAction &&
        !dropdownFooter &&
        !(status === 'error' && retry) &&
        (event.shiftKey || !canLoadMore)
      ) {
        open = false;
      }
    } else if (key === 'Enter' && open && activeIndex >= 0) {
      event.preventDefault();
      pick(optionAt(activeIndex)!);
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault();
      const next = keys.move(key, activeIndex, suggestions.length + enteredOffset, false);
      if (open && windowing && next !== undefined && next === activeIndex) {
        listbox?.reveal(next);
        dropdown?.reveal();
      }
      open = true;
      const option = next === undefined ? undefined : optionAt(next);
      active = option?.value;
      activeEntered = option !== undefined && option === entered;
    }
  }

  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    const panel = input?.ownerDocument.getElementById(`${id}-panel`);
    if (open && !panel?.contains(next)) {
      open = false;
    }
  }
</script>

<!-- The caller's label snippet renders suggestions only; the entered option keeps its label. -->
{#snippet label(option: ChoiceOption)}
  {#if option === entered}
    {option.label}
  {:else}
    {@render optionLabel?.(option)}
  {/if}
{/snippet}

<div class={['hielo-autosuggest', className]}>
  <input
    {...rest}
    bind:this={input}
    class="hielo-autosuggest__input"
    type="text"
    autocomplete="off"
    id={field.controlId}
    role="combobox"
    aria-autocomplete="list"
    aria-expanded={open ? 'true' : 'false'}
    aria-controls={listId}
    aria-activedescendant={activeId}
    aria-describedby={field.describedBy}
    aria-invalid={field.invalid || undefined}
    defaultValue={initial}
    bind:value={() => (composing ? draft : value), setInputValue}
    {@attach followReset}
    {onkeydown}
    {onfocusout}
    oncompositionstart={(event) => {
      draft = event.currentTarget.value;
      composing = true;
    }}
    oncompositionend={(event) => {
      if (!composing) return;
      composing = false;
      const text = event.currentTarget.value;
      if (text !== value) {
        value = text;
        openForInput();
      }
    }}
    oninput={(event) => {
      if (composing || (event instanceof InputEvent && event.isComposing)) return;
      openForInput();
    }}
  />
  {#if announcesCount}
    <ChoiceResultCount query={countedQuery} count={suggestions.length} {composing} {emptyText} />
  {/if}
  <Dropdown
    bind:this={dropdown}
    id="{id}-panel"
    {open}
    anchor={input}
    {activeId}
    tabindex={scrollTabindex}
    onclose={() => (open = false)}
  >
    {#if dropdownHeader}
      <div class="hielo-autosuggest__header" bind:this={header}>{@render dropdownHeader()}</div>
    {/if}
    <Listbox
      bind:this={listbox}
      id={listId}
      entries={listed}
      flat={flatListed}
      virtualization={windowing}
      tabindex={scrollTabindex}
      style={windowing && `min-block-size: min(6rem, ${windowing.height})`}
      optionLabel={optionLabel && enteredTextLabel ? label : optionLabel}
      {optionMatch}
      matchRanges={(option) =>
        option === entered || matchQuery === undefined
          ? []
          : choiceMatchRanges(option.label, matchQuery)}
      isSelected={(candidate) => candidate === active && activeIndex >= 0}
      aria-busy={status === 'loading' || undefined}
      active={activeIndex >= 0 ? activeIndex : undefined}
      aria-labelledby={field.labelId}
      onpick={pick}
    />
    <ChoiceStatusView
      {status}
      empty={suggestions.length === 0}
      announceEmpty={!announcesCount}
      {errorText}
      {emptyText}
      retryFocus={open ? input : undefined}
      onretry={retry &&
        (() => {
          retry();
          input?.focus();
        })}
    />
    {#if loadOptions}
      <div role="status">
        {#if moreFailed}
          <div class="hielo-autosuggest__footer">{messages.choice.loadFailed}</div>
        {/if}
      </div>
    {/if}
    {#if canLoadMore}
      <div class="hielo-autosuggest__footer">
        <Button
          bind:element={moreButton}
          aria-disabled={status === 'loading-more' || undefined}
          onclick={loadMore}
        >
          {moreFailed ? messages.states.retry : messages.choice.loadMore}
        </Button>
      </div>
    {/if}
    {#if dropdownFooter}
      <div class="hielo-autosuggest__footer">
        {@render dropdownFooter()}
      </div>
    {/if}
  </Dropdown>
</div>

<style>
  .hielo-autosuggest__header,
  .hielo-autosuggest__footer {
    padding: var(--hielo-space-2) var(--hielo-space-5);
  }

  .hielo-autosuggest__input {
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

  .hielo-autosuggest__input:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-autosuggest__input[aria-invalid='true'] {
    border-color: var(--hielo-color-status-error);
  }
</style>
