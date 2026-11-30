<!--
  A row of action menus: the WAI-ARIA menubar pattern, for an application's commands (File, Edit,
  View). It is not a site's top navigation. The bar is one tab stop; Left and Right Arrow move
  along it in the reading direction, also from inside an open menu, which then opens the
  adjacent one. While a menu is open, the mouse moving onto another bar item opens that one.
-->
<script lang="ts" module>
  import type { MenuGroup, MenuItem } from './menu.js';

  /** One menu of a Menubar. */
  export interface MenubarMenu {
    id: string;
    text: string;
    items: readonly (MenuItem | MenuGroup)[];
  }
</script>

<script lang="ts">
  import { createRovingFocus } from '../a11y/roving-focus.js';
  import MenuCore from './MenuCore.svelte';

  let {
    ariaLabel,
    menus,
    onItemClick,
    onItemFollow,
    class: className,
  }: {
    ariaLabel: string;
    menus: readonly MenubarMenu[];
    /** An item ran: its id and the id of the menu holding it. */
    onItemClick: (itemId: string, menuId: string) => void;
    onItemFollow?: ((item: MenuItem, event: MouseEvent, menuId: string) => void) | undefined;
    class?: string | undefined;
  } = $props();

  const selector = ':scope > .hielo-menu > [role="menuitem"]';
  const roving = createRovingFocus({
    selector,
    orientation: 'horizontal',
    typeahead: true,
    followTextDirection: true,
  });
  const cores: MenuCore[] = $state([]);
  let bar = $state<HTMLElement>();

  // Opens a menu from another one; its menubar item becomes the bar's tab stop, while focus
  // goes to the menu's first item.
  function openFrom(index: number) {
    cores[index]?.openMenu();
    bar?.querySelectorAll(selector).forEach((item, i) => {
      item.setAttribute('tabindex', i === index ? '0' : '-1');
    });
  }

  // The menu on the pressed side, as the bar lays them out: in right-to-left text, Left is the
  // next menu. The bar's direction is read on each press, as its own arrows read it.
  function step(index: number, key: 'ArrowLeft' | 'ArrowRight') {
    const rtl = bar !== undefined && getComputedStyle(bar).direction === 'rtl';
    const direction = (key === 'ArrowRight') !== rtl ? 1 : -1;
    openFrom((index + direction + menus.length) % menus.length);
  }

  // Switches only from another open menu, and never while the user is typing in it.
  function hover(index: number) {
    if (cores.some((core, i) => i !== index && core?.isOpenIdle())) {
      openFrom(index);
    }
  }
</script>

<div
  bind:this={bar}
  {@attach roving.attach}
  class={['hielo-menubar', className]}
  role="menubar"
  aria-label={ariaLabel}
>
  {#each menus as menu, index (menu.id)}
    <MenuCore
      bind:this={cores[index]}
      inBar={index === 0 ? 'first' : 'other'}
      label={menu.text}
      items={menu.items}
      onItemClick={(itemId) => onItemClick(itemId, menu.id)}
      onItemFollow={(item, event) => onItemFollow?.(item, event, menu.id)}
      onstep={(key) => step(index, key)}
      onhover={() => hover(index)}
    />
  {/each}
</div>

<style>
  .hielo-menubar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-1);
  }
</style>
