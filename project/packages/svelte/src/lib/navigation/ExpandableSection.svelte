<!--
  A section whose content the user shows and hides: the WAI-ARIA disclosure pattern. The header
  is a button inside a heading; the content stays in the page while hidden, so its state survives.
  An optional counter follows the button inside the heading. Info, secondary content, description
  and actions sit outside the heading. The button uses the header text as its name by default,
  and the other controls work without toggling the section.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';

  import Header, { type HeadingLevel } from '../layout/Header.svelte';
  import Icon from '../primitives/Icon.svelte';

  let {
    header,
    ariaLabel,
    expanded = $bindable(false),
    level = 3,
    headerCounter,
    headerInfo,
    headerSecondaryContent,
    headerDescription,
    headerActions,
    children,
    class: className,
  }: {
    /** The header's text. */
    header: string;
    /** Overrides the disclosure button's accessible name. Defaults to the header text. */
    ariaLabel?: string | undefined;
    expanded?: boolean | undefined;
    /** The header's heading level in the page outline; 3 by default. */
    level?: HeadingLevel | undefined;
    /** A text count after the button, inside the heading. */
    headerCounter?: Snippet | undefined;
    /** An info link or control beside the heading. */
    headerInfo?: Snippet | undefined;
    /** Supplemental content beside the heading, after the info region. */
    headerSecondaryContent?: Snippet | undefined;
    /**
     * Text or phrasing content beneath the heading, outside the button; the button's accessible
     * description.
     */
    headerDescription?: Snippet | undefined;
    /** Controls beside the heading, outside the button. */
    headerActions?: Snippet | undefined;
    children: Snippet;
    class?: string | undefined;
  } = $props();

  const id = $props.id();
</script>

{#snippet trigger()}
  <button
    type="button"
    class="hielo-expandable__trigger"
    aria-label={ariaLabel}
    aria-expanded={expanded}
    aria-controls="{id}-content"
    aria-describedby={headerDescription ? `${id}-description` : undefined}
    onclick={() => (expanded = !expanded)}
  >
    <Icon name="chevron-down" class="hielo-expandable__icon" />
    {header}
  </button>
{/snippet}

{#snippet description()}<span id="{id}-description">{@render headerDescription?.()}</span>{/snippet}

<div class={['hielo-expandable', className]}>
  {#if headerCounter || headerInfo || headerSecondaryContent || headerDescription || headerActions}
    <Header
      {level}
      fontSize={2}
      counter={headerCounter}
      info={headerInfo}
      secondaryContent={headerSecondaryContent}
      description={headerDescription && description}
      actions={headerActions}
      children={trigger}
    />
  {:else}
    <svelte:element this={`h${level}`} class="hielo-expandable__heading">
      {@render trigger()}
    </svelte:element>
  {/if}
  <div id="{id}-content" class="hielo-expandable__content" hidden={!expanded}>
    {@render children()}
  </div>
</div>

<style>
  .hielo-expandable {
    font-family: var(--hielo-font-family);
    color: var(--hielo-color-text);
  }

  .hielo-expandable__heading {
    margin: 0;
    font-size: var(--hielo-font-size-2);
  }

  .hielo-expandable__trigger {
    display: inline-flex;
    align-items: center;
    gap: var(--hielo-space-2);
    min-height: var(--hielo-target-min);
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-weight: var(--hielo-font-weight-strong);
    cursor: pointer;
  }

  .hielo-expandable__trigger:focus-visible {
    outline: var(--hielo-focus-ring-width) solid var(--hielo-color-focus-ring);
    outline-offset: 2px;
  }

  .hielo-expandable__trigger[aria-expanded='false'] :global(.hielo-expandable__icon) {
    transform: rotate(-90deg);
  }

  .hielo-expandable__trigger[aria-expanded='false']:dir(rtl) :global(.hielo-expandable__icon) {
    transform: rotate(90deg);
  }

  .hielo-expandable__content {
    padding-block: var(--hielo-space-2);
  }
</style>
