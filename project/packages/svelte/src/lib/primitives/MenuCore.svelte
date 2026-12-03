<!--
  The machinery of an action menu, the WAI-ARIA menu button pattern, behind `Menu` and each menu
  of a `Menubar`. The popup follows the trigger in the DOM and opens in the top layer through the
  popover attribute. In a menubar the trigger is one of the bar's menu items.
-->
<script lang="ts" module>
  import type { AdaptiveColor, Color } from '@wolfmcnally/color';
  import type { MenuGroup, MenuItem } from './menu.js';

  type MenuPrimaryAction = {
    /** Visible text for the primary button. */
    text: string;
    /** A fuller name beginning with the visible text. */
    ariaLabel?: string | undefined;
    onClick: () => void;
  };

  /**
   * What a Menu's trigger shows: its label and a chevron, in the normal or primary style; or only
   * a glyph or a colour square, in Button's icon-only shape, with the label as its name.
   */
  type MenuTrigger =
    | {
        icon?: undefined;
        swatch?: undefined;
        variant?: 'normal' | 'primary' | undefined;
        /** A separate button for the default action. The menu trigger opens alternatives. */
        primaryAction?: MenuPrimaryAction | undefined;
      }
    | {
        /** A glyph in place of the label: a name as `Icon` takes it. */
        icon: string;
        swatch?: undefined;
        variant?: undefined;
        primaryAction?: undefined;
      }
    | {
        /** A colour square in place of the label: a CSS colour or an Agua colour. */
        swatch: string | Color | AdaptiveColor;
        icon?: undefined;
        variant?: undefined;
        primaryAction?: undefined;
      };

  type MenuEntries = readonly (MenuItem | MenuGroup)[];
  type LoadOptions = (query: string, signal: AbortSignal) => Promise<MenuEntries>;
  type LoadResult = { status: 'ready'; items: MenuEntries } | { status: 'error' };

  /** The props of `Menu`. */
  export type MenuProps = {
    /** The trigger and menu name. Drawn on an ordinary text trigger. */
    label: string;
    /**
     * A fuller accessible name for the trigger, beginning with the visible label (WCAG 2.5.3),
     * such as "Actions for q3.csv" on a row's "Actions" menu.
     */
    ariaLabel?: string | undefined;
    /** Opens with a search field for filtering action labels or querying the option source. */
    searchable?: boolean | undefined;
    disabled?: boolean | undefined;
    disabledReason?: string | undefined;
    class?: string | undefined;
    /** Where focus goes when the menu closes on Escape or an activation; the trigger by default. */
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    onItemClick: (id: string) => void;
    /** Receives ordinary link activation before browser navigation. */
    onItemFollow?: ((item: MenuItem, event: MouseEvent) => void) | undefined;
  } & MenuTrigger &
    (
      | { items: MenuEntries; loadOptions?: undefined }
      | {
          items?: undefined;
          /** Loads the actions for the open menu and its exact search text. */
          loadOptions: LoadOptions;
        }
    );

  function cssColor({ red, green, blue, alpha }: Color): string {
    return `rgb(${red * 255} ${green * 255} ${blue * 255} / ${alpha})`;
  }

  function swatchPaint(colour: string | Color | AdaptiveColor) {
    if (typeof colour === 'string') return { background: colour };
    if ('red' in colour) return { background: cssColor(colour) };
    return { light: cssColor(colour.light), dark: cssColor(colour.dark) };
  }
</script>

<script lang="ts">
  import { matchesTokens, searchTokens } from '@wolfmcnally/hielo-core';
  import { untrack, type Snippet } from 'svelte';
  import { activeElementOf } from '../a11y/focus.js';
  import { createRovingFocus, isTyping } from '../a11y/roving-focus.js';
  import { useHieloLocale } from '../locale/context.svelte.js';
  import { anchorOverlay } from '../overlay/position.js';
  import '../overlay/surface.css';
  import Button, { type ButtonProps } from './Button.svelte';
  import Icon from './Icon.svelte';
  import { isMenuGroup } from './menu.js';
  import './no-select.css';

  let {
    label,
    ariaLabel,
    items,
    loadOptions,
    searchable = false,
    variant = 'normal',
    icon,
    swatch,
    disabled = false,
    disabledReason,
    primaryAction,
    class: className,
    returnFocus,
    onItemClick,
    onItemFollow,
    inBar,
    onstep,
    onhover,
  }: MenuProps & {
    /**
     * The trigger is a menubar's menu item instead of a button: the bar's first item (its tab
     * stop until the bar's roving focus runs) or another.
     */
    inBar?: 'first' | 'other' | undefined;
    /** In a menubar, Left or Right Arrow in the open menu: the bar opens the menu on that side. */
    onstep?: ((key: 'ArrowLeft' | 'ArrowRight') => void) | undefined;
    /** In a menubar, a mouse moving over the closed menu's trigger: the bar may switch to it. */
    onhover?: (() => void) | undefined;
  } = $props();

  function focusReturn() {
    const invokingControl = openedFor?.restoreFocus;
    const destination = invokingControl?.isConnected
      ? invokingControl
      : (returnFocus?.() ?? trigger);
    destination?.focus();
  }

  const id = $props.id();
  const locale = useHieloLocale();
  // An icon or swatch trigger is Button's icon-only shape, named by the label it does not draw.
  const look: ButtonProps = $derived.by((): ButtonProps => {
    if (primaryAction) {
      return {
        variant,
        ariaLabel: ariaLabel?.trim() || label,
        children: chevron,
        narrow: true,
        class: 'hielo-menu__alternatives',
      };
    }
    if (icon === undefined && swatch === undefined) {
      return { variant, ariaLabel, children: triggerText };
    }
    return { variant: 'icon', ariaLabel: ariaLabel?.trim() || label, icon: triggerGlyph };
  });
  let trigger = $state<HTMLButtonElement>();
  let popup = $state<HTMLElement>();
  let searchInput = $state<HTMLInputElement>();
  let query = $state('');
  let open = $state(false);
  const searching = $derived(searchable && !inBar);
  const dialog = $derived(searching || loadOptions !== undefined);
  const tokens = $derived(searching && !loadOptions ? searchTokens(query) : []);
  let requestVersion = $state(0);
  const request = $derived(
    open && !disabled && loadOptions
      ? { source: loadOptions, query, version: requestVersion }
      : undefined,
  );
  let loaded = $state.raw<{ request: NonNullable<typeof request>; result: LoadResult }>();
  const result = $derived(loaded && loaded.request === request ? loaded.result : undefined);
  const status = $derived(loadOptions ? (result?.status ?? 'loading') : undefined);

  $effect(() => {
    const current = request;
    if (!current) return;
    const controller = new AbortController();

    void untrack(async () => {
      let result: LoadResult;
      try {
        result = { status: 'ready', items: await current.source(current.query, controller.signal) };
      } catch {
        result = { status: 'error' };
      }
      if (!controller.signal.aborted && current === request) loaded = { request: current, result };
    });
    return () => controller.abort();
  });

  let retryItem = $state<HTMLElement>();
  const roving = createRovingFocus({
    selector: '[data-item-id].hielo-menu__item, .hielo-menu__disclosure, [data-menu-retry]',
    wrap: true,
    typeahead: true,
    getTypeaheadText: (item) =>
      item.dataset.menuTypeahead ?? item.querySelector('.hielo-menu__text')?.textContent ?? '',
  });

  // Empty headingless groups render nothing; a headingless group is set off by separators.
  const headingless = (entry: MenuItem | MenuGroup | undefined): entry is MenuGroup =>
    entry !== undefined && isMenuGroup(entry) && !entry.text && !entry.disclosure;
  const entries = $derived.by(() => {
    const available = loadOptions
      ? result?.status === 'ready'
        ? result.items
        : []
      : (items ?? []);
    if (tokens.length === 0) {
      return available.filter((entry) => !(headingless(entry) && entry.items.length === 0));
    }
    const matches = (item: MenuItem) => matchesTokens(tokens, [item.text]);
    return available.flatMap((entry): (MenuItem | MenuGroup)[] => {
      if (!isMenuGroup(entry)) return matches(entry) ? [entry] : [];
      const matching = entry.items.filter(matches);
      return matching.length > 0 ? [{ ...entry, items: matching }] : [];
    });
  });

  $effect.pre(() => {
    if (!open || !popup) return;
    const nextStatus = status;
    const active = (popup.getRootNode() as Document | ShadowRoot).activeElement;
    if (!active || !popup.contains(active)) return;
    // Move focus before removal so focusout cannot dismiss the popover. A settled response
    // leaves focus on this control until the user chooses to enter the actions again.
    if (
      (retryItem !== undefined && active === retryItem && nextStatus !== 'error') ||
      ((nextStatus === 'loading' || nextStatus === 'error') &&
        active.matches('[data-item-id], .hielo-menu__disclosure'))
    ) {
      (searchInput ?? popup).focus();
    }
  });

  // A caller can collapse a group independently of activating its heading. Move focus
  // before removing a focused child so the popup does not see focus leave the menu.
  $effect.pre(() => {
    if (tokens.length > 0) return;
    const collapsed = entries.filter(
      (entry) => isMenuGroup(entry) && entry.disclosure?.expanded === false,
    );
    if (!popup || collapsed.length === 0) {
      return;
    }
    const root = popup.getRootNode() as Document | ShadowRoot;
    const content = root.activeElement?.closest<HTMLElement>('[data-menu-group-content]');
    if (
      content &&
      popup.contains(content) &&
      collapsed.some((entry) => entry.id === content.dataset.menuGroupContent)
    ) {
      content.parentElement?.querySelector<HTMLElement>(':scope > [aria-expanded]')?.focus();
    }
  });

  // What the open menu is placed against: its trigger, or the element it was opened for from
  // the keyboard or a right click, which may be where the user is while the trigger is out of
  // view. Opening brings that element into view first, so the menu is in view too: from the
  // keyboard it may have been scrolled out of view since it took focus.
  let openedFor = $state.raw<{
    anchor: HTMLElement | undefined;
    restoreFocus: HTMLElement | undefined;
  }>();
  $effect(() => {
    const anchor = openedFor?.anchor ?? trigger;
    if (open && anchor && popup) {
      anchor.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return anchorOverlay(anchor, popup, { side: 'block-end', observeResize: dialog });
    }
  });
  $effect(() => {
    if (!open) {
      openedFor = undefined;
      hoverVisit = false;
    }
  });

  // Opening lands on the first (or last) enabled item; when every item is disabled, on the
  // first item so its reason can be read; an empty menu focuses the popup itself.
  function focusEdge(edge: 'first' | 'last') {
    const focus = edge === 'first' ? roving.focusFirst : roving.focusLast;
    if (!focus({ skipDisabled: true }) && !roving.focusFirst()) {
      (searchInput ?? popup)?.focus();
    }
  }

  function focusOpening(edge: 'first' | 'last') {
    if (searchInput) {
      searchInput.focus();
    } else {
      focusEdge(edge);
    }
  }

  function show(edge: 'first' | 'last') {
    if (!popup || disabled) {
      return;
    }
    if (!popup.matches(':popover-open')) {
      popup.showPopover();
    }
    open = true;
    focusOpening(edge);
  }

  function markClosed() {
    open = false;
    query = '';
    if (loadOptions) requestVersion += 1;
  }

  function hide(restore: boolean) {
    if (popup?.matches(':popover-open')) {
      popup.hidePopover();
    }
    markClosed();
    if (restore) {
      focusReturn();
    }
  }

  /**
   * Opens the menu and focuses its search field or first item. With `anchor`, the menu is
   * placed against that element instead of its trigger, such as the item a context-menu key or
   * right click acted on. The optional second argument supplies this opening's focus return.
   */
  export function openMenu(anchor?: HTMLElement, restoreFocus?: HTMLElement): void {
    if (!popup || disabled) return;
    openedFor = { anchor, restoreFocus };
    show('first');
  }

  /** Whether the menu is open and the user is not typing a typeahead prefix in it. */
  export function isOpenIdle(): boolean {
    return open && (popup?.matches(':popover-open') ?? false) && !isTyping(roving);
  }

  // A mouse visit to the trigger that opened the menu from another one: the visit's first mouse
  // click keeps the menu open instead of letting the trigger's toggle close it; a later click,
  // and any activation from the keyboard, toggles as usual.
  let hoverVisit = false;
  function onTriggerPointermove(event: PointerEvent) {
    // A mouse only: a tap would open the menu that its own click then closes.
    if (event.pointerType === 'mouse' && !open) {
      onhover?.();
      hoverVisit = open;
    }
  }
  function onTriggerClick(event: MouseEvent) {
    if (hoverVisit && open && pressingTrigger && pressByMouse) {
      hoverVisit = false;
      event.preventDefault();
      if (!popup?.contains(activeElementOf(popup))) {
        focusEdge('first');
      }
    }
  }

  function ontoggle(event: ToggleEvent) {
    if (event.newState === 'open') {
      // Opened by the trigger's popovertarget (a click, Enter or Space).
      open = true;
      if (!popup?.matches(':focus-within') || popup.matches(':focus')) {
        focusOpening('first');
      }
      return;
    }
    if (open) {
      // Light dismiss: focus stays where the user put it unless it was inside the popup.
      const inside = popup?.contains(activeElementOf(popup)) ?? false;
      markClosed();
      if (inside) {
        focusReturn();
      }
    }
  }

  function onTriggerKeydown(event: KeyboardEvent) {
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !hasShortcutModifier(event)) {
      event.preventDefault();
      show(event.key === 'ArrowDown' ? 'first' : 'last');
    }
  }

  // A link follows its destination; every other item, checkable or not, reports its id.
  const isLink = (item: MenuItem) => item.kind === undefined && item.href !== undefined;

  // `close` false: Space changes a checkbox or radio item in place, keeping the menu and focus.
  function activate(item: MenuItem, close = true) {
    if (item.disabled) {
      return;
    }
    if (close) {
      hide(true);
    }
    onItemClick(item.id);
  }

  function hasShortcutModifier(event: MouseEvent | KeyboardEvent) {
    return event.altKey || event.ctrlKey || event.metaKey;
  }

  function hasModifier(event: MouseEvent | KeyboardEvent) {
    return hasShortcutModifier(event) || event.shiftKey;
  }

  function onItemClickEvent(event: MouseEvent, item: MenuItem) {
    if (!isLink(item)) {
      activate(item);
    } else if (
      !item.disabled &&
      !event.defaultPrevented &&
      event.button === 0 &&
      !hasModifier(event)
    ) {
      onItemFollow?.(item, event);
      if (!event.defaultPrevented) {
        hide(true);
      }
    }
  }

  function onItemKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }, item: MenuItem) {
    if (isLink(item) && !item.disabled) {
      // Enter uses the anchor’s native click, including platform modifier behavior.
      if (event.key === ' ' && !hasModifier(event)) {
        event.preventDefault();
        event.currentTarget.click();
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // Space changes a checkbox or radio item in place, once per press: a held key repeats.
      const inPlace = event.key === ' ' && item.kind !== undefined;
      if (!(inPlace && event.repeat)) {
        activate(item, !inPlace);
      }
    }
  }

  function onMenuActionKeydown(event: KeyboardEvent & { currentTarget: HTMLElement }) {
    if ((event.key === 'Enter' || event.key === ' ') && !hasModifier(event)) {
      event.preventDefault();
      if (!event.repeat) {
        event.currentTarget.click();
      }
    }
  }

  // Keys anywhere in the popup, including the popup itself when the menu is empty.
  function onPopupKeydown(event: KeyboardEvent) {
    if (event.isComposing) {
      return;
    }
    const fromSearch = searchInput !== undefined && event.target === searchInput;
    if (fromSearch && event.key === 'Enter') {
      // The popover can be inside a form. Enter in the search field runs no action.
      event.preventDefault();
    } else if (
      (fromSearch || (loadOptions && event.target === popup)) &&
      (event.key === 'ArrowDown' || event.key === 'ArrowUp') &&
      !hasModifier(event)
    ) {
      event.preventDefault();
      focusEdge(event.key === 'ArrowDown' ? 'first' : 'last');
    } else if (
      onstep &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      !hasShortcutModifier(event)
    ) {
      event.preventDefault();
      onstep(event.key);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      hide(true);
    } else if (event.key === 'Tab' && inBar) {
      // A menubar is one tab stop: closing on the bar item before the browser moves focus lets
      // Tab and Shift+Tab leave the whole bar from there.
      hide(true);
    } else if (event.key === 'Tab' && event.shiftKey && (!searching || fromSearch)) {
      // Hiding the popup would leave the browser no reliable starting point for Shift+Tab;
      // the trigger is where it would have gone. Tab itself moves on, and focusout closes.
      event.preventDefault();
      hide(true);
    }
  }

  // A primary press on the enabled trigger, held until its release or cancellation: the
  // trigger's own toggle closes an open menu. Where a press does not focus the button (Safari on
  // macOS), focus leaves the popup for no element; closing on that focusout would let the click
  // open the menu again, so the blur is held until the press ends. A press that ends without the
  // toggle closing the menu (dragged off, cancelled) then closes it if focus is still outside.
  let pressingTrigger = false;
  let pressByMouse = false;
  let blurDuringPress = false;
  // Each press is a generation: a release, cancellation or queued check belongs to its own
  // press only, so a newer press or another pointer never ends it early.
  let press = 0;
  let stopPress: (() => void) | undefined;
  let settle: ReturnType<typeof setTimeout> | undefined;
  function onTriggerPointerdown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || disabled) {
      return;
    }
    stopPress?.();
    clearTimeout(settle);
    const generation = (press += 1);
    const pointer = event.pointerId;
    const view = event.view ?? window;
    const end = (ended: PointerEvent) => {
      if (ended.pointerId !== pointer) {
        return;
      }
      stopPress?.();
      // After the click the release may produce, and its toggle.
      settle = setTimeout(() => {
        if (generation !== press) {
          return;
        }
        const active = trigger?.ownerDocument.activeElement ?? null;
        if (blurDuringPress && open && active !== trigger && !popup?.contains(active)) {
          hide(false);
        }
        pressingTrigger = false;
        blurDuringPress = false;
      });
    };
    stopPress = () => {
      view.removeEventListener('pointerup', end, true);
      view.removeEventListener('pointercancel', end, true);
      stopPress = undefined;
    };
    pressingTrigger = true;
    pressByMouse = event.pointerType === 'mouse';
    blurDuringPress = false;
    view.addEventListener('pointerup', end, true);
    view.addEventListener('pointercancel', end, true);
  }
  $effect(() => () => {
    stopPress?.();
    clearTimeout(settle);
  });

  // Focus leaving the trigger and popup closes the menu, including when it leaves the
  // document (no related target), as it does from the page's last control.
  function onfocusout(event: FocusEvent) {
    const next = event.relatedTarget as Node | null;
    if (pressingTrigger && next === null) {
      blurDuringPress = true;
      return;
    }
    if (open && (next === null || (!popup?.contains(next) && next !== trigger))) {
      hide(false);
    }
  }
</script>

{#snippet chevron()}
  <Icon name="chevron-down" />
{/snippet}

{#snippet triggerText()}
  {label}
  {@render chevron()}
{/snippet}

{#snippet triggerGlyph()}
  {#if icon !== undefined}<Icon name={icon} />{:else if swatch !== undefined}{@render swatchGlyph(
      swatch,
    )}{/if}
{/snippet}

{#snippet swatchGlyph(colour: string | Color | AdaptiveColor, item = false)}
  {@const paint = swatchPaint(colour)}
  <span
    class={[
      item && 'hielo-menu__lead',
      'hielo-menu__swatch',
      paint.light !== undefined && 'hielo-menu__swatch--adaptive',
    ]}
    style:background-color={paint.background}
    style:--_hielo-swatch-light={paint.light}
    style:--_hielo-swatch-dark={paint.dark}
    aria-hidden="true"
  ></span>
{/snippet}

{#snippet text(label: string, link: boolean, content?: Snippet)}
  <span
    class={['hielo-menu__text', !link && 'hielo-no-select']}
    aria-hidden={content ? 'true' : undefined}
  >
    {#if content}{@render content()}{:else}{label}{/if}
  </span>
{/snippet}

<!-- DOM ids come from positions, never from caller ids, which may hold spaces or repeat. -->
{#snippet menuItem(item: MenuItem, key: string)}
  {@const secondary = item.disabled && item.disabledReason ? item.disabledReason : item.description}
  {@const link = isLink(item) && !item.disabled}
  {@const lead = Boolean(item.icon || item.swatch)}
  {@const described = [
    secondary && `${id}-item-${key}-secondary`,
    item.shortcut && `${id}-item-${key}-shortcut`,
  ]
    .filter(Boolean)
    .join(' ')}
  <svelte:element
    this={link ? 'a' : 'div'}
    href={link ? item.href : undefined}
    target={link ? item.target : undefined}
    rel={link ? item.rel : undefined}
    class={[
      'hielo-menu__item',
      item.kind && 'hielo-menu__item--checkable',
      (lead || item.shortcut) && 'hielo-menu__item--decorated',
    ]}
    role={item.kind === undefined ? 'menuitem' : `menuitem${item.kind}`}
    aria-checked={item.kind === undefined ? undefined : item.checked ? 'true' : 'false'}
    tabindex="-1"
    aria-label={item.ariaLabel?.trim() || (item.content ? item.text : undefined)}
    aria-disabled={item.disabled ? 'true' : undefined}
    aria-describedby={described || undefined}
    data-item-id={item.id}
    data-menu-typeahead={item.content ? item.text : undefined}
    onclick={(event: MouseEvent) => onItemClickEvent(event, item)}
    onkeydown={(event: KeyboardEvent & { currentTarget: HTMLElement }) =>
      onItemKeydown(event, item)}
  >
    {#if item.kind !== undefined}
      <span class="hielo-menu__check" aria-hidden="true">
        {#if item.checked}<Icon name="check" />{/if}
      </span>
    {/if}{#if item.icon}<span class="hielo-menu__lead" aria-hidden="true">
        <Icon name={item.icon} />
      </span>{:else if item.swatch}{@render swatchGlyph(item.swatch, true)}{/if}
    {#if item.shortcut}
      <span class="hielo-menu__label">
        {@render text(item.text, link, item.content)}<span
          class="hielo-menu__shortcut hielo-no-select"
          id="{id}-item-{key}-shortcut"
          aria-hidden="true"
        >
          {` ${item.shortcut}`}
        </span>
      </span>
    {:else}
      {@render text(item.text, link, item.content)}
    {/if}
    {#if secondary}
      <span class="hielo-menu__secondary" id="{id}-item-{key}-secondary" aria-hidden="true">
        {secondary}
      </span>
    {/if}
  </svelte:element>
{/snippet}

{#snippet groupItems(items: readonly MenuItem[], groupIndex: number)}
  {#each items as item, i (item.id)}
    {@render menuItem(item, `${groupIndex}-${i}`)}
  {/each}
{/snippet}

<div class={['hielo-menu', !inBar && primaryAction && 'hielo-menu--split', className]} {onfocusout}>
  {#if inBar}
    <button
      bind:this={trigger}
      type="button"
      class="hielo-menu__bar-item hielo-no-select"
      id="{id}-trigger"
      role="menuitem"
      tabindex={inBar === 'first' ? 0 : -1}
      aria-haspopup="menu"
      aria-expanded={open ? 'true' : 'false'}
      aria-controls="{id}-popup"
      popovertarget="{id}-popup"
      onkeydown={onTriggerKeydown}
      onpointerdown={onTriggerPointerdown}
      onpointermove={onTriggerPointermove}
      onpointerleave={(event) => {
        if (event.pointerType === 'mouse') {
          hoverVisit = false;
        }
      }}
      onclick={onTriggerClick}
    >
      {label}
    </button>
  {:else}
    {#if primaryAction}
      {@const action = primaryAction}
      <Button
        {variant}
        {disabled}
        {disabledReason}
        class="hielo-menu__primary"
        ariaLabel={action.ariaLabel}
        onclick={action.onClick}
      >
        {action.text}
      </Button>
    {/if}
    <Button
      bind:element={trigger}
      {...look}
      {disabled}
      {disabledReason}
      id="{id}-trigger"
      aria-haspopup={dialog ? 'dialog' : 'menu'}
      aria-expanded={open ? 'true' : 'false'}
      aria-controls="{id}-popup"
      popovertarget="{id}-popup"
      onkeydown={onTriggerKeydown}
      onpointerdown={onTriggerPointerdown}
    />
  {/if}
  <div
    bind:this={popup}
    {@attach dialog ? undefined : roving.attach}
    id="{id}-popup"
    class={[
      'hielo-overlay-surface',
      'hielo-menu__popup',
      searching && 'hielo-menu__popup--searchable',
    ]}
    popover="auto"
    role={dialog ? 'dialog' : 'menu'}
    tabindex="-1"
    aria-labelledby="{id}-trigger"
    {ontoggle}
    onkeydown={onPopupKeydown}
  >
    {#if searching}
      <input
        bind:this={searchInput}
        bind:value={query}
        type="search"
        class="hielo-menu__search"
        aria-label={locale.messages.filtering.search}
        placeholder={locale.messages.filtering.search}
        aria-controls="{id}-actions"
      />
    {/if}
    {#if dialog}
      <div
        {@attach roving.attach}
        class="hielo-menu__actions"
        id="{id}-actions"
        role="menu"
        aria-labelledby="{id}-trigger"
        hidden={entries.length === 0 && status !== 'error'}
      >
        {@render menuEntries()}
      </div>
      <div class="hielo-menu__status" role="status">
        {#if status === 'loading'}
          {locale.messages.states.loading}
        {:else if status === 'error'}
          {locale.messages.choice.loadFailed}
        {:else if entries.length === 0}
          {locale.messages.states.noMatches}
        {/if}
      </div>
    {:else}
      {@render menuEntries()}
    {/if}
  </div>
</div>

{#snippet menuEntries()}
  {#if status === 'error'}
    <div
      bind:this={retryItem}
      class="hielo-menu__item hielo-no-select"
      role="menuitem"
      tabindex="-1"
      data-menu-retry
      onclick={() => {
        if (open && status === 'error') requestVersion += 1;
      }}
      onkeydown={onMenuActionKeydown}
    >
      {@render text(locale.messages.states.retry, false)}
    </div>
  {/if}
  {#each entries as entry, g (entry.id)}
    {#if g > 0 && (headingless(entry) || headingless(entries[g - 1]))}
      <div class="hielo-menu__separator" role="separator"></div>
    {/if}
    {#if isMenuGroup(entry)}
      <div
        class="hielo-menu__group"
        role="group"
        aria-labelledby={entry.text ? `${id}-group-${g}` : undefined}
      >
        {#if entry.disclosure && tokens.length === 0}
          {@const disclosure = entry.disclosure}
          <div
            class="hielo-menu__item hielo-menu__item--decorated hielo-menu__disclosure"
            id="{id}-group-{g}"
            role="menuitem"
            tabindex="-1"
            aria-expanded={disclosure.expanded}
            aria-controls="{id}-group-{g}-content"
            onclick={(event) => {
              event.currentTarget.focus();
              disclosure.onToggle(!disclosure.expanded);
            }}
            onkeydown={onMenuActionKeydown}
          >
            <span class="hielo-menu__lead" aria-hidden="true"><Icon name="chevron-down" /></span>
            {@render text(entry.text, false)}
          </div>
          <div id="{id}-group-{g}-content" data-menu-group-content={entry.id}>
            {#if disclosure.expanded}
              {@render groupItems(entry.items, g)}
            {/if}
          </div>
        {:else}
          <!-- A search exposes matching children without changing a group's disclosure. -->
          {#if entry.text}
            <div class="hielo-menu__heading" id="{id}-group-{g}" aria-hidden="true">
              {entry.text}
            </div>
          {/if}
          {@render groupItems(entry.items, g)}
        {/if}
      </div>
    {:else}
      {@render menuItem(entry, `${g}`)}
    {/if}
  {/each}
{/snippet}

<style>
  .hielo-menu {
    display: inline-block;
  }

  .hielo-menu--split {
    display: inline-flex;
    max-inline-size: 100%;
  }

  .hielo-menu--split > :global(.hielo-menu__primary) {
    min-inline-size: 0;
    border-inline-end-color: currentColor;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
    overflow-wrap: anywhere;
  }

  .hielo-menu--split > :global(.hielo-menu__alternatives) {
    flex: none;
    border-inline-start-width: 0;
    border-start-start-radius: 0;
    border-end-start-radius: 0;
  }

  .hielo-menu--split > :global(.hielo-button:focus-visible) {
    position: relative;
    z-index: 1;
  }

  .hielo-menu__popup {
    color-scheme: var(--hielo-color-scheme);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    min-width: min(12rem, var(--_hielo-overlay-max-width, 100vw));
    max-width: min(24rem, var(--_hielo-overlay-max-width, 100vw));
    max-height: min(24rem, var(--_hielo-overlay-max-height, calc(100vh - 16px)));
    overflow-y: auto;
    padding: var(--hielo-space-2) 0;
  }

  .hielo-menu__popup--searchable:popover-open {
    display: flex;
    flex-direction: column;
  }

  .hielo-menu__search {
    box-sizing: border-box;
    flex: none;
    min-inline-size: 0;
    min-block-size: var(--hielo-control-height);
    margin: var(--hielo-space-2) var(--hielo-space-3);
    padding-inline: var(--hielo-space-2);
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    background: var(--hielo-color-background);
    color: var(--hielo-color-text);
    font: inherit;
  }

  .hielo-menu__search:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-menu__actions {
    overflow-y: auto;
    min-block-size: 0;
  }

  .hielo-menu__status:not(:empty) {
    padding: var(--hielo-space-3) var(--hielo-space-5);
    color: var(--hielo-color-text-secondary);
  }

  .hielo-menu__bar-item {
    min-height: var(--hielo-control-height);
    padding: 0 var(--hielo-space-4);
    border: 0;
    border-radius: var(--hielo-radius-2);
    background: transparent;
    color: var(--hielo-color-text);
    font: inherit;
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    line-height: var(--hielo-line-height);
    cursor: pointer;
  }

  .hielo-menu__bar-item:hover,
  .hielo-menu__bar-item[aria-expanded='true'] {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-menu__bar-item:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-menu__group + .hielo-menu__group,
  .hielo-menu__item + .hielo-menu__group,
  .hielo-menu__group + .hielo-menu__item {
    margin-top: var(--hielo-space-2);
    padding-top: var(--hielo-space-2);
    border-top: 1px solid var(--hielo-color-border);
  }

  .hielo-menu__separator {
    margin: var(--hielo-space-2) 0;
    border-top: 1px solid var(--hielo-color-border);
  }

  .hielo-menu__heading {
    padding: var(--hielo-space-2) var(--hielo-space-5);
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
    font-weight: var(--hielo-font-weight-strong);
  }

  .hielo-menu__item {
    display: flex;
    flex-direction: column;
    padding: var(--hielo-space-3) var(--hielo-space-5);
    cursor: pointer;
  }

  .hielo-menu__disclosure[aria-expanded='false'] > .hielo-menu__lead {
    rotate: -90deg;
  }

  .hielo-menu__disclosure[aria-expanded='false']:dir(rtl) > .hielo-menu__lead {
    rotate: 90deg;
  }

  /*
   * A checkbox, radio or decorated item: its check, any icon or swatch, then its text, with
   * any shortcut beside the text and secondary text under both. Margins space the parts that
   * are present, so an absent check or lead takes no room.
   */
  .hielo-menu__item--checkable,
  .hielo-menu__item--decorated {
    display: grid;
    grid-template-columns: [check] auto [lead] auto [text] minmax(0, 1fr);
    align-items: center;
  }

  .hielo-menu__check {
    display: inline-flex;
    align-items: center;
    grid-area: 1 / check;
    inline-size: 1em;
    margin-inline-end: var(--hielo-space-3);
  }

  .hielo-menu__lead,
  .hielo-menu__swatch {
    display: inline-flex;
    inline-size: 1em;
    block-size: 1em;
  }

  .hielo-menu__lead {
    grid-area: 1 / lead;
    margin-inline-end: var(--hielo-space-3);
  }

  .hielo-menu__swatch {
    box-sizing: border-box;
    border: 1px solid var(--hielo-color-border-control);
    border-radius: var(--hielo-radius-1);
    forced-color-adjust: none;
  }

  .hielo-menu__swatch--adaptive {
    background-color: var(--_hielo-swatch-light);
  }

  @supports (background-color: light-dark(black, white)) {
    .hielo-menu__swatch--adaptive {
      background-color: light-dark(var(--_hielo-swatch-light), var(--_hielo-swatch-dark));
    }
  }

  @media (forced-colors: active) {
    .hielo-menu__swatch {
      border-color: CanvasText;
    }

    /* A trigger's swatch sits on the button face, not the popup's canvas. */
    .hielo-menu__swatch:not(.hielo-menu__lead) {
      border-color: ButtonText;
    }
  }

  .hielo-menu__item--checkable > .hielo-menu__text,
  .hielo-menu__item--decorated > .hielo-menu__text,
  .hielo-menu__label {
    grid-area: 1 / text;
  }

  /* A label that does not fit breaks anywhere rather than run under the shortcut. */
  .hielo-menu__item--decorated .hielo-menu__text {
    overflow-wrap: anywhere;
  }

  /* The shortcut takes at most 40% of what the check and lead leave, and wraps within it. */
  .hielo-menu__label {
    display: grid;
    grid-template-columns: minmax(0, 1fr) fit-content(40%);
    align-items: center;
  }

  .hielo-menu__shortcut {
    margin-inline-start: var(--hielo-space-5);
    color: var(--hielo-color-text-secondary);
    overflow-wrap: anywhere;
    /* The hint's own text direction, while its box follows the menu's. */
    unicode-bidi: plaintext;
  }

  .hielo-menu__item--checkable > .hielo-menu__secondary,
  .hielo-menu__item--decorated > .hielo-menu__secondary {
    grid-area: 2 / text;
  }

  .hielo-menu__item:any-link {
    color: inherit;
    text-decoration: none;
  }

  .hielo-menu__item:hover,
  .hielo-menu__item:focus {
    background: var(--hielo-color-surface-hover);
  }

  .hielo-menu__item:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: calc(-1 * var(--hielo-focus-ring-width));
  }

  .hielo-menu__item[aria-disabled='true'] {
    color: var(--hielo-color-text-secondary);
    cursor: default;
  }

  .hielo-menu__secondary {
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }
</style>
