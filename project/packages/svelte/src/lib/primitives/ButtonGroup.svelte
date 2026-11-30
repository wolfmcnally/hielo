<!--
  A toolbar of icon actions, file pickers, toggles, menus and authored controls, optionally grouped.
  Icon actions, file pickers and toggles have tooltip descriptions. Toggle items use caller-owned
  pressed state. Toolbar buttons share one tab stop and arrow navigation.
-->
<script lang="ts" module>
  import type { ComponentProps, Snippet } from 'svelte';
  import Menu from './Menu.svelte';

  interface ButtonGroupItemBase {
    id: string;
    /** The button's accessible name. */
    text: string;
    disabled?: boolean | undefined;
    /** Why the action is unavailable, shown in its tooltip. */
    disabledReason?: string | undefined;
  }

  type IconItem = ButtonGroupItemBase & {
    /** The name of the button's icon. */
    icon: string;
    /** A shortcut hint shown in the tooltip, such as "Ctrl+C"; the application binds the key. */
    shortcut?: string | undefined;
  } & (
      | { menu?: undefined; filePicker?: undefined; pressed?: undefined; pressedIcon?: undefined }
      | {
          filePicker: {
            accept?: string | undefined;
            multiple?: boolean | undefined;
            /** Receives the files from a successful pick. Canceling does not call it. */
            onpick: (files: File[]) => void;
          };
          menu?: undefined;
          pressed?: undefined;
          pressedIcon?: undefined;
        }
      | {
          /** The dropdown's entries and callbacks, as on Menu. */
          menu: Pick<
            Extract<ComponentProps<typeof Menu>, { items: unknown }>,
            'items' | 'onItemClick' | 'onItemFollow'
          >;
          filePicker?: undefined;
          pressed?: undefined;
          pressedIcon?: undefined;
          shortcut?: undefined;
        }
      | {
          menu?: undefined;
          filePicker?: undefined;
          /** The current toggle state, supplied by the caller. */
          pressed: boolean;
          /** The icon shown while pressed. Defaults to `icon`. */
          pressedIcon?: string | undefined;
        }
    );

  type ButtonGroupAction =
    | IconItem
    | {
        id: string;
        /** Renders one named toolbar button and any associated feedback. */
        control: Snippet;
      };

  /** A toolbar action or a named subgroup of actions. Give each ID a stable, unique value. */
  export type ButtonGroupItem =
    | ButtonGroupAction
    | {
        id: string;
        /** A visible name for this subgroup. Each action supplies its own accessible name. */
        label: string;
        items: readonly ButtonGroupAction[];
      };
</script>

<script lang="ts">
  import Button from './Button.svelte';
  import Icon from './Icon.svelte';
  import NavigableGroup from './NavigableGroup.svelte';
  import ToggleButton from './ToggleButton.svelte';
  import Tooltip from './Tooltip.svelte';

  let {
    ariaLabel,
    items,
    onItemClick,
    class: className,
  }: {
    ariaLabel: string;
    items: readonly ButtonGroupItem[];
    /** Runs an action or requests a toggle's next pressed state. */
    onItemClick: (id: string, pressed?: boolean) => void;
    class?: string | undefined;
  } = $props();

  const fileInputPrefix = $props.id();

  function pick(input: HTMLInputElement, onpick: (files: File[]) => void) {
    const files = [...(input.files ?? [])];
    // The toolbar owns no file selection. Clear the input so the same file can be picked again.
    input.value = '';
    if (files.length > 0) {
      onpick(files);
    }
  }
</script>

{#snippet action(item: ButtonGroupAction)}
  {#if 'control' in item || item.menu !== undefined}
    <div
      class="hielo-button-group__action"
      class:hielo-button-group__menu={!('control' in item)}
      data-item-id={item.id}
    >
      {#if 'control' in item}
        {@render item.control()}
      {:else}
        <Menu
          label={item.text}
          icon={item.icon}
          items={item.menu.items}
          onItemClick={item.menu.onItemClick}
          onItemFollow={item.menu.onItemFollow}
          disabled={item.disabled}
          disabledReason={item.disabledReason}
        />
      {/if}
    </div>
  {:else}
    {@const fileInputId = `${fileInputPrefix}-file-${encodeURIComponent(JSON.stringify(item.id))}`}
    {#if item.filePicker}
      {@const filePicker = item.filePicker}
      <input
        type="file"
        hidden
        accept={filePicker.accept}
        multiple={filePicker.multiple}
        disabled={item.disabled}
        id={fileInputId}
        onchange={(event) => pick(event.currentTarget, filePicker.onpick)}
      />
    {/if}
    <!-- The reason shows in the group's tooltip, so the button is unavailable without its own. -->
    <Tooltip>
      {#snippet content()}
        <span class="hielo-button-group__text">{item.text}</span>
        {#if item.disabled && item.disabledReason}
          <span class="hielo-button-group__secondary">{item.disabledReason}</span>
        {:else if item.shortcut}
          <kbd class="hielo-button-group__shortcut">{item.shortcut}</kbd>
        {/if}
      {/snippet}
      {#snippet children(trigger)}
        {#if typeof item.pressed === 'boolean'}
          <ToggleButton
            {...trigger}
            bind:pressed={() => item.pressed ?? false, (next) => onItemClick(item.id, next)}
            variant="icon"
            ariaLabel={item.text}
            aria-disabled={item.disabled ? 'true' : undefined}
            data-item-id={item.id}
          >
            {#snippet icon()}<Icon name={item.icon} />{/snippet}
            {#snippet pressedIcon()}<Icon name={item.pressedIcon ?? item.icon} />{/snippet}
          </ToggleButton>
        {:else}
          <Button
            {...trigger}
            variant="icon"
            ariaLabel={item.text}
            aria-disabled={item.disabled ? 'true' : undefined}
            data-item-id={item.id}
            onclick={(event) => {
              if (item.filePicker) {
                // Some browsers don't focus buttons on pointer activation. Focus before opening
                // the picker so the browser returns to the same roving tab stop on pick or cancel.
                const button = event.currentTarget;
                button.focus({ preventScroll: true });
                const root = button.getRootNode();
                if (root instanceof Document || root instanceof ShadowRoot) {
                  const input = root.getElementById(fileInputId);
                  if (input instanceof HTMLInputElement) {
                    // Not showPicker(): Safari accepts that call on a file input and opens nothing.
                    input.click();
                  }
                }
              } else {
                onItemClick(item.id);
              }
            }}
          >
            {#snippet icon()}<Icon name={item.icon} />{/snippet}
          </Button>
        {/if}
      {/snippet}
    </Tooltip>
  {/if}
{/snippet}

<NavigableGroup
  {ariaLabel}
  getItemKey={(node) =>
    (node.closest<HTMLElement>('.hielo-button-group__action') ?? node).dataset.itemId}
  class={['hielo-button-group', className].filter(Boolean).join(' ')}
>
  {#each items as item (item.id)}
    {#if 'items' in item}
      {#if item.items.length > 0}
        <div class="hielo-button-group__subgroup" role="group" aria-label={item.label}>
          <span class="hielo-button-group__label" aria-hidden="true">{item.label}</span>
          {#each item.items as member (member.id)}
            {@render action(member)}
          {/each}
        </div>
      {/if}
    {:else}
      {@render action(item)}
    {/if}
  {/each}
</NavigableGroup>

<style>
  .hielo-button-group__menu {
    display: contents;
  }

  .hielo-button-group__subgroup {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--hielo-space-2);
    max-inline-size: 100%;
  }

  .hielo-button-group__label {
    overflow-wrap: anywhere;
    color: var(--hielo-color-text-secondary);
    font-size: var(--hielo-font-size-1);
  }

  .hielo-button-group__secondary {
    display: block;
    color: var(--hielo-color-text-secondary);
  }

  .hielo-button-group__shortcut {
    margin-inline-start: var(--hielo-space-3);
    color: var(--hielo-color-text-secondary);
    font-family: inherit;
  }
</style>
