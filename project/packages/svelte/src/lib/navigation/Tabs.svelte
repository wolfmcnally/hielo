<!--
  Tabs: the WAI-ARIA tabs pattern, with automatic activation by default. The tab list is one tab
  stop; Left and Right Arrow, Home and End move between the enabled tabs.
  Every tab has its panel; only the active one is shown and renders its content. When every tab
  is disabled, none is active and roving focus leaves the first as the tab stop. Optional actions
  sit at the end of the tab list's row, outside the tab list; when both no longer fit side by side,
  the actions wrap beneath the tabs, still at the row's end.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  export interface TabItem {
    id: string;
    label: string;
    content: Snippet;
    disabled?: boolean | undefined;
  }
</script>

<script lang="ts">
  import { createRovingFocus } from '../a11y/roving-focus.js';
  import '../primitives/no-select.css';

  let {
    tabs,
    activeTabId = $bindable(),
    keyboardActivationMode = 'automatic',
    ariaLabel,
    actions,
    panelPadding = 'normal',
    fitHeight = false,
    class: className,
  }: {
    tabs: readonly TabItem[];
    /** The shown tab; the first enabled tab when unset or not an enabled tab. */
    activeTabId?: string | undefined;
    keyboardActivationMode?: 'automatic' | 'manual' | undefined;
    ariaLabel: string;
    /** Controls shown at the end of the tab list's row, outside the tab list. */
    actions?: Snippet | undefined;
    /** Use 'none' when panel content supplies its own block spacing. */
    panelPadding?: 'normal' | 'none' | undefined;
    /** Fit a host with a definite block size and room for the wrapped header and panel. */
    fitHeight?: boolean | undefined;
    class?: string | undefined;
  } = $props();

  const id = $props.id();
  const roving = createRovingFocus({
    selector: '[role="tab"]',
    orientation: 'horizontal',
    skipDisabled: true,
    followTextDirection: true,
  });

  const active = $derived(
    tabs.find((tab) => tab.id === activeTabId && !tab.disabled) ??
      tabs.find((tab) => !tab.disabled),
  );

  let focusedTabId = $state<string | undefined>();
  const tabStop = $derived(
    (keyboardActivationMode === 'manual'
      ? tabs.find((tab) => tab.id === focusedTabId && !tab.disabled)
      : undefined) ?? active,
  );

  function focusTab(tab: TabItem) {
    if (keyboardActivationMode !== 'manual') {
      show(tab);
    } else if (!tab.disabled) {
      focusedTabId = tab.id;
    }
  }

  function leaveTabList(event: FocusEvent & { currentTarget: HTMLElement }) {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
      focusedTabId = undefined;
    }
  }

  function show(tab: TabItem) {
    if (!tab.disabled) {
      activeTabId = tab.id;
    }
  }
</script>

{#snippet header()}
  <div
    {@attach roving.attach}
    class="hielo-tabs__list"
    role="tablist"
    aria-label={ariaLabel}
    onfocusout={leaveTabList}
  >
    {#each tabs as tab, i (tab.id)}
      <button
        type="button"
        role="tab"
        id="{id}-tab-{i}"
        class="hielo-tabs__tab hielo-no-select"
        tabindex={tab === tabStop ? 0 : -1}
        aria-selected={tab === active}
        aria-controls="{id}-panel-{i}"
        aria-disabled={tab.disabled ? 'true' : undefined}
        onfocus={() => focusTab(tab)}
        onmousedown={(event) => {
          // A click never moves focus, or the tab stop, to a disabled tab.
          if (tab.disabled) event.preventDefault();
        }}
        onclick={() => show(tab)}
      >
        {tab.label}
      </button>
    {/each}
  </div>
  {#if actions}<div class="hielo-tabs__actions">{@render actions()}</div>{/if}
{/snippet}

<div
  class={[
    'hielo-tabs',
    actions && 'hielo-tabs--actions',
    fitHeight && 'hielo-tabs--fit-height',
    className,
  ]}
>
  {#if fitHeight}
    <div class="hielo-tabs__header">{@render header()}</div>
  {:else}
    {@render header()}
  {/if}
  {#each tabs as tab, i (tab.id)}
    <div
      id="{id}-panel-{i}"
      class="hielo-tabs__panel"
      class:hielo-tabs__panel--unpadded={panelPadding === 'none'}
      role="tabpanel"
      tabindex="0"
      aria-labelledby="{id}-tab-{i}"
      hidden={tab !== active}
    >
      {#if tab === active}{@render tab.content()}{/if}
    </div>
  {/each}
</div>

<style>
  .hielo-tabs {
    font-family: var(--hielo-font-family);
    font-size: var(--hielo-font-size-2);
    color: var(--hielo-color-text);
  }

  .hielo-tabs--actions,
  .hielo-tabs--actions > .hielo-tabs__header {
    display: flex;
    flex-wrap: wrap;
  }

  .hielo-tabs--actions > .hielo-tabs__list,
  .hielo-tabs--actions > .hielo-tabs__header > .hielo-tabs__list {
    flex: 1 1 auto;
  }

  .hielo-tabs__list,
  .hielo-tabs__actions {
    border-block-end: 1px solid var(--hielo-color-border);
  }

  .hielo-tabs__list {
    display: flex;
    flex-wrap: wrap;
    gap: var(--hielo-space-1);
  }

  .hielo-tabs__actions {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    margin-inline-start: auto;
    gap: var(--hielo-space-2);
    padding-inline-start: var(--hielo-space-2);
  }

  .hielo-tabs--actions > .hielo-tabs__panel {
    flex-basis: 100%;
    min-inline-size: 0;
  }

  .hielo-tabs--fit-height {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    box-sizing: border-box;
    block-size: 100%;
    min-block-size: 0;
  }

  .hielo-tabs__header {
    flex: none;
  }

  .hielo-tabs--fit-height > .hielo-tabs__panel:not([hidden]) {
    flex: 1;
    min-block-size: 0;
    min-inline-size: 0;
    overflow: auto;
  }

  .hielo-tabs__tab {
    min-height: max(32px, var(--hielo-target-min));
    padding: var(--hielo-space-2) var(--hielo-space-3);
    border: 0;
    border-block-end: 3px solid transparent;
    background: none;
    color: var(--hielo-color-text-secondary);
    font: inherit;
    font-weight: var(--hielo-font-weight-strong);
    cursor: pointer;
  }

  .hielo-tabs__tab[aria-selected='true'] {
    border-block-end-color: var(--hielo-color-accent);
    color: var(--hielo-color-text);
  }

  .hielo-tabs__tab[aria-disabled='true'] {
    cursor: not-allowed;
    opacity: 0.6;
  }

  .hielo-tabs__tab:focus-visible,
  .hielo-tabs__panel:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: -2px;
  }

  .hielo-tabs__panel {
    padding-block: var(--hielo-space-3);
  }

  .hielo-tabs__panel--unpadded {
    padding-block: 0;
  }
</style>
