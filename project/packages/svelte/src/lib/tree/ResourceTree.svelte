<!--
  A dedicated tree over a collection controller (brief section 11, ADR-006): the WAI-ARIA tree
  view pattern with levels, positions and expanded states, focus distinct from selection,
  arrow, Home, End and typeahead navigation, lazy children with loading, failure and "show
  more" items, per-item actions, inline rename, rearranging and announcements. It shares the
  controller contract with `ResourceTable`, so one consumer-owned controller can drive both.
  The tree itself is `TreeBody`; this adds the Move dialog that `rearrange`'s Move… opens.
-->
<script lang="ts" generics="T">
  import MoveDialog from './MoveDialog.svelte';
  import TreeBody from './TreeBody.svelte';
  import type { ResourceId } from '@wolfmcnally/hielo-core';
  import type { MoveRequest, ResourceTreeProps } from './TreeBody.svelte';

  let props: ResourceTreeProps<T> = $props();
  let request = $state<MoveRequest<T>>();
  let open = $state(false);
  let body = $state<{ startCreate(parent?: ResourceId | null): boolean }>();

  /**
   * Shows a name field for a new child of `parent` (`null`: the root; omitted: the active item,
   * or the root when there is none) and focuses it; Enter calls `create.submit`. `false` when
   * it cannot open: no `create`, a parent not shown or unavailable, a top level not shown or past
   * its first page, or another name being saved.
   */
  export function startCreate(parent?: ResourceId | null): boolean {
    return body?.startCreate(parent) ?? false;
  }
</script>

<TreeBody
  bind:this={body}
  {...props}
  onMoveRequest={(next) => {
    request = next;
    open = true;
  }}
/>
{#if props.rearrange !== undefined && request !== undefined}
  <MoveDialog
    bind:open
    records={request.records()}
    ids={request.ids}
    itemLabel={props.itemLabel}
    isDestination={props.rearrange.isDestination}
    canMove={props.rearrange.canMove}
    onMove={(ids, target) => {
      open = false;
      request?.commit(ids, target);
    }}
    returnFocus={() => request?.returnFocus()}
  />
{/if}
