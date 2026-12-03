<!--
  A native `ul`, or `ol` when ordered with the ordered list's own attributes, spaced by a spacing
  step, around either the application's own `li` items or one `li` per item of its data, each
  laid out as an icon, content with actions at its end, and secondary content beneath. Data
  items can be reordered by dragging a grip or activating a move button. A plain list drops its
  markers and indent and says `role="list"`, because WebKit stops exposing a list whose markers
  are removed.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes, HTMLOlAttributes } from 'svelte/elements';

  import type { SpaceSize } from '../layout/classes.js';

  type ListBase = Omit<HTMLAttributes<HTMLUListElement>, 'children' | 'class' | 'role'> &
    Pick<HTMLOlAttributes, 'start' | 'reversed' | 'type'> & {
      /** An `ol` instead of a `ul`; `start`, `reversed` and `type` are for an ordered list. */
      ordered?: boolean | undefined;
      /** No markers and no indent. */
      plain?: boolean | undefined;
      /** A decorative divider between adjacent items. */
      divided?: boolean | undefined;
      /** The space between items; 2 by default. */
      size?: SpaceSize | undefined;
      /** Logical block padding inside each direct item; none by default. */
      itemPadding?: SpaceSize | undefined;
      class?: string | undefined;
    };

  export type ListProps<T = unknown> = ListBase &
    (
      | {
          /** The application's `li` elements. */
          children: Snippet;
          items?: undefined;
          key?: undefined;
          content?: undefined;
          secondary?: undefined;
          icon?: undefined;
          actions?: undefined;
          reorder?: undefined;
        }
      | {
          children?: undefined;
          /** The items, one `li` each, in order. */
          items: readonly T[];
          /** An item's identity, stable and unique among the items: an item keeps its elements when the items change. */
          key: (item: T) => string | number;
          /** An item's main content. */
          content: Snippet<[T]>;
          /** Content beneath the main content, such as a description. */
          secondary?: Snippet<[T]> | undefined;
          /** A decorative, noninteractive icon at the item's start, hidden from assistive technology. */
          icon?: Snippet<[T]> | undefined;
          /** Controls at the end of the content, wrapping beneath it when they do not fit. */
          actions?: Snippet<[T]> | undefined;
          /** Enable reordering. The application owns the order in `items`. */
          reorder?:
            | {
                /** The item's name for reorder controls and announcements. */
                label: (item: T) => string;
                /** Accept a move by assigning the proposed order to `items` synchronously. */
                onReorder: (items: readonly T[]) => void;
                /** Keep the move buttons visible but unavailable, and disable dragging. */
                disabled?: boolean | undefined;
              }
            | undefined;
        }
    );
</script>

<script lang="ts" generics="T">
  import '../layout/layout.css';

  import { tick } from 'svelte';

  import { createAnnouncer } from '../a11y/announcer.svelte.js';
  import { createDrag, type Drag, type DropTarget } from '../drag/drag.svelte.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import Button from '../primitives/Button.svelte';
  import Icon from '../primitives/Icon.svelte';
  import LiveRegion from '../primitives/LiveRegion.svelte';
  import { join } from '../layout/classes.js';

  let {
    ordered = false,
    plain = false,
    divided = false,
    size = 2,
    itemPadding,
    class: className,
    children,
    items,
    key,
    content,
    secondary,
    icon,
    actions,
    reorder,
    ...rest
  }: ListProps<T> = $props();

  const classes = $derived(
    join([
      'hielo-list',
      plain ? 'hielo-list--plain' : undefined,
      divided ? 'hielo-list--divided' : undefined,
      size === 2 ? undefined : `hielo-list--size-${size}`,
      itemPadding === undefined ? undefined : `hielo-list--item-padding-${itemPadding}`,
      className || undefined,
    ]),
  );

  const locale = useHieloLocale();
  const messages = $derived(locale.messages.rearranging);
  const announcer = createAnnouncer();
  const showMoves = $derived(reorder !== undefined && (items?.length ?? 0) > 1);
  const canReorder = $derived(showMoves && !reorder?.disabled);
  let list = $state<HTMLElement>();

  // The pointer helper uses string keys. Keep the two public key types distinct in the DOM.
  function dragKey(value: string | number): string {
    return `${typeof value}:${value}`;
  }

  function indexOf(id: string): number {
    if (items === undefined || key === undefined) return -1;
    const itemKey = key;
    return items.findIndex((item) => dragKey(itemKey(item)) === id);
  }

  function labelOf(id: string): string {
    const at = indexOf(id);
    return items !== undefined && reorder !== undefined && at >= 0 ? reorder.label(items[at]!) : '';
  }

  function dropIndex(from: number, target: DropTarget): number {
    const at = indexOf(target.key);
    if (from < 0 || at < 0) return -1;
    const before = at + (target.zone === 'after' ? 1 : 0);
    return before > from ? before - 1 : before;
  }

  // Both input methods request the same controlled move, then announce the order the parent rendered.
  async function move(id: string, to: number) {
    const from = indexOf(id);
    if (
      !canReorder ||
      !reorder ||
      !items ||
      from < 0 ||
      to < 0 ||
      to >= items.length ||
      from === to
    ) {
      return;
    }
    const host = list;
    const active = host?.ownerDocument.activeElement;
    const focused = active instanceof HTMLElement && host?.contains(active) ? active : undefined;
    const next = [...items];
    next.splice(from, 1);
    next.splice(to, 0, items[from]!);
    try {
      reorder.onReorder(next);
    } catch (error) {
      announcer.announce(
        messages.moveFailed({
          what: labelOf(id),
          message:
            error instanceof Error && error.message !== ''
              ? error.message
              : locale.messages.states.somethingWentWrong,
        }),
        { assertive: true },
      );
      return;
    }
    await tick();
    if (host === undefined || host !== list || !host.isConnected) return;
    if (
      focused &&
      host.contains(focused) &&
      host.ownerDocument.activeElement === host.ownerDocument.body
    ) {
      focused.focus({ preventScroll: true });
    }
    if (items && indexOf(id) === to) {
      announcer.announce(
        messages.movedTo({
          what: labelOf(id),
          positionText: locale.format.number(to + 1),
          totalText: locale.format.number(items.length),
        }),
      );
    } else {
      announcer.announce(messages.cancelled({ what: labelOf(id) }));
    }
  }

  function describeDrop(target: DropTarget): string {
    const values = { target: labelOf(target.key) };
    return target.zone === 'after' ? messages.moveAfter(values) : messages.moveBefore(values);
  }

  const drag: Drag = createDrag({
    region: () => list ?? undefined,
    itemAt: (element) => {
      const row = element.closest<HTMLElement>('[data-list-reorder-key]');
      const id = row?.dataset['listReorderKey'];
      return row && id !== undefined && row.parentElement === list
        ? { key: id, element: row }
        : undefined;
    },
    zones: () => ['before', 'after'],
    canStart: () => (canReorder ? undefined : messages.unavailable),
    refusal: (target) => {
      const from = drag.dragging === undefined ? -1 : indexOf(drag.dragging);
      const to = dropIndex(from, target);
      if (!canReorder || to < 0) return messages.unavailable;
      return from === to ? messages.alreadyHere : undefined;
    },
    describe: describeDrop,
    refused: (target, reason) => messages.among({ name: describeDrop(target), reason }),
    messages: () => locale.messages,
    label: labelOf,
    announce: (message, assertive) =>
      announcer.announce(message, { assertive: assertive === true }),
    onDrop: (id, target) => void move(id, dropIndex(indexOf(id), target)),
  });

  $effect(() => {
    if (canReorder) return () => drag.dispose();
  });
  $effect(() => () => announcer.dispose());
</script>

<svelte:element
  this={ordered ? 'ol' : 'ul'}
  bind:this={list}
  {...rest}
  class={classes}
  role={plain ? 'list' : undefined}
>
  {#if items && key && content}
    {#each items as item, at (key(item))}
      {@const id = showMoves ? dragKey(key(item)) : undefined}
      <li data-list-reorder-key={id}>
        <div class="hielo-list-item">
          {#if icon}
            <div class="hielo-list-item__icon" aria-hidden="true">{@render icon(item)}</div>
          {/if}
          <div class="hielo-list-item__main">
            <div class="hielo-list-item__row">
              <div class="hielo-list-item__content">{@render content(item)}</div>
              {#if actions}
                <div class="hielo-list-item__actions">{@render actions(item)}</div>
              {/if}
              {#if id !== undefined && reorder}
                {@const name = reorder.label(item)}
                {@const first = at === 0}
                {@const last = at === (items?.length ?? 0) - 1}
                <div class="hielo-list-item__reorder">
                  {#if canReorder}
                    <span
                      class="hielo-list-item__grip"
                      aria-hidden="true"
                      onpointerdown={(event) => drag.pointerdown(event, id, 'grip')}
                    >
                      <Icon name="grip" />
                    </span>
                  {/if}
                  <Button
                    variant="icon"
                    ariaLabel={messages.among({ name, reason: messages.moveUp })}
                    disabled={reorder.disabled}
                    aria-disabled={first || undefined}
                    onclick={() => void move(id, indexOf(id) - 1)}
                  >
                    {#snippet icon()}<Icon name="sort-ascending" />{/snippet}
                  </Button>
                  <Button
                    variant="icon"
                    ariaLabel={messages.among({ name, reason: messages.moveDown })}
                    disabled={reorder.disabled}
                    aria-disabled={last || undefined}
                    onclick={() => void move(id, indexOf(id) + 1)}
                  >
                    {#snippet icon()}<Icon name="sort-descending" />{/snippet}
                  </Button>
                </div>
              {/if}
            </div>
            {#if secondary}
              <div class="hielo-list-item__secondary">{@render secondary(item)}</div>
            {/if}
          </div>
        </div>
      </li>
    {/each}
  {:else}
    {@render children?.()}
  {/if}
</svelte:element>{#if reorder}
  <LiveRegion {announcer} />
{/if}
