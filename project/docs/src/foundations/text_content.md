# TextContent

A container that styles the native prose inside it: headings, paragraphs, lists, links, quotations and code. It never replaces or wraps an element.

<!-- hielo:component TextContent -->

<!-- hielo:graph begin one-hop TextContent -->
<figure class="cg-figure" data-cg="one-hop" data-cg-key="TextContent">
<div class="cg-viewport" aria-label="TextContent: the components it uses and the components that use it">
<svg class="cg-svg cg-wide" viewBox="0 0 736 122" width="736" height="122" role="group" aria-label="TextContent: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TextContent-wide" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="133">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="TextContent" data-users="" data-uses="" role="img" aria-label="This component: TextContent, public component, implemented"><rect class="cg-box" x="283" y="28" width="170" height="42" rx="10"/><circle class="cg-glyph" cx="295" cy="39" r="4"/><text class="cg-name" x="368" y="57"><tspan x="368">TextContent</tspan></text></g></g></svg>
<svg class="cg-svg cg-narrow" viewBox="0 0 272 142" width="272" height="142" role="group" aria-label="TextContent: the components it uses and the components that use it"><defs><marker id="cg-arrow-one-hop-TextContent-narrow" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs><text class="cg-heading" x="0" y="15">Used by: none</text><text class="cg-heading" x="0" y="153">Uses: none</text><g class="cg-edges"></g><g class="cg-nodes"><g class="cg-node cg-public cg-implemented cg-centre" data-name="TextContent" data-users="" data-uses="" role="img" aria-label="This component: TextContent, public component, implemented"><rect class="cg-box" x="90" y="28" width="92" height="62" rx="10"/><circle class="cg-glyph" cx="102" cy="39" r="4"/><text class="cg-name" x="136" y="57"><tspan x="136">Text</tspan><tspan x="136" dy="20">Content</tspan></text></g></g></svg>
</div>
<figcaption>TextContent, public and implemented, with the components it uses below it and those that use it above.</figcaption>
</figure>

- Used by: none.
- Uses: none.
<!-- hielo:graph end -->

Live example: the playground page `#/primitives/text-foundations` (start the playground with `./bin/pnpm run dev`).

## Import

```ts
import { TextContent, type TextContentProps } from '@wolfmcnally/hielo';
```

## Props

| Prop | Type | Meaning |
|---|---|---|
| `children` | snippet | The application's own prose elements. |
| `class` | `string` | A class added to the container. |

Every other attribute goes on the root `div`.

## Layout

Blocks are spaced by step 4 below each, headings by step 6 above; the first block's top margin and the last block's bottom margin are removed, so the parent spaces the container. Headings `h1` and `h2` take font-size step 3 and the rest step 2. Code has the hover surface behind it in a monospace face, and a `pre` wraps its long lines rather than scrolling, so none of it is out of keyboard reach.

TextContent styles only the elements without a `class`. An element with one belongs to a component or to the application and keeps its own styling, so a [List](list.md), a tree or any other widget inside is untouched. Every rule weighs nothing in the cascade, so any rule of the application's for an element inside wins.

## Example

Excerpts of the playground example, checked against it by the test suite. Prose with code, a link and a nested plain List:

```svelte
<TextContent>
  <h4>{copy('lifecycle', 'Lifecycle rules')}</h4>
  <p>{@render retentionSentence()}</p>
  <ul>
    <li>{copy('applies', 'Rules apply to new and existing readings.')}</li>
    <li>
      {#each copy('historySentence', 'See the {link} for changes.').split(/(\{link\})/) as part, index (index)}
        {#if part === '{link}'}
          <a href="#/primitives/text-foundations">{copy('history', 'rule history')}</a>
        {:else}{part}{/if}
      {/each}
    </li>
  </ul>
  <List plain size={3} data-testid="text-nested-list">
```

On the stylesheet path, inside `<div class="hielo-text-content">`:

```svelte
    <h4>{copy('lifecycle', 'Lifecycle rules')}</h4>
    <p>{@render retentionSentence()}</p>
```

The complete example is `project/apps/playground/src/primitives/TextFoundationsExample.svelte`.

## Without Svelte

Link `theme.css` and `layout.css` as [SpaceBetween](space_between.md#without-svelte) describes, then put the prose inside `<div class="hielo-text-content">`.

## Accessibility

- The elements are the application's own, so their semantics are exactly what it wrote: choose heading levels from the page's outline.
- Links inside take [Link](link.md)'s colours and focus ring.
