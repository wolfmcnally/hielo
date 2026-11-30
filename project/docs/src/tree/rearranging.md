# Rearranging

Give a `ResourceTree`, or a `hierarchical` `ResourceTable`, a `rearrange` option and people can move resources under another parent by dragging them, and, with `reorder`, change their order among their siblings. The same option adds a built-in **Move…** to each item's actions, and with `reorder` **Move up** and **Move down**, so everything a drag does can be done from the keyboard.

Live example: the playground page `#/files` (the local directory, in both views), and `#/scale/deep/tree` for dragging through a large virtualized tree.

## The option

| Field | Meaning |
|---|---|
| `isDestination(record)` | Whether a resource can hold children, and so receive others |
| `canMove(ids, target)` | Optional: `true`, or why the application refuses this move |
| `onMove(ids, target)` | Moves `ids` under `target` (`null`: the top level); may return a promise |
| `reorder.onReorder(id, placement)` | Optional: places `id` among its siblings, `placement` being `{ parent, before }` (`before: null`: last) |

Hielo checks the hierarchy (no move into the resource itself or its own descendants, and no move to where it already is), offers only destinations whose whole ancestry is loaded, and asks `canMove` for the application's own rules. The drag and the Move dialog use the same rules, checked when a target is offered and again when the move is made. The application performs the change in `onMove` or `onReorder` and updates its records; a returned promise's outcome is announced once, as "Moved notes into archive" or the failure's message.

## What moves

The item dragged (or, in a hierarchical table, acted on through its row actions) moves alone, unless it is selected: then the whole selection moves, in display order, without the descendants of a selected ancestor (they move with it). A tree's item menu moves its own item alone, and its selection menu moves the selection; see [Moving in ResourceTree](overview.md#moving). Moving and reordering act on what can be acted on now: a disabled resource, one still loading, or one with an action in progress cannot be picked up or moved, through dragging or the menu alike. Reordering is offered for one item at a time, and only where its siblings are all loaded and shown in the application's own order, so it is not offered while a sort, filter or search applies, while a parent's children are only partly loaded or reloading, or at the top level unless the whole result is one settled page.

## Dragging

- With a mouse or pen, press on an item (not on one of its controls) and move it. The item under the pointer is the target: drop in its middle to move inside it, or, with `reorder`, near its top or bottom edge to place the item before or after it. A refused target is marked and its reason announced, such as "Can't move into readme.md: Not a destination"; releasing there changes nothing.
- Near the top or bottom edge of a scrolling region, the region scrolls, faster nearer the edge, so a drag reaches items that were out of view, including unrendered ones in a virtualized tree.
- Escape, or releasing outside the tree, cancels.
- On touch, each item shows a grip where the pointer is coarse; drag by the grip. A touch anywhere else on an item scrolls the region as usual, and a long press opens the item's actions.

Every step is announced: picking up, each new target, a refusal, a cancel and the outcome. The floating label names what is being dragged (the item, or the number of selected items) and, over a refused target, why. Escape cancels at once, and the release that follows does not click the item under the pointer. After a move, focus follows the moved item when it is shown, and otherwise goes to the item now at its former place, scrolling a virtualized view to it; a move that settles later (a returned promise) does this when it settles, unless focus has gone somewhere else meanwhile.

## Example

The complete example is `project/apps/playground/src/files/FileBrowser.svelte`.

```ts
  const localRearrange: Rearrange<FileNode> = {
    isDestination: (record) => record.value.kind === 'directory',
    canMove: localCanMove,
    onMove: (ids, target) => moveLocal(ids, target),
    reorder: { onReorder: (id, placement) => reorderLocal(id, placement) },
  };
```

```svelte
<ResourceTree
  label={t('local-directory', 'Local directory')}
  collection={local}
  itemLabel={fileName}
  rename={localRename}
  rearrange={localRearrange}
```
