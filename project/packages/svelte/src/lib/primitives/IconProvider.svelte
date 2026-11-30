<!--
  Supplies glyphs to the icons inside it, by name, without a wrapper element. A name it does not
  define comes from the enclosing provider, and outside every provider from Hielo's own glyphs,
  so a partial set replaces only what it names. Assigning a new set redraws the icons inside.
-->
<script lang="ts" module>
  import type { Snippet } from 'svelte';

  import type { IconSet } from './icon-glyphs.js';

  export interface IconProviderProps {
    /** Glyphs by case-sensitive name. */
    glyphs: IconSet;
    children: Snippet;
  }
</script>

<script lang="ts">
  import { provideIconResolver, useIconResolver } from './icon-context.js';
  import { glyphIn } from './icon-glyphs.js';

  let { glyphs, children }: IconProviderProps = $props();

  const parent = useIconResolver();
  // Reads the current `glyphs` on each lookup, so an icon's derived drawing follows a new set.
  provideIconResolver((name) => glyphIn(glyphs, name) ?? parent(name));
</script>

{@render children()}
