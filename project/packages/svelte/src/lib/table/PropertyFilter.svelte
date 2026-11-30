<!--
  The property filter: a combobox that builds filter tokens from a property, an operator and a
  value, typed (`Size in bytes >= 1000`) or chosen from its suggestions by keyboard or pointer,
  above the token list (`FilterChips`), which edits, removes and joins them. Focus stays in the
  input while its list is open; the active suggestion is named by `aria-activedescendant`.
  Typed Enter, suggestions and authored operands commit through one path. A text property's values
  can come from `loadOptions` as the user types: after a pause, with every superseded request
  aborted and its late answer dropped. Text that names no property is not a token: the search
  box owns free text.
-->
<script lang="ts" generics="T">
  import {
    chipsToFilter,
    filterEquals,
    filterToChips,
    projectGroupedComparisons,
    type FilterChip,
    type FilterExpression,
    type FilterJoin,
  } from '@wolfmcnally/hielo-core';
  import { untrack } from 'svelte';
  import type { ComponentProps, Snippet } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import Listbox from '../choice/Listbox.svelte';
  import { indexOptionValues } from '../choice/option-index.js';
  import { flattenOptions, optionId, type ChoiceOption } from '../choice/options.js';
  import { createChoiceRequests } from '../choice/requests.js';
  import type { ChoiceRequestController, ChoiceRequestState } from '../choice/requests.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import { firstPage } from '../query/query.js';
  import type { ResourceCollection } from '../state/collection.svelte.js';
  import FilterChips from './FilterChips.svelte';
  import {
    applyChips,
    committable,
    describeChip,
    longerProperties,
    namedOption,
    OPERATOR_SYMBOL,
    operatorsOf,
    optionMatches,
    phraseFor,
    readPhrase,
    representable,
    resolveValue,
    validateFilterOptionPage,
    type FilterChange,
    type FilterOption,
    type FilterOperator,
    type FilterProperty,
  } from './filter-properties.js';
  import '../primitives/visually-hidden.css';

  interface OperatorControl {
    readonly property: FilterProperty;
    readonly operators: readonly FilterOperator[];
    readonly selected: FilterOperator | undefined;
    readonly select: (operator: FilterOperator) => void;
  }

  interface OperandControl {
    readonly property: FilterProperty;
    readonly operator: FilterOperator;
    readonly text: string;
    readonly options: readonly FilterOption[];
    readonly status: string | undefined;
    readonly retry: (() => void) | undefined;
    readonly loadMore: (() => void) | undefined;
    readonly submit: (value: string | number) => void;
  }

  interface FilterActions {
    readonly canApply: boolean;
    readonly canClear: boolean;
    readonly apply: () => void;
    readonly clear: () => void;
  }

  interface FilterStatusText {
    readonly kind:
      | 'loading-values'
      | 'loading-more-values'
      | 'load-failed'
      | 'load-more-failed'
      | 'no-matching-values'
      | 'no-property-matches'
      | 'value-count'
      | 'validation'
      | 'unavailable'
      | 'result';
    readonly message: string;
  }

  let {
    collection,
    properties,
    label,
    placeholder,
    debounceMs = 300,
    groupCreation = false,
    groupPresentation,
    operatorControl,
    operandControl,
    actions,
    statusText,
    onChange,
  }: {
    collection: ResourceCollection<T>;
    properties: readonly FilterProperty[];
    label?: string | undefined;
    placeholder?: string | undefined;
    /** The pause in typing before `loadOptions` is asked. */
    debounceMs?: number | undefined;
    /** Offers Create filter group in the token list. */
    groupCreation?: boolean | undefined;
    /** Presents the applied grouped filter expanded, collapsible, or as read-only text. */
    groupPresentation?: ComponentProps<typeof FilterChips<T>>['groupPresentation'];
    /** Renders the operator choices for the current property. */
    operatorControl?: Snippet<[OperatorControl]> | undefined;
    /** Renders the operand control once a property and operator are selected. */
    operandControl?: Snippet<[OperandControl]> | undefined;
    /** Renders independent actions for the typed draft and the accepted property filter. */
    actions?: Snippet<[FilterActions]> | undefined;
    /** Formats status text, starting from the localized default. */
    statusText?: ((detail: FilterStatusText) => string) | undefined;
    /**
     * Called with a short description after the filters change, for an owner that announces
     * the settled result itself. Without it the filter announces the settled result.
     */
    onChange?: FilterChange | undefined;
  } = $props();

  const id = $props.id();
  const listId = `${id}-list`;
  const virtualization = { height: '18rem' };
  const locale = useHieloLocale();
  const words = $derived(locale.messages.propertyFilter);
  const formatStatus = (kind: FilterStatusText['kind'], message: string) =>
    statusText?.({ kind, message }) ?? message;
  const announcer = createAnnouncer();
  $effect(() => () => announcer.dispose());

  let inputElement = $state<HTMLInputElement>();
  let controlsElement = $state<HTMLDivElement>();
  let listbox = $state<ReturnType<typeof Listbox>>();
  let text = $state('');
  let open = $state(false);
  let activeKey = $state<string>();
  // A refused commit shows its reason until the text changes, in the current catalogue.
  let refusal = $state<'phrase' | 'operator' | 'operand'>();
  // Held for the next token; the token list shows and reconciles it with the filter.
  let join = $state<FilterJoin>('and');

  const tokens = $derived(filterToChips(collection.query.filter));
  const grouped = $derived(
    tokens === undefined ? projectGroupedComparisons(collection.query.filter) : undefined,
  );
  const groupedReadOnly = $derived(grouped !== undefined && groupPresentation === 'read-only');
  const inputDisabled = $derived(
    groupedReadOnly || (tokens === undefined && !(groupCreation && grouped !== undefined)),
  );
  $effect(() => {
    if (!groupedReadOnly) return;
    text = '';
    refusal = undefined;
    open = false;
  });
  const step = $derived(readPhrase(text, properties, words, locale.locale));
  const canApply = $derived(!inputDisabled && text.trim() !== '');
  const canClear = $derived(!groupedReadOnly && collection.query.filter !== undefined);
  const showOperatorControl = $derived(operatorControl !== undefined && step.step === 'operator');
  const showOperandControl = $derived(
    operandControl !== undefined && step.step === 'operator' && step.complete !== undefined,
  );

  // Bind the request to the complete value phrase while its popup is open.
  const request = $derived.by(() => {
    if (inputDisabled || !open || step.step !== 'operator' || step.complete === undefined) {
      return undefined;
    }
    const load = step.property.loadOptions;
    return step.property.kind === 'text' && load !== undefined
      ? {
          property: step.property.property,
          operator: step.complete.operator,
          text: step.complete.value,
          load,
        }
      : undefined;
  });
  const requestKey = $derived(
    request === undefined
      ? undefined
      : JSON.stringify([request.property, request.operator, request.text]),
  );
  const provider = $derived(request?.load);
  let pages: ChoiceRequestController | undefined;
  let loaded = $state.raw<{
    key: string;
    load: NonNullable<FilterProperty['loadOptions']>;
    state: ChoiceRequestState;
  }>();
  const page = $derived(
    loaded !== undefined && loaded.key === requestKey && loaded.load === provider
      ? loaded.state
      : undefined,
  );
  const suggested = $derived(page === undefined ? [] : flattenOptions(page.options));
  const offered = $derived(
    step.step === 'operator' && step.property.kind === 'option'
      ? (step.property.options ?? [])
      : suggested,
  );

  $effect(() => {
    const key = requestKey;
    const load = provider;
    const delay = debounceMs;
    if (key === undefined || load === undefined) {
      return;
    }
    const current = untrack(() => request)!;
    const controller = createChoiceRequests({
      initialText: current.text,
      limit: 50,
      createAbortHandle: () => new AbortController(),
      async load(request, signal) {
        const page = await load(
          { ...request, property: current.property, operator: current.operator },
          // The controller receives its signal from the native factory directly above.
          signal as AbortSignal,
        );
        return validateFilterOptionPage(page, request.limit);
      },
    });
    pages = controller;
    const unsubscribe = controller.subscribe((state) => {
      if (pages !== controller || key !== requestKey || load !== provider) return;
      loaded = { key, load, state };
      const count = state.options.length;
      const message =
        valueStatus ??
        formatStatus(
          'value-count',
          words.valueCount({ count, countText: locale.format.number(count) }),
        );
      announcer.announce(message, { when: () => pages === controller && page === state });
    });
    const timer = setTimeout(() => controller.refresh(), delay);
    return () => {
      clearTimeout(timer);
      unsubscribe();
      controller.dispose();
      if (pages === controller) {
        pages = undefined;
        loaded = undefined;
      }
    };
  });

  interface Suggestion extends ChoiceOption {
    readonly choose: () => void;
  }
  interface Group {
    readonly label: string;
    readonly options: readonly Suggestion[];
  }

  const valueKey = (property: FilterProperty, operator: FilterOperator, value: string) =>
    JSON.stringify(['value', property.property, operator, value]);
  const namedDraft = $derived(
    step.step === 'operator' && step.complete !== undefined && step.property.kind === 'text'
      ? namedOption(offered, step.complete.value, locale.locale)
      : undefined,
  );

  function useValue(property: FilterProperty, operator: FilterOperator, value: string | number) {
    commit({ property: property.property, operator, value });
  }

  const groups = $derived.by((): Group[] => {
    if (step.step === 'property') {
      return [
        {
          label: words.properties,
          options: step.matches.map((p) => ({
            value: `p:${p.property}`,
            label: p.label,
            choose: () => write(phraseFor(p)),
          })),
        },
      ];
    }
    const { property, operators, complete } = step;
    const result: Group[] = [];
    // A longer label the text is still a prefix of ("Size" while typing "Size in bytes").
    const longer = longerProperties(properties, property, text, locale.locale);
    if (longer.length > 0 && complete === undefined) {
      result.push({
        label: words.properties,
        options: longer.map((p) => ({
          value: `p:${p.property}`,
          label: p.label,
          choose: () => write(phraseFor(p)),
        })),
      });
    }
    const switching = operators.filter(
      (operator) =>
        complete === undefined || operator !== complete.operator || complete.value === '',
    );
    if (!showOperatorControl && switching.length > 0) {
      result.push({
        label: words.operators,
        options: switching.map((operator) => ({
          value: `o:${operator}`,
          label: words.operatorOption({
            property: property.label,
            symbol: OPERATOR_SYMBOL[operator],
            words: words[operator],
          }),
          choose: () => write(phraseFor(property, operator)),
        })),
      });
    }
    if (!showOperandControl && complete !== undefined) {
      const values: Suggestion[] = [];
      for (const option of offered) {
        if (property.kind !== 'option' || optionMatches(option, complete.value, locale.locale)) {
          values.push({
            value: valueKey(property, complete.operator, option.value),
            label: option.label,
            choose: () => useValue(property, complete.operator, option.value),
          });
        }
      }
      if (property.kind !== 'option' && complete.value !== '') {
        // A typed suggestion commits as that suggestion (as Enter does), so "Use" is only for
        // a value no suggestion names.
        const resolved = resolveValue(property, complete.value, [], words, locale.locale);
        if (resolved.reason === undefined && namedDraft === undefined) {
          const value = resolved.value;
          values.push({
            value: 'typed',
            label: words.use({ value: complete.value }),
            choose: () => useValue(property, complete.operator, value),
          });
        }
      }
      if (page?.status === 'error' || page?.status === 'load-more-error') {
        values.push({
          value: 'retry',
          label: words.retryLoading,
          choose: page.status === 'error' ? () => pages?.refresh() : () => pages?.loadMore(),
        });
      } else if (page?.status === 'ready' && page.nextCursor !== undefined) {
        values.push({
          value: 'more',
          label: words.loadMoreValues,
          choose: () => pages?.loadMore(),
        });
      }
      if (values.length > 0) {
        result.push({ label: words.values, options: values });
      }
    }
    return result;
  });
  const flat = $derived(groups.flatMap((group) => group.options));
  const positions = $derived(indexOptionValues(flat));
  const active = $derived.by(() => {
    // When a page names the draft, the real option takes the place of its "Use" row.
    const key =
      activeKey === 'typed' && namedDraft && step.step === 'operator' && step.complete
        ? valueKey(step.property, step.complete.operator, namedDraft.value)
        : activeKey;
    return key === undefined ? -1 : (positions.get(key) ?? -1);
  });
  // Small lists keep their natural height. Large lists share the choice controls' row window.
  const windowing = $derived(flat.length > 32 ? virtualization : undefined);
  const loading = $derived(
    requestKey !== undefined &&
      (page === undefined || page.status === 'loading' || page.status === 'loading-more'),
  );
  const valueStatus = $derived.by(() => {
    if (page?.status === 'loading-more') {
      return formatStatus('loading-more-values', words.loadingMoreValues);
    }
    if (loading) return formatStatus('loading-values', words.loadingValues);
    if (page?.status === 'error') return formatStatus('load-failed', words.loadFailed);
    if (page?.status === 'load-more-error') {
      return formatStatus('load-more-failed', words.loadMoreFailed);
    }
    if (page?.status === 'ready' && page.options.length === 0 && page.nextCursor === undefined) {
      return formatStatus('no-matching-values', words.noMatchingValues);
    }
    return undefined;
  });
  const status = $derived.by(() => {
    if (showOperandControl) return undefined;
    if (valueStatus !== undefined) return valueStatus;
    if (flat.length === 0 && !showOperatorControl) {
      return step.step === 'property'
        ? formatStatus('no-property-matches', words.noPropertyMatches)
        : formatStatus('no-matching-values', words.noMatchingValues);
    }
    return undefined;
  });
  const reason = $derived.by(() => {
    if (refusal === 'operator') return words.chooseOperator;
    if (refusal === 'operand' && step.step === 'operator') {
      if (step.property.kind === 'number') return words.enterNumber;
      if (step.property.kind === 'option') return words.chooseOption;
      return words.enterValue;
    }
    return refusal === 'phrase'
      ? committable(step, suggested, words, locale.locale).reason
      : undefined;
  });
  const error = $derived(reason === undefined ? undefined : formatStatus('validation', reason));
  const expanded = $derived(open && !inputDisabled && (flat.length > 0 || status !== undefined));

  function rejectAuthored(kind: 'operator' | 'operand') {
    refusal = kind;
    const reason = error;
    if (reason !== undefined) announcer.announce(reason);
  }

  const operatorContext = $derived.by((): OperatorControl | undefined => {
    const current = step;
    if (!open || inputDisabled || !showOperatorControl || current.step !== 'operator') {
      return undefined;
    }
    const { property, complete } = current;
    const context: OperatorControl = {
      property,
      operators: operatorsOf(property),
      selected: complete?.operator,
      select(operator) {
        if (operatorContext !== context) return;
        if (!operatorsOf(property).includes(operator)) {
          rejectAuthored('operator');
          return;
        }
        refusal = undefined;
        if (operator !== complete?.operator) write(phraseFor(property, operator));
      },
    };
    return context;
  });

  const operandContext = $derived.by((): OperandControl | undefined => {
    const current = step;
    if (!open || inputDisabled || !showOperandControl || current.step !== 'operator') {
      return undefined;
    }
    const { property, complete } = current;
    if (complete === undefined) return undefined;
    const { operator, value: operandText } = complete;
    const pageStatus = page?.status;
    const context: OperandControl = {
      property,
      operator,
      text: operandText,
      options: offered,
      status: valueStatus,
      retry:
        pageStatus === 'error' || pageStatus === 'load-more-error'
          ? () => {
              if (operandContext !== context) return;
              if (pageStatus === 'error') pages?.refresh();
              else pages?.loadMore();
            }
          : undefined,
      loadMore:
        pageStatus === 'ready' && page?.nextCursor !== undefined
          ? () => {
              if (operandContext === context) pages?.loadMore();
            }
          : undefined,
      submit(value) {
        if (operandContext !== context) return;
        const chip = { property: property.property, operator, value };
        const validValue =
          property.kind === 'number'
            ? typeof value === 'number' && Number.isFinite(value)
            : typeof value === 'string' && (property.kind === 'option' || value.trim() !== '');
        if (!validValue || !representable(chip, properties)) {
          rejectAuthored('operand');
          return;
        }
        commit(chip);
      },
    };
    return context;
  });
  const hasAuthoredControls = $derived(
    operatorContext !== undefined || operandContext !== undefined,
  );

  // Reveal keyboard movement and index changes, including a move into the windowed list.
  $effect(() => {
    const list = listbox;
    const index = active;
    const windowed = windowing !== undefined;
    if (expanded && index >= 0 && list) {
      untrack(() => {
        // Virtual reveal only scrolls the list. Keep its viewport reachable on the page too.
        if (windowed) list.getElement()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        list.reveal(index);
      });
    }
  });

  // Appending keeps the highlighted identity. A new phrase or popup never inherits it.
  $effect(() => {
    void text;
    void open;
    void provider;
    untrack(() => (activeKey = undefined));
  });

  function write(next: string) {
    text = next;
    refusal = undefined;
    open = true;
    const element = inputElement;
    if (element !== undefined) {
      queueMicrotask(() => element.setSelectionRange(next.length, next.length));
    }
  }

  // Announcements of settled results when no owner announces them.
  // The change and the filter it proposed: a declined or superseded proposal is not announced.
  let pending:
    { readonly describe: () => string; readonly filter: FilterExpression | undefined } | undefined;
  $effect(() => {
    const settled = collection.status === 'loaded' && !collection.stale;
    const matches = collection.counts.matchingCount;
    const applied = collection.query.filter;
    untrack(() => {
      if (!settled || pending === undefined) {
        return;
      }
      const change = pending;
      pending = undefined;
      if (!filterEquals(change.filter, applied)) {
        return;
      }
      const t = locale.messages.states;
      const result =
        matches === undefined
          ? t.resultsUpdated
          : t.matches({ count: matches, countText: locale.format.number(matches) });
      const description = t.sentence({ first: change.describe(), second: result });
      const message = formatStatus('result', description);
      announcer.announce(message, {
        when: () =>
          collection.status === 'loaded' &&
          !collection.stale &&
          filterEquals(change.filter, collection.query.filter),
      });
    });
  });

  function report(describe: () => string, filter: FilterExpression | undefined) {
    if (onChange !== undefined) {
      onChange(describe, filter);
    } else {
      pending = { describe, filter };
    }
  }

  function commit(chip: FilterChip) {
    if (groupedReadOnly) return;
    const query = collection.query;
    const accepted = query.filter;
    let filter: FilterExpression | undefined;
    if (tokens !== undefined) {
      filter = applyChips(
        collection,
        [...tokens.chips, chip],
        tokens.chips.length >= 2 ? tokens.join : join,
      );
    } else if (
      groupCreation &&
      grouped !== undefined &&
      (accepted?.kind === 'and' || accepted?.kind === 'or')
    ) {
      filter = { ...accepted, operands: [...accepted.operands, chipsToFilter([chip])!] };
      collection.setQuery(firstPage({ ...query, filter }));
    } else {
      return;
    }
    report(
      () =>
        locale.messages.filtering.filterAdded({
          filter: describeChip(chip, properties, words, locale.format),
        }),
      filter,
    );
    // An authored control may disappear with the phrase. Return focus to its entry point.
    if (controlsElement?.contains(document.activeElement)) inputElement?.focus();
    text = '';
    refusal = undefined;
    open = false;
  }

  function applyDraft() {
    if (!canApply) return;
    const result = committable(step, suggested, words, locale.locale);
    if (result.chip !== undefined) {
      commit(result.chip);
    } else {
      refusal = 'phrase';
      if (error !== undefined) announcer.announce(error);
    }
  }

  function clearFilter() {
    if (!canClear) return;
    open = false;
    report(() => locale.messages.filtering.filtersCleared, applyChips(collection, undefined, join));
  }

  function onkeydown(event: KeyboardEvent) {
    if (inputDisabled) {
      return;
    }
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!open) {
          open = true;
          return;
        }
        const count = flat.length;
        if (count === 0) {
          return;
        }
        const next =
          event.key === 'ArrowDown' ? (active + 1) % count : active <= 0 ? count - 1 : active - 1;
        activeKey = flat[next]?.value;
        return;
      }
      case 'Enter': {
        event.preventDefault();
        const chosen = open && active >= 0 ? flat[active] : undefined;
        if (chosen !== undefined) {
          chosen.choose();
          return;
        }
        applyDraft();
        return;
      }
      case 'Escape':
        if (open) {
          event.preventDefault();
          event.stopPropagation();
          open = false;
        } else if (text !== '') {
          event.preventDefault();
          text = '';
          refusal = undefined;
        }
        return;
      case 'Tab':
        if (!hasAuthoredControls && actions === undefined) open = false;
        return;
    }
  }
</script>

<div class="hielo-property-filter">
  <LiveRegion {announcer} />
  <div
    hidden={groupedReadOnly}
    onfocusout={(event) => {
      const next = event.relatedTarget;
      if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
        open = false;
      }
    }}
  >
    <div class="hielo-property-filter__field">
      <input
        bind:this={inputElement}
        class="hielo-property-filter__input"
        type="text"
        role="combobox"
        autocomplete="off"
        aria-label={label ?? words.label}
        aria-autocomplete="list"
        aria-expanded={expanded ? 'true' : 'false'}
        aria-controls={listId}
        aria-activedescendant={expanded && active >= 0 ? optionId(listId, active) : undefined}
        aria-disabled={inputDisabled ? 'true' : undefined}
        aria-invalid={error === undefined ? undefined : 'true'}
        aria-describedby={inputDisabled
          ? `${id}-custom`
          : error === undefined
            ? undefined
            : `${id}-error`}
        readonly={inputDisabled}
        placeholder={placeholder ?? words.label}
        bind:value={text}
        oninput={() => {
          open = true;
          refusal = undefined;
        }}
        onfocus={() => {
          if (!inputDisabled) {
            open = true;
          }
        }}
        onclick={() => {
          if (!inputDisabled) {
            open = true;
          }
        }}
        {onkeydown}
      />
      <div
        class="hielo-property-filter__popup"
        class:hielo-property-filter__popup--inline={hasAuthoredControls || actions !== undefined}
        hidden={!expanded}
      >
        <Listbox
          bind:this={listbox}
          id={listId}
          entries={expanded ? groups : []}
          virtualization={expanded ? windowing : undefined}
          active={expanded && active >= 0 ? active : undefined}
          isSelected={(candidate) => candidate === flat[active]?.value}
          aria-label={label ?? words.label}
          aria-busy={loading || undefined}
          onpick={(option) => flat[positions.get(option.value) ?? -1]?.choose()}
        />
        {#if expanded && status !== undefined}
          <div class="hielo-property-filter__status">{status}</div>
        {/if}
      </div>
    </div>
    {#if hasAuthoredControls}
      <div class="hielo-property-filter__controls" bind:this={controlsElement}>
        {#if operatorContext !== undefined}
          {@render operatorControl?.(operatorContext)}
        {/if}
        {#if operandContext !== undefined}
          {@render operandControl?.(operandContext)}
        {/if}
      </div>
    {/if}
    {#if actions !== undefined}
      <div class="hielo-property-filter__actions">
        {@render actions({ canApply, canClear, apply: applyDraft, clear: clearFilter })}
      </div>
    {/if}
  </div>
  {#if inputDisabled && !groupedReadOnly}
    <span class="hielo-visually-hidden" id="{id}-custom">
      {formatStatus(
        'unavailable',
        grouped === undefined ? words.removeCustomToAdd : words.clearGroupsToAdd,
      )}
    </span>
  {/if}
  {#if !groupedReadOnly && error !== undefined}
    <span class="hielo-property-filter__error" id="{id}-error">{error}</span>
  {/if}
  <FilterChips
    {collection}
    {properties}
    bind:join
    {groupCreation}
    {groupPresentation}
    onChange={report}
  />
</div>

<style>
  .hielo-property-filter {
    display: grid;
    gap: var(--hielo-space-2);
    min-width: min(100%, 20rem);
  }

  .hielo-property-filter__field {
    position: relative;
  }

  .hielo-property-filter__input {
    box-sizing: border-box;
    width: 100%;
    height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-3);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-property-filter__input[aria-disabled='true'] {
    color: var(--hielo-color-text-secondary);
  }

  .hielo-property-filter__popup {
    position: absolute;
    z-index: 3;
    top: calc(100% + 2px);
    left: 0;
    min-width: 100%;
    padding: var(--hielo-space-1) 0;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface-raised);
    box-shadow: var(--hielo-shadow-overlay);
  }

  /* Keep the suggestion list from covering the authored controls in the tab order. */
  .hielo-property-filter__popup--inline {
    position: static;
    margin-top: 2px;
  }

  .hielo-property-filter__controls {
    display: grid;
    gap: var(--hielo-space-2);
    padding-top: var(--hielo-space-2);
  }

  .hielo-property-filter__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-2);
    padding-top: var(--hielo-space-2);
  }

  .hielo-property-filter__popup[hidden] {
    display: none;
  }

  .hielo-property-filter__popup :global(.hielo-listbox) {
    max-block-size: 18rem;
    overflow-y: auto;
  }

  .hielo-property-filter__popup :global(.hielo-listbox:not(.hielo-listbox--virtual)) {
    font: inherit;
  }

  .hielo-property-filter__popup
    :global(.hielo-listbox:not(.hielo-listbox--virtual) .hielo-listbox__heading),
  .hielo-property-filter__popup
    :global(.hielo-listbox:not(.hielo-listbox--virtual) .hielo-listbox__option) {
    padding: var(--hielo-space-1) var(--hielo-space-3);
    border-inline-start: none;
    font-weight: inherit;
  }

  .hielo-property-filter__popup
    :global(.hielo-listbox:not(.hielo-listbox--virtual) .hielo-listbox__group) {
    margin-block-start: 0;
    padding-block-start: 0;
    border-block-start: none;
  }

  .hielo-property-filter__status {
    padding: var(--hielo-space-1) var(--hielo-space-3);
    color: var(--hielo-color-text-secondary);
  }

  .hielo-property-filter__error {
    color: var(--hielo-color-status-error);
    font-size: var(--hielo-font-size-1);
  }
</style>
