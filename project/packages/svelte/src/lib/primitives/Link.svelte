<!--
  A native link in Hielo's link style, with every attribute the application sets on the `a`. An
  `external` link shows a decorative glyph and carries a description from the locale: "Opens in a
  new tab" when it opens one (by default, unless the caller sets `target` or `download`), else
  "External link". The caller may override the description, which follows their own descriptions.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  export type LinkProps = Omit<HTMLAnchorAttributes, 'children' | 'class'> & {
    /** Marks a link to another site: a new tab by default, described as such. */
    external?: boolean | undefined;
    /** Optional custom description of an external link’s destination or behavior. */
    externalDescription?: string | undefined;
    /** Navigation links show their underline on interaction. */
    variant?: 'default' | 'navigation' | undefined;
    class?: string | undefined;
    /** The link's text. */
    children: Snippet;
  };
</script>

<script lang="ts">
  import '../layout/layout.css';

  import { useHieloLocale } from '../locale/context.svelte.js';
  import Icon from './Icon.svelte';

  let {
    external = false,
    externalDescription,
    variant = 'default',
    target,
    download,
    'aria-describedby': describedBy,
    class: className,
    children,
    ...rest
  }: LinkProps = $props();

  const id = $props.id();
  const locale = useHieloLocale();
  // A download stays in its tab, so an external one gets no new-tab default.
  const opened = $derived(target ?? (external && download == null ? '_blank' : undefined));
  // Target keywords are case-insensitive.
  const newTab = $derived(opened?.toLowerCase() === '_blank');
  // The component's own reference comes after any the caller supplied.
  const descriptions = $derived(
    [describedBy, external ? `${id}-external` : undefined].filter(Boolean).join(' ') || undefined,
  );
</script>

<a
  {...rest}
  {download}
  target={opened}
  aria-describedby={descriptions}
  class={['hielo-link', variant === 'navigation' && 'hielo-link--navigation', className]}
>
  {@render children()}{#if external}<Icon
      name="external"
      size="small"
      class="hielo-link__external"
    /><span id="{id}-external" hidden>
      {externalDescription?.trim() ||
        (newTab ? locale.messages.links.newTab : locale.messages.links.external)}
    </span>{/if}
</a>
