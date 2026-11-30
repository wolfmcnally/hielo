<!--
  ResourceTree inline create: the application starts a draft under a parent or the root,
  Hielo validates the name and calls back once, and the application runs its command, owns the
  new id and publishes the record. Commands can be held, published early, failed, or resolved
  with an id that is never listed; the controls that settle them never take focus.
-->
<script lang="ts">
  import type { ResourceId, ResourceRecord, ResourceSource } from '@wolfmcnally/hielo-core';
  import { ResourceTree, type ActionEvent, type TreeCreate } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';
  import { flushSync } from 'svelte';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  type Item = { name: string };
  type Creator = { startCreate(parent?: ResourceId | null): boolean };

  const itemLabel = (record: ResourceRecord<Item>) => record.value.name;
  const access = {
    searchable: (item: Item) => [item.name],
    property: (item: Item, key: string) => (key === 'name' ? item.name : undefined),
  };
  let log = $state<{ name: string; parent: string | null }[]>([]);
  let counter = 0;

  // A held command: settled by Publish (adds the record), Resolve (publishes if not yet, in
  // the same task, then resolves) or Fail.
  let hold = $state(false);
  let pending = $state<
    { publish: () => void; resolve: () => void; fail: () => void; published: boolean } | undefined
  >();
  function command(publish: () => ResourceId, idOf: () => ResourceId): Promise<ResourceId> {
    if (!hold) {
      return Promise.resolve(publish());
    }
    return new Promise<ResourceId>((resolve, reject) => {
      const held = {
        published: false,
        publish: () => {
          if (!held.published) {
            held.published = true;
            publish();
          }
        },
        resolve: () => {
          held.publish();
          pending = undefined;
          resolve(idOf());
        },
        fail: () => {
          pending = undefined;
          reject(new Error('The server refused the name'));
        },
      };
      pending = held;
    });
  }
  // A button that settles a held command without taking focus.
  const settle = (event: MouseEvent) => event.preventDefault();

  // The local tree. The application owns expansion, so it can collapse a branch or refuse to
  // open one.
  let records = $state<ResourceRecord<Item>[]>([
    { id: 'docs', value: { name: 'docs' } },
    { id: 'guide', parentId: 'docs', value: { name: 'guide' } },
    { id: 'src', value: { name: 'src' } },
    { id: 'lib', parentId: 'src', value: { name: 'lib' } },
    { id: 'test', parentId: 'src', value: { name: 'test' } },
    { id: 'notes', value: { name: 'notes' } },
    { id: 'readme', value: { name: 'readme' } },
  ]);
  let expanded = $state<ReadonlySet<ResourceId>>(new Set());
  let refuseExpansion = $state(false);
  const nameOf = (id: ResourceId | null) =>
    id === null ? null : (records.find((r) => r.id === id)?.value.name ?? id);
  const siblingNamed = (
    list: readonly ResourceRecord<Item>[],
    parent: ResourceId | null,
    name: string,
  ) =>
    list.some(
      (record) =>
        (record.parentId ?? null) === parent &&
        record.value.name.toLowerCase() === name.toLowerCase(),
    );
  let tree = $state<Creator>();
  const create: TreeCreate = {
    // Two names make the validator itself change the tree, as an application's code may:
    // "collapse" collapses the parent; "restart" starts another create and refuses the name.
    validate: (value, parent) => {
      if (value === 'collapse' && parent !== null) collapse(parent);
      if (value === 'restart') {
        tree?.startCreate(null);
        return t('restart-reserved', 'restart is reserved');
      }
      return siblingNamed(records, parent, value)
        ? fillCopy(t('exists-here', '{name} already exists here'), { name: value })
        : undefined;
    },
    submit: (parent, value) => {
      log.push({ name: value, parent: nameOf(parent) });
      const id = `folder-${(counter += 1)}`;
      return command(
        () => {
          records = [
            ...records,
            parent === null
              ? { id, value: { name: value } }
              : { id, parentId: parent, value: { name: value } },
          ];
          return id;
        },
        () => id,
      );
    },
  };
  function onAction(event: ActionEvent<Item>) {
    // The item's New folder opens the draft; the command runs on Enter.
    tree?.startCreate(event.ids[0]);
    return 'cancelled' as const;
  }
  const collapse = (id: ResourceId) =>
    (expanded = new Set([...expanded].filter((open) => open !== id)));
  // A collapse the application applies at once, in the same task.
  function collapseNow(id: ResourceId) {
    collapse(id);
    flushSync();
  }

  // An empty tree, for the first folder.
  let emptyRecords = $state<ResourceRecord<Item>[]>([]);
  let emptyTree = $state<Creator>();
  const emptyCreate: TreeCreate = {
    submit: (parent, value) => {
      log.push({ name: value, parent: nameOf(parent) });
      const id = `folder-${(counter += 1)}`;
      return command(
        () => {
          emptyRecords = [...emptyRecords, { id, value: { name: value } }];
          return id;
        },
        () => id,
      );
    },
  };

  // A virtual tree without overscan.
  let manyRecords = $state<ResourceRecord<Item>[]>(
    Array.from({ length: 60 }, (_, at) => ({
      id: `many-${at + 1}`,
      value: { name: `Folder ${at + 1}` },
    })),
  );
  let virtualTree = $state<Creator>();
  const virtualCreate: TreeCreate = {
    submit: (parent, value) => {
      log.push({ name: value, parent: nameOf(parent) });
      const id = `folder-${(counter += 1)}`;
      return command(
        () => {
          manyRecords = [{ id, value: { name: value } }, ...manyRecords];
          return id;
        },
        () => id,
      );
    },
  };

  // A remote listing: the command stores the record and refreshes the listing, whose load can
  // be held; or it loses the record, resolving an id that is never listed.
  const stored: ResourceRecord<Item>[] = [
    { id: 'r-alpha', value: { name: 'alpha' } },
    { id: 'r-beta', value: { name: 'beta' } },
  ];
  let holdLoads = $state(false);
  let releaseLoad = $state<(() => void) | undefined>();
  let loseRecords = $state(false);
  const listed = () => {
    const items = stored.slice();
    if (!holdLoads) {
      return Promise.resolve({ items });
    }
    return new Promise<{ items: ResourceRecord<Item>[] }>((resolve) => {
      releaseLoad = () => {
        releaseLoad = undefined;
        resolve({ items: stored.slice() });
      };
    });
  };
  const source: ResourceSource<Item> = {
    capabilities: {
      textSearch: false,
      filtering: false,
      sorting: false,
      paging: [],
      totalCount: false,
      matchingCount: false,
      selectAllMatching: false,
    },
    loadRoots: listed,
  };
  const remote = createResourceCollection<Item>({ source });
  let remoteTree = $state<Creator>();
  const remoteCreate: TreeCreate = {
    submit: (parent, value) => {
      log.push({ name: value, parent: nameOf(parent) });
      const id = `remote-${(counter += 1)}`;
      return command(
        () => {
          if (!loseRecords) {
            stored.push({ id, value: { name: value } });
            remote.reload();
          }
          return id;
        },
        () => id,
      );
    },
  };
</script>

<h1>{t('tree-create-title', 'ResourceTree inline create')}</h1>
<section aria-label={t('create-controls', 'Create controls')}>
  <label><input type="checkbox" bind:checked={hold} /> {t('hold-commands', 'Hold commands')}</label>
  <button
    type="button"
    tabindex="-1"
    disabled={pending === undefined}
    onmousedown={settle}
    onclick={() => pending?.publish()}
  >
    {t('publish-record', 'Publish the record')}
  </button>
  <button
    type="button"
    tabindex="-1"
    disabled={pending === undefined}
    onmousedown={settle}
    onclick={() => pending?.resolve()}
  >
    {t('resolve-command', 'Resolve the command')}
  </button>
  <button
    type="button"
    tabindex="-1"
    disabled={pending === undefined}
    onmousedown={settle}
    onclick={() => pending?.fail()}
  >
    {t('fail-command', 'Fail the command')}
  </button>
  <ol aria-label={t('commands', 'Commands')}>
    {#each log as line, index (index)}
      <li>
        {fillCopy(t('create-command', 'create {name} in {parent}'), {
          name: line.name,
          parent: line.parent ?? t('top-level', 'the top level'),
        })}
      </li>
    {/each}
  </ol>
</section>

<section aria-label={t('create-example', 'Create example')}>
  <div>
    <button type="button" onclick={() => tree?.startCreate()}>
      {t('new-folder', 'New folder')}
    </button>
    <button type="button" onclick={() => tree?.startCreate(null)}>
      {t('new-top-folder', 'New top-level folder')}
    </button>
    <button type="button" tabindex="-1" onmousedown={settle} onclick={() => collapseNow('src')}>
      {fillCopy(t('collapse-name', 'Collapse {name}'), { name: 'src' })}
    </button>
    <button type="button" tabindex="-1" onmousedown={settle} onclick={() => collapseNow('docs')}>
      {fillCopy(t('collapse-name', 'Collapse {name}'), { name: 'docs' })}
    </button>
    <button
      type="button"
      tabindex="-1"
      onmousedown={settle}
      onclick={() => (expanded = new Set([...expanded, 'notes']))}
    >
      {fillCopy(t('expand-name', 'Expand {name}'), { name: 'notes' })}
    </button>
    <button type="button" tabindex="-1" onmousedown={settle} onclick={() => collapseNow('notes')}>
      {fillCopy(t('collapse-name', 'Collapse {name}'), { name: 'notes' })}
    </button>
    <label>
      <input type="checkbox" bind:checked={refuseExpansion} />
      {t('refuse-expansion', 'Refuse expansion')}
    </label>
  </div>
  <ResourceTree
    bind:this={tree}
    label={t('folders', 'Folders')}
    {records}
    {access}
    {itemLabel}
    selection={{ mode: 'multiple' }}
    expanded={{ value: () => expanded }}
    onExpansionChange={(next) => {
      if (!refuseExpansion || next.size < expanded.size) expanded = next;
    }}
    actions={[{ id: 'new-folder', label: t('new-folder', 'New folder'), placement: 'row' }]}
    {onAction}
    rename={{
      validate: (value, record) =>
        siblingNamed(
          records.filter((other) => other.id !== record.id),
          record.parentId ?? null,
          value,
        )
          ? fillCopy(t('exists-here', '{name} already exists here'), { name: value })
          : undefined,
      submit: (record, value) =>
        command(
          () => {
            records = records.map((other) =>
              other.id === record.id ? { ...other, value: { name: value } } : other,
            );
            return record.id;
          },
          () => record.id,
        ).then(() => undefined),
    }}
    {create}
  />
  <button type="button" onclick={(event) => event.currentTarget.remove()}>
    {t('vanishing-button', 'Vanishing button')}
  </button>
</section>

<section aria-label={t('empty-create-example', 'Empty create example')}>
  <button type="button" onclick={() => emptyTree?.startCreate()}>
    {t('new-first-folder', 'New first folder')}
  </button>
  <ResourceTree
    bind:this={emptyTree}
    label={t('empty-folders', 'Empty folders')}
    records={emptyRecords}
    {access}
    {itemLabel}
    create={emptyCreate}
  />
</section>

<!-- The draft is much taller than the 32px estimate here, so an unmeasured draft would show. -->
<section aria-label={t('virtual-create-example', 'Virtual create example')} class="tall-draft">
  <button type="button" onclick={() => virtualTree?.startCreate(null)}>
    {t('new-virtual-folder', 'New virtual folder')}
  </button>
  <ResourceTree
    bind:this={virtualTree}
    label={t('many-folders', 'Many folders')}
    records={manyRecords}
    {access}
    {itemLabel}
    virtualization={{ height: '200px', overscan: 0 }}
    create={virtualCreate}
  />
</section>

<section aria-label={t('remote-create-example', 'Remote create example')}>
  <button type="button" onclick={() => remoteTree?.startCreate(null)}>
    {t('new-remote-folder', 'New remote folder')}
  </button>
  <label><input type="checkbox" bind:checked={holdLoads} /> {t('hold-loads', 'Hold loads')}</label>
  <label>
    <input type="checkbox" bind:checked={loseRecords} />
    {t('lose-records', 'Lose new records')}
  </label>
  <button
    type="button"
    tabindex="-1"
    disabled={releaseLoad === undefined}
    onmousedown={settle}
    onclick={() => releaseLoad?.()}
  >
    {t('release-load', 'Release the load')}
  </button>
  <ResourceTree
    bind:this={remoteTree}
    label={t('remote-folders', 'Remote folders')}
    collection={remote}
    {itemLabel}
    create={remoteCreate}
  />
</section>

<style>
  .tall-draft :global([data-item-draft]) {
    min-height: 240px;
  }
</style>
