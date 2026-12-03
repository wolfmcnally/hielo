<!--
  The listbox of the option contract: grouped options with visible secondary text and disabled
  reasons, exact identity (DOM ids from positions, `data-value` the exact value) and selection
  state. It moves no focus: its owner, which holds focus, names the active option through
  `aria-activedescendant`. A press on an option keeps focus where it was. With `virtualization`
  the listbox is its own scrolling region and renders only the options in and near view, each
  with its group's heading, plus the active option; `reveal` brings any option into view, and
  every rendered option reports its position and size among its siblings.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  import { declarationValue } from '../layout/css-value.js';
  import { createRowWindow, type Virtualization } from '../virtual/row-window.svelte.js';

  import {
    flattenOptions,
    isChoiceGroup,
    optionId,
    type ChoiceEntry,
    type ChoiceMatchRange,
    type ChoiceOption,
  } from './options.js';

  let {
    id,
    entries,
    flat: providedFlat,
    multiple = false,
    isSelected,
    active,
    onpick,
    optionContent,
    optionLabel,
    optionMatch,
    matchRanges,
    virtualization,
    class: className,
    ...rest
  }: Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'class' | 'role'> & {
    /** The base of the listbox's and its options' DOM ids. */
    id: string;
    entries: readonly ChoiceEntry[];
    /** Pre-flattened display-order options when the caller has already flattened `entries`. */
    flat?: readonly ChoiceOption[] | undefined;
    multiple?: boolean | undefined;
    isSelected: (value: string) => boolean;
    /** The active option's index in display order. */
    active?: number | undefined;
    onpick: (option: ChoiceOption) => void;
    optionContent?: Snippet<[ChoiceOption]> | undefined;
    optionLabel?: Snippet<[ChoiceOption]> | undefined;
    optionMatch?: Snippet<[ChoiceOption, readonly ChoiceMatchRange[]]> | undefined;
    matchRanges?: ((option: ChoiceOption) => readonly ChoiceMatchRange[]) | undefined;
    /** Renders only the options in and near view, in a scrolling region of this height. */
    virtualization?: Virtualization | undefined;
    class?: string | undefined;
  } = $props();

  // Display-order index of each option, for its id; flattening also refuses repeated values.
  const flat = $derived(providedFlat ?? flattenOptions(entries));
  const indexOf = $derived.by(() => {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- snapshot index rebuilt from flat
    const map = new Map<ChoiceOption, number>();
    for (let index = 0; index < flat.length; index += 1) {
      map.set(flat[index]!, index);
    }
    return map;
  });

  // Virtualization windows the rows: each group heading, then its options. Keys follow
  // identity (a group's position, an option's value), so measurements survive changes.
  interface Row {
    readonly key: string;
    /** The entry index of the row's group, if any. */
    readonly group: number | undefined;
    readonly option: ChoiceOption | undefined;
  }
  const rows = $derived.by(() => {
    if (virtualization === undefined) {
      return [];
    }
    return entries.flatMap((entry, g): Row[] =>
      isChoiceGroup(entry)
        ? [
            { key: `g:${g}`, group: g, option: undefined },
            ...entry.options.map((option) => ({ key: `o:${option.value}`, group: g, option })),
          ]
        : [{ key: `o:${entry.value}`, group: undefined, option: entry }],
    );
  });
  const rowOf = $derived(new Map(rows.map((row, index) => [row.key, index] as const)));
  const activeKey = $derived.by(() => {
    const option = active === undefined ? undefined : flat[active];
    return option === undefined ? undefined : `o:${option.value}`;
  });
  let element = $state<HTMLElement>();
  const rowWindow = createRowWindow({
    count: () => rows.length,
    key: (index) => rows[index]!.key,
    revision: () => rows,
    indexOf: (key) => rowOf.get(key),
    element: () => (virtualization === undefined ? undefined : element),
    origin: () => 0,
    virtualization: () => virtualization ?? { height: '0px' },
    pins: () => (activeKey === undefined ? [] : [activeKey]),
  });

  // The rendered rows, each with the space of the absent rows before it: the window's rows and
  // the heading of each one's group, grouped as the listbox shows them.
  interface Placed {
    readonly row: Row;
    readonly index: number;
    readonly gap: number;
  }
  interface Block {
    readonly group: number | undefined;
    readonly placed: Placed[];
  }
  const blocks = $derived.by(() => {
    if (virtualization === undefined) {
      return { blocks: [] as Block[], after: 0 };
    }
    const shown = rowWindow.indexes.flatMap((index) => {
      const group = rows[index]?.group;
      return group === undefined ? [index] : [rowOf.get(`g:${group}`)!, index];
    });
    const sorted = shown.sort((a, b) => a - b).filter((index, at) => shown[at - 1] !== index);
    const result: Block[] = [];
    let end = 0;
    for (const place of rowWindow.layout(sorted)) {
      const row = rows[place.index]!;
      const placed = { row, index: place.index, gap: Math.max(place.start - end, 0) };
      end = place.start + place.size;
      const last = result.at(-1);
      if (row.group !== undefined && last?.group === row.group) {
        last.placed.push(placed);
      } else {
        result.push({ group: row.group, placed: [placed] });
      }
    }
    return { blocks: result, after: Math.max(rowWindow.total - end, 0) };
  });

  // Each option's position and set size among its siblings: its group's options, or the
  // ungrouped options of the list. Absent options leave these to the rendered ones.
  const ordinals = $derived.by(() => {
    if (virtualization === undefined) {
      return new Map<ChoiceOption, readonly [number, number]>();
    }
    const loose = entries.filter((entry): entry is ChoiceOption => !isChoiceGroup(entry));
    const sets = [loose, ...entries.filter(isChoiceGroup).map((group) => group.options)];
    return new Map(
      sets.flatMap((set) => set.map((option, at) => [option, [at + 1, set.length]] as const)),
    );
  });

  // A pending reveal runs once the rendered rows include the active option; with no active
  // option there is nothing to reveal.
  let pending = $state<(() => boolean) | undefined>();
  $effect(() => {
    void blocks;
    const wanted = pending;
    if (wanted === undefined) {
      return;
    }
    const target =
      active === undefined ? null : element?.ownerDocument.getElementById(optionId(id, active));
    if (active === undefined || target) {
      pending = undefined;
    }
    if (target && wanted()) {
      rowWindow.keepInView(target, wanted);
    }
  });

  export function getElement(): HTMLElement | undefined {
    return element;
  }

  function pageHeight(list: HTMLElement): number {
    const { defaultView, documentElement } = list.ownerDocument;
    let height = documentElement.clientHeight;
    for (let region: HTMLElement | null = list; region; region = region.parentElement) {
      const overflow = defaultView?.getComputedStyle(region).overflowY;
      if (
        (region === list && virtualization !== undefined) ||
        ((overflow === 'auto' || overflow === 'scroll' || overflow === 'hidden') &&
          region.scrollHeight > region.clientHeight)
      ) {
        height = Math.min(height, region.clientHeight);
      }
      // An open popover is in the top layer, outside its DOM ancestors' scrollports.
      if (region.matches(':popover-open')) {
        break;
      }
    }
    return height;
  }

  function optionStart(list: HTMLElement, index: number): number | undefined {
    if (virtualization === undefined) {
      return list.ownerDocument.getElementById(optionId(id, index))?.getBoundingClientRect().top;
    }
    const row = rowOf.get(`o:${flat[index]!.value}`);
    return row === undefined ? undefined : rowWindow.layout([row])[0]?.start;
  }

  /** Moves one scrollport from the active row's start, leaving reveal to the owner. */
  export function pageTarget(index: number, direction: -1 | 1): number | undefined {
    if (flat.length === 0) {
      return undefined;
    }
    const end = direction === 1 ? flat.length - 1 : 0;
    if (index < 0) {
      return direction === 1 ? 0 : flat.length - 1;
    }
    if (index === end) {
      return end;
    }
    const list = element;
    const start = list && optionStart(list, index);
    if (list === undefined || start === undefined) {
      return index + direction;
    }

    const height = pageHeight(list);
    // Search by option index so headings affect distance without becoming active, while
    // disabled options remain reachable. Unmounted virtual rows have estimated positions.
    let lower = 1;
    let upper = Math.abs(end - index);
    while (lower < upper) {
      const steps = Math.floor((lower + upper) / 2);
      const candidate = optionStart(list, index + direction * steps);
      if (candidate === undefined) {
        return index + direction;
      }
      if (direction * (candidate - start) < height) {
        lower = steps + 1;
      } else {
        upper = steps;
      }
    }
    return index + direction * lower;
  }

  let revealing = 0;
  /**
   * Scrolls the option at `index` (display order), the active one, into view. Virtualized,
   * only the listbox scrolls, once the pinned option has rendered.
   */
  export function reveal(index: number): void {
    const option = flat[index];
    if (option === undefined) {
      return;
    }
    if (virtualization === undefined) {
      element?.ownerDocument
        .getElementById(optionId(id, index))
        ?.scrollIntoView({ block: 'nearest' });
      return;
    }
    // The active option is pinned, so it renders where it belongs; keepInView then scrolls
    // only the listbox. The virtualizer's own scrollToIndex is not used: it keeps steering to
    // its target for seconds and would undo the user's scrolling meanwhile.
    // A later reveal supersedes this one. It shows the option active once rendered, at its
    // position then: after a pick by pointer, the picked option rather than the one the focus
    // before it made active; after entries move, that option where it now is.
    // The pinned row can render a frame after this call, so the reveal waits for it above.
    const intent = (revealing += 1);
    pending = () => intent === revealing;
  }

  // A row that follows another group, which the separator above it shows.
  function separated(index: number): boolean {
    const row = rows[index]!;
    const before = rows[index - 1];
    return before !== undefined && row.group !== before.group;
  }
</script>

{#snippet spacer(height: number)}
  {#if height > 0}
    <div class="hielo-listbox__spacer" aria-hidden="true" style:block-size="{height}px"></div>
  {/if}
{/snippet}

<!-- A virtual heading row: it names its group by `labelId`, or without one is only seen. -->
{#snippet heading(row: number, label: string, labelId: string | undefined)}
  <div
    class={['hielo-listbox__heading', separated(row) && 'hielo-listbox__row--separated']}
    id={labelId}
    aria-hidden={labelId === undefined ? 'true' : undefined}
    data-index={row}
    {@attach rowWindow.measure}
  >
    {label}
  </div>
{/snippet}

{#snippet item(option: ChoiceOption, row?: number)}
  {@const at = indexOf.get(option) ?? -1}
  {@const ranges = optionMatch ? matchRanges?.(option) : undefined}
  {@const secondary =
    option.disabled && option.disabledReason ? option.disabledReason : option.description}
  <!-- The owner holds focus and handles the keys; options are named by aria-activedescendant. -->
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <div
    class={[
      'hielo-listbox__option',
      at === active && 'hielo-listbox__option--active',
      row !== undefined && separated(row) && 'hielo-listbox__row--separated',
    ]}
    id={optionId(id, at)}
    data-index={row}
    {@attach row === undefined ? undefined : rowWindow.measure}
    role="option"
    lang={option.lang}
    tabindex="-1"
    data-value={option.value}
    aria-label={ranges?.length || optionLabel ? option.label : undefined}
    aria-selected={isSelected(option.value) ? 'true' : 'false'}
    aria-disabled={option.disabled ? 'true' : undefined}
    aria-describedby={secondary ? `${optionId(id, at)}-secondary` : undefined}
    aria-posinset={ordinals.get(option)?.[0]}
    aria-setsize={ordinals.get(option)?.[1]}
    onmousedown={(event) => event.preventDefault()}
    onclick={() => {
      if (!option.disabled) {
        onpick(option);
      }
    }}
  >
    {#if optionMatch && ranges?.length}
      <div class="hielo-listbox__label" aria-hidden="true">
        {@render optionMatch(option, ranges)}
      </div>
    {:else if optionLabel}
      <div class="hielo-listbox__label" aria-hidden="true">{@render optionLabel(option)}</div>
    {:else}
      <span class="hielo-listbox__label">{option.label}</span>
    {/if}
    {#if secondary}
      <span class="hielo-listbox__secondary" id="{optionId(id, at)}-secondary">{secondary}</span>
    {/if}
    {#if optionContent}
      <div aria-hidden="true">{@render optionContent(option)}</div>
    {/if}
  </div>
{/snippet}

<div
  {...rest}
  bind:this={element}
  {id}
  class={['hielo-listbox', virtualization && 'hielo-listbox--virtual', className]}
  role="listbox"
  aria-multiselectable={multiple ? 'true' : undefined}
  style:block-size={declarationValue(virtualization?.height)}
  style:overflow-y={virtualization ? 'auto' : undefined}
>
  {#if virtualization}
    {#each blocks.blocks as block (block.placed[0]!.row.key)}
      {@const entry = block.group === undefined ? undefined : entries[block.group]}
      {#if entry && isChoiceGroup(entry) && block.placed.some((placed) => placed.row.option)}
        <div class="hielo-listbox__group" role="group" aria-labelledby="{id}-group-{block.group}">
          {#each block.placed as placed (placed.row.key)}
            {@render spacer(placed.gap)}
            {#if placed.row.option}
              {@render item(placed.row.option, placed.index)}
            {:else}
              {@render heading(placed.index, entry.label, `${id}-group-${block.group}`)}
            {/if}
          {/each}
        </div>
      {:else}
        {#each block.placed as placed (placed.row.key)}
          {@render spacer(placed.gap)}
          {#if placed.row.option}
            {@render item(placed.row.option, placed.index)}
          {:else}
            <!-- A heading whose group shows no option names no group: it is only seen. -->
            {@render heading(placed.index, entry?.label ?? '', undefined)}
          {/if}
        {/each}
      {/if}
    {/each}
    {@render spacer(blocks.after)}
  {:else}
    {#each entries as entry, g (g)}
      {#if isChoiceGroup(entry)}
        <div class="hielo-listbox__group" role="group" aria-labelledby="{id}-group-{g}">
          <div class="hielo-listbox__heading" id="{id}-group-{g}">{entry.label}</div>
          {#each entry.options as option (option.value)}
            {@render item(option)}
          {/each}
        </div>
      {:else}
        {@render item(entry)}
      {/if}
    {/each}
  {/if}
</div>

<style>
  .hielo-listbox {
    color: var(--hielo-color-text);
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
  }

  .hielo-listbox:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 1px;
  }

  .hielo-listbox__group + .hielo-listbox__group,
  .hielo-listbox__option + .hielo-listbox__group,
  .hielo-listbox__group + .hielo-listbox__option {
    margin-top: var(--hielo-space-2);
    padding-top: var(--hielo-space-2);
    border-top: 1px solid var(--hielo-color-border);
  }

  /* Virtual rows are measured without margins, so separators there are borders and padding. */
  .hielo-listbox--virtual .hielo-listbox__group {
    margin-top: 0;
    padding-top: 0;
    border-top: 0;
  }

  .hielo-listbox--virtual .hielo-listbox__group + .hielo-listbox__option {
    margin-top: 0;
    padding-top: var(--hielo-space-3);
    border-top: 0;
  }

  .hielo-listbox.hielo-listbox--virtual .hielo-listbox__row--separated {
    border-top: 1px solid var(--hielo-color-border);
    padding-top: calc(var(--hielo-space-2) * 2);
  }

  .hielo-listbox__spacer {
    display: block;
  }

  .hielo-listbox__heading {
    padding: var(--hielo-space-2) var(--hielo-space-5);
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-listbox__option {
    display: flex;
    flex-direction: column;
    padding: var(--hielo-space-3) var(--hielo-space-5);
    border-left: 3px solid transparent;
    cursor: pointer;
  }

  .hielo-listbox__option:hover,
  .hielo-listbox__option--active {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-listbox__option--active {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-listbox__option[aria-selected='true'] {
    border-left-color: var(--hielo-color-accent);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-listbox__option[aria-disabled='true'] {
    color: var(--hielo-color-text-secondary);
    cursor: default;
  }

  .hielo-listbox__secondary {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
    font-weight: normal;
  }
</style>
