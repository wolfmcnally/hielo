<!-- What a view shows when it has nothing to show, with an optional way forward. -->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';
  import StateLayout from './StateLayout.svelte';

  let {
    icon,
    heading,
    headingLevel = 3,
    labelledByHeading = false,
    description,
    children,
    action,
    class: className,
  }: {
    /** A decorative glyph's name, looked up through the providers, then Hielo's set; above the heading. */
    icon?: string | undefined;
    heading: string;
    /** The heading's level in the host page's outline. */
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined;
    /** Marks the outer state element as a region named by its heading. */
    labelledByHeading?: boolean | undefined;
    description?: string | undefined;
    /** Explanatory content, such as a link or a list of next steps, after the description. */
    children?: Snippet | undefined;
    action?: Snippet | undefined;
    class?: string | undefined;
  } = $props();

  const id = $props.id();
  const headingId = $derived(labelledByHeading ? `${id}-heading` : undefined);
</script>

<StateLayout kind="empty" labelledBy={headingId} class={className}>
  {#if icon !== undefined}<Icon
      name={icon}
      size="large"
      class="hielo-state__icon"
    />{/if}<svelte:element this={`h${headingLevel}`} id={headingId} class="hielo-state__heading">
    {heading}
  </svelte:element>
  {#if description}<p class="hielo-state__description">{description}</p>{/if}
  {#if children}<div class="hielo-state__description">
      {@render children()}
    </div>{/if}{#if action}{@render action()}{/if}
</StateLayout>
