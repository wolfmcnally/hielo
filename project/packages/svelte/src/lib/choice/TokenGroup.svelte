<!--
  Removable tokens, such as the options a Multiselect has chosen. Dismissal is a request: the
  caller removes the token from `items`, and focus moves to a neighbouring token.
-->
<script lang="ts" module>
  import type { TokenItem } from '../tokens/Token.svelte';

  /** The props of `TokenGroup`. */
  export interface TokenGroupProps<T extends TokenItem> {
    items: readonly T[];
    /** The list's accessible name. */
    label: string;
    /** How tokens are arranged. */
    alignment?: 'horizontal' | 'vertical' | undefined;
    /** Adds space around both the tokens and the show-more toggle. Off by default. */
    outerPadding?: boolean | undefined;
    /** How many tokens show before the show-more toggle; all when not given. */
    limit?: number | undefined;
    disabled?: boolean | undefined;
    /** Keeps dismiss buttons focusable for reading and prevents removal. */
    readonly?: boolean | undefined;
    /** Where focus goes when the last token is removed. */
    returnFocus?: (() => HTMLElement | undefined) | undefined;
    ondismiss: (id: string) => void;
    class?: string | undefined;
  }
</script>

<script lang="ts" generics="T extends TokenItem">
  import '../layout/layout.css';

  import { join } from '../layout/classes.js';
  import TokenList from '../tokens/TokenList.svelte';

  let { outerPadding = false, class: className, ...props }: TokenGroupProps<T> = $props();
</script>

<TokenList
  {...props}
  class={outerPadding ? join(['hielo-box--padding-2', className]) : className}
/>
