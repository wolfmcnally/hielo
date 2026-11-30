# Reference Adapters

Two adapters in the playground show how a file-like hierarchy becomes Hielo records. They are examples to copy and adapt, not part of the packages: Hielo's resource model makes no storage assumptions (brief section 12).

## A local directory

`directoryRecords(entries)` turns a directory listing (`path`, `kind`, `size`, `modified`) into complete local records. Each entry gets an id, `node:<n>`, that does not depend on its path, and names its parent by that id. Renaming changes only the record's name and moving changes only its parent, so selection, expansion and focus keep the id, for the resource and everything under it, for as long as the application keeps these records. The ids come from the listing's order, so a listing ingested afresh gets new ones; a real adapter would use the file system's own stable identity where it has one. The file browser keeps names unique among siblings: a rename or a move that would repeat one is refused.

The data is complete: search keeps the ancestors of every match as context, sorting happens within siblings, and root pages hold whole branches (ADR-002). Expansion only defers display; the cabinet below shows lazy loading.

## A remote prefix listing

`createPrefixSource(keys)` is an in-memory cabinet listed the way an S3-style store lists it: one prefix at a time with the delimiter `/`, a page size and an opaque continuation cursor. The whole cabinet is never fetched.

- A common prefix becomes a synthetic `prefix:<key>` resource whose children are unknown until it is listed; an object becomes an `object:<key>` resource with no children. A folder-marker object (`object:plates/`, an object whose key ends in `/`) stays a distinct resource from the prefix it resembles (`prefix:plates/`); it is listed inside that prefix (ADR-005).
- The source declares no text search, filtering or sorting and only cursor pages, with no counts, so the views offer only what it can do (ADR-004): the file browser shows no search box for it.
- Identity is the object's canonical key. Renaming and moving are copy-and-delete, so the resource after the change is a new resource with a new id; the application deselects the old id and the views show the new one.
- Renaming or moving a prefix affects objects no one has loaded. The application says how many and asks for confirmation before it copies and deletes them, and a cancelled confirmation changes nothing.
- The whole copy is computed first: if any destination key already holds an object, the change is refused and the cabinet is left as it was. A folder marker is renamed and moved with its folder, never on its own.
- After a change the affected listings reload from their first page, because the change reorders them; focus moves to the resource under its new key once its listing shows it.

## Example

The two controllers the file browser shares between its views:

```ts
  const local = createResourceCollection<FileNode>({
    local: {
      records: () => files,
      access: fileAccess,
      columns: {
        name: { value: (value) => value.name },
        size: { value: (value) => value.size },
        modified: { value: (value) => value.modified },
      },
    },
    selection: { mode: 'multiple' },
    query: { initial: { page: { kind: 'offset', index: 1, size: 20 } } },
  });
```

```ts
  const cabinet = createPrefixSource(cabinetKeys, { latencyMs: 300 });
  const remote = createResourceCollection<CabinetEntry>({
    source: cabinet,
    selection: { mode: 'multiple' },
    query: { initial: { page: { kind: 'cursor', size: 4 } } },
    childPageSize: 5,
  });
```

The adapters are `project/apps/playground/src/files/directory-adapter.ts` and `project/apps/playground/src/files/prefix-source.ts`. The complete example is `project/apps/playground/src/files/FileBrowser.svelte`.
