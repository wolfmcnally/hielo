<!--
  An action menu with an optional separate primary action. The popup follows the trigger in the
  DOM and opens in the top layer through the popover attribute.
-->
<script lang="ts">
  import MenuCore, { type MenuProps } from './MenuCore.svelte';

  const props: MenuProps = $props();

  let core = $state<MenuCore>();

  /**
   * Opens the menu and focuses its search field or first item. With `anchor`, the menu is
   * placed against that element instead of its trigger, such as the item a context-menu key or
   * right click acted on. Supply the invoking control as the second argument to restore focus
   * there when this opening closes on Escape or item activation.
   */
  export function openMenu(anchor?: HTMLElement, restoreFocus?: HTMLElement): void {
    core?.openMenu(anchor, restoreFocus);
  }
</script>

<MenuCore bind:this={core} {...props} />
