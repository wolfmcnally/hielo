<!--
  A person's or agent's picture, initials, or a generic person glyph, in a circle the height of a
  control; the initials or the glyph stand in until a picture loads. Like Icon, it is an image with
  a name when it has an `ariaLabel` and decorative otherwise (beside the visible name), never both.
-->
<script lang="ts" module>
  import type { HTMLAttributes, HTMLImgAttributes } from 'svelte/elements';

  // Avatar owns its role, name and visibility; `ariaLabel` sets the name.
  type Owned = 'children' | 'class' | 'role' | 'aria-label' | 'aria-labelledby' | 'aria-hidden';

  type ImageOptions = Pick<
    HTMLImgAttributes,
    'srcset' | 'sizes' | 'crossorigin' | 'referrerpolicy' | 'loading'
  >;

  export type AvatarProps = Omit<HTMLAttributes<HTMLSpanElement>, Owned | keyof ImageOptions> &
    ImageOptions & {
      /** The picture's address when the browser does not select a candidate from `srcset`. */
      src?: string | undefined;
      /** Up to two characters are shown, whole; without them, the person glyph. */
      initials?: string | undefined;
      /** The image's accessible name; without one (or with only spaces) it is decorative. */
      ariaLabel?: string | undefined;
      class?: string | undefined;
    };

  const segmenter = new Intl.Segmenter();
</script>

<script lang="ts">
  import '../layout/layout.css';

  import Icon from './Icon.svelte';

  let {
    src,
    srcset,
    sizes,
    crossorigin,
    referrerpolicy,
    loading,
    initials,
    ariaLabel,
    class: className,
    ...rest
  }: AvatarProps = $props();

  // Two user-perceived characters, so a combining mark or an astral letter is never split.
  const shown = $derived(
    Array.from(segmenter.segment(initials?.trim() ?? ''), (part) => part.segment)
      .slice(0, 2)
      .join('') || undefined,
  );
  const label = $derived(ariaLabel?.trim() || undefined);
  const picture = $derived(src?.trim() || undefined);
  const candidates = $derived(srcset?.trim() || undefined);
  // Each change to source selection or request policy gets its own native image element.
  const request = $derived({ picture, candidates, sizes, crossorigin, referrerpolicy });
  let settled = $state.raw<{ request: typeof request; loaded: boolean } | undefined>();
  const loaded = $derived(settled?.request === request && settled.loaded);
  const failed = $derived(settled?.request === request && !settled.loaded);

  function observe(attempt: typeof request) {
    return (image: HTMLImageElement) => {
      function settle(loaded: boolean): void {
        if (request === attempt) settled = { request: attempt, loaded };
      }

      const load = () => settle(true);
      const error = () => settle(false);
      image.addEventListener('load', load);
      image.addEventListener('error', error);
      // The browser can finish the request before hydration attaches the listeners.
      if (image.complete) settle(image.naturalWidth > 0);

      return () => {
        image.removeEventListener('load', load);
        image.removeEventListener('error', error);
      };
    };
  }
</script>

<span
  {...rest}
  class={['hielo-avatar', className]}
  role={label === undefined ? undefined : 'img'}
  aria-label={label}
  aria-hidden={label === undefined ? 'true' : undefined}
>
  {#if !loaded}{#if shown}{shown}{:else}<Icon name="user" />{/if}{/if}{#key request}
    {#if (request.picture !== undefined || request.candidates !== undefined) && !failed}<img
        class="hielo-avatar__image"
        class:hielo-avatar__image--pending={!loaded}
        {crossorigin}
        {referrerpolicy}
        {loading}
        {sizes}
        srcset={request.candidates}
        src={request.picture}
        alt=""
        aria-hidden="true"
        {@attach observe(request)}
      />{/if}
  {/key}
</span>
