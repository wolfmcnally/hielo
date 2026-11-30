<!--
  One filter token: its text opens a form that edits it in place (property, operator and
  value, prefilled exactly), with Apply and dismissal; a token the form cannot show exactly is
  read-only, with the reason. Removal is the list's.
-->
<script lang="ts">
  import {
    filterEquals,
    type FilterChip,
    type GroupedComparisonProjection,
  } from '@wolfmcnally/hielo-core';
  import { tick, untrack } from 'svelte';
  import '../primitives/visually-hidden.css';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Popover from '../primitives/Popover.svelte';
  import {
    describeChip,
    operatorsOf,
    representable,
    resolveValue,
    type FilterOperator,
    type FilterProperty,
    type Resolved,
  } from './filter-properties.js';

  let {
    chip,
    properties,
    groupedBasis,
    onApply,
  }: {
    chip: FilterChip;
    properties: readonly FilterProperty[];
    groupedBasis?: GroupedComparisonProjection | undefined;
    /** The edited chip and the accepted comparison and tree captured when the editor opened. */
    onApply: (next: FilterChip, original: FilterChip, basis?: GroupedComparisonProjection) => void;
  } = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  const words = $derived(locale.messages.propertyFilter);
  const t = $derived(locale.messages.filtering);
  const description = $derived(describeChip(chip, properties, words, locale.format));
  const editable = $derived(representable(chip, properties));
  let wrapper = $state<HTMLElement>();
  let open = $state(false);
  let property = $state(untrack(() => chip.property));
  let operator = $state<FilterOperator>(untrack(() => chip.operator));
  let input = $state(untrack(() => String(chip.value)));
  // What Apply refused, kept as a kind so its reason reads in the current catalogue.
  let problem = $state<'operator' | 'value'>();
  // The chip the form shows: the token while closed, kept while open.
  let basis = $state(untrack(() => chip));
  let acceptedGroupAtOpen: GroupedComparisonProjection | undefined;

  function setOpen(next: boolean) {
    if (next && !open) {
      acceptedGroupAtOpen = groupedBasis;
    }
    open = next;
  }

  const selected = $derived(properties.find((p) => p.property === property));
  const operators = $derived(selected === undefined ? [] : operatorsOf(selected));
  const applicable = $derived(
    selected !== undefined &&
      operators.length > 0 &&
      (selected.kind !== 'option' || (selected.options?.length ?? 0) > 0),
  );
  const same = (a: FilterChip, b: FilterChip) =>
    a.property === b.property && a.operator === b.operator && Object.is(a.value, b.value);

  // While closed the form follows its token, so it opens showing the token exactly. (The
  // popover reports opening asynchronously, after the user may already have changed a value.)
  $effect(() => {
    const current = chip;
    const shown = open;
    const grouped = groupedBasis;
    untrack(() => {
      const changed =
        !same(current, basis) || !filterEquals(grouped?.basis, acceptedGroupAtOpen?.basis);
      if (shown && changed) {
        // The filter changed under an open form: the draft no longer describes this token.
        open = false;
      }
      if (!shown || changed) {
        basis = current;
        property = current.property;
        operator = current.operator;
        input = String(current.value);
        problem = undefined;
      }
    });
  });

  // A property changed by the user keeps the dependent controls on values it offers.
  function changeProperty() {
    const current = selected;
    if (current === undefined) {
      return;
    }
    const offered = operatorsOf(current);
    if (!offered.includes(operator) && offered[0] !== undefined) {
      operator = offered[0];
    }
    input = current.kind === 'option' ? (current.options?.[0]?.value ?? '') : '';
    problem = undefined;
  }

  // The value the form holds: an option's own value, an unchanged token's exact value, or the
  // entered text resolved for the property.
  function formValue(current: FilterProperty): Resolved {
    if (current.kind === 'option') {
      return (current.options ?? []).some((option) => option.value === input)
        ? { value: input }
        : { reason: words.chooseOption };
    }
    if (current.property === basis.property && input === String(basis.value)) {
      return { value: basis.value };
    }
    return resolveValue(current, input, [], words, locale.locale);
  }

  const error = $derived(
    problem === 'operator'
      ? words.chooseOperator
      : problem === 'value' && selected !== undefined
        ? formValue(selected).reason
        : undefined,
  );

  async function apply() {
    if (selected === undefined) {
      return;
    }
    if (!operatorsOf(selected).includes(operator)) {
      problem = 'operator';
      return;
    }
    const resolved = formValue(selected);
    if (resolved.reason !== undefined) {
      problem = 'value';
      return;
    }
    const next: FilterChip = { property: selected.property, operator, value: resolved.value };
    open = false;
    if (!same(next, basis)) {
      onApply(next, basis, acceptedGroupAtOpen);
    }
    await tick();
    wrapper?.querySelector<HTMLElement>('button')?.focus();
  }
</script>

<span class="hielo-filter-token" bind:this={wrapper}>
  {#if editable}
    <Popover bind:open={() => open, setOpen} header={t.editFilter}>
      {#snippet trigger()}<span class="hielo-visually-hidden">{t.editFilter}</span>
        {description}{/snippet}
      <form
        class="hielo-filter-token__form"
        onsubmit={(event) => {
          event.preventDefault();
          void apply();
        }}
      >
        <label>
          {words.property}
          <select bind:value={property} onchange={changeProperty}>
            {#each properties as option (option.property)}
              <option value={option.property}>{option.label}</option>
            {/each}
          </select>
        </label>
        <label>
          {words.operator}
          <select bind:value={operator}>
            {#each operators as option (option)}
              <option value={option}>{words[option]}</option>
            {/each}
          </select>
        </label>
        <label>
          {words.value}
          {#if selected?.kind === 'option'}
            <select bind:value={input}>
              {#each selected.options ?? [] as option (option.value)}
                <option value={option.value}>{option.label}</option>
              {/each}
            </select>
          {:else}
            <input
              bind:value={input}
              inputmode={selected?.kind === 'number' ? 'decimal' : undefined}
              aria-invalid={error === undefined ? undefined : 'true'}
              aria-describedby={error === undefined ? undefined : `${id}-error`}
            />
          {/if}
        </label>
        {#if error !== undefined}<span class="hielo-filter-token__error" id="{id}-error">
            {error}
          </span>{/if}
        <Button
          type="submit"
          variant="primary"
          disabled={!applicable}
          disabledReason={words.noOperatorOrValue}
        >
          {words.apply}
        </Button>
      </form>
    </Popover>
  {:else}
    <Button disabled disabledReason={t.cannotEdit}>
      <span class="hielo-visually-hidden">{t.editFilter}</span>
      {description}
    </Button>
  {/if}
</span>

<style>
  .hielo-filter-token {
    display: inline-flex;
  }

  .hielo-filter-token__form {
    display: grid;
    gap: var(--hielo-space-3);
  }

  .hielo-filter-token__form label {
    display: grid;
    gap: var(--hielo-space-1);
  }

  .hielo-filter-token__form select,
  .hielo-filter-token__form input {
    height: var(--hielo-control-height);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-surface);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-filter-token__error {
    color: var(--hielo-color-status-error);
    font-size: var(--hielo-font-size-1);
  }
</style>
