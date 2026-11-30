<!--
  The file browser: one dataset shown as a ResourceTree or as a hierarchical ResourceTable over
  one shared controller, so switching views keeps the query, selection and expansion. The local
  directory is complete data (search keeps ancestors as context); the remote cabinet loads each
  prefix lazily through an S3-style listing that cannot search.
-->
<script lang="ts">
  import type { Placement, ResourceId, ResourceRecord } from '@wolfmcnally/hielo-core';
  import { formatSize } from '../table/objects';
  import {
    Box,
    Button,
    Dialog,
    MoveDialog,
    Pagination,
    PropertyFilter,
    ResourceTable,
    ResourceTree,
    SpaceBetween,
    TextFilter,
    useHieloLocale,
    type ActionEvent,
    type FilterProperty,
    type Rearrange,
    type ResourceAction,
    type TableColumn,
  } from '@wolfmcnally/hielo';
  import { createResourceCollection } from '@wolfmcnally/hielo/state';
  import { tick, untrack } from 'svelte';

  import { directoryRecords } from './directory-adapter';
  import type { FileNode } from './directory-adapter';
  import { fileEntries } from './file-entries';
  import { cabinetKeys, createPrefixSource } from './prefix-source';
  import type { CabinetEntry } from './prefix-source';

  import { useDemoCopy } from '../../../../docs/examples/locale/demo-copy.js';

  import { fillCopy } from '../table/collection-copy';

  const t = useDemoCopy('collections');

  const locale = useHieloLocale();

  let { initialData = 'local' }: { initialData?: 'local' | 'remote' } = $props();

  // The route keys this page, so the initial dataset is read once.
  let data = $state<'local' | 'remote'>(untrack(() => initialData));
  let view = $state<'tree' | 'table'>('tree');

  // The local directory: complete records with path-independent ids.
  let files = $state<ResourceRecord<FileNode>[]>(directoryRecords(fileEntries));
  // A file's type is its extension; a directory's is "folder".
  const fileType = (value: FileNode) =>
    value.kind === 'directory'
      ? 'folder'
      : value.name.includes('.')
        ? value.name.slice(value.name.lastIndexOf('.') + 1).toLowerCase()
        : 'file';
  const fileAccess = {
    searchable: (value: FileNode) => [value.name],
    property: (value: FileNode, property: string) =>
      property === 'type'
        ? fileType(value)
        : (value as unknown as Record<string, unknown>)[property],
  };
  // The types present now, so a rename to a new extension can be filtered on.
  const fileFilters: FilterProperty[] = $derived([
    {
      property: 'type',
      label: t('type', 'Type'),
      kind: 'option',
      options: [...new Set(files.map((record) => fileType(record.value)))].sort().map((type) => ({
        value: type,
        label:
          type === 'file' ? t('file', 'file') : type === 'folder' ? t('folder', 'folder') : type,
      })),
    },
    { property: 'size', label: t('size-bytes', 'Size in bytes'), kind: 'number' },
  ]);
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

  // The remote cabinet: lazily listed prefixes, cursor pages, no search.
  const cabinet = createPrefixSource(cabinetKeys, { latencyMs: 300 });
  const remote = createResourceCollection<CabinetEntry>({
    source: cabinet,
    selection: { mode: 'multiple' },
    query: { initial: { page: { kind: 'cursor', size: 4 } } },
    childPageSize: 5,
  });
  let failPrefix = $state('notes/');

  const fileName = (record: ResourceRecord<FileNode>) => record.value.name;
  const entryName = (record: ResourceRecord<CabinetEntry>) => record.value.name;
  const sizeText = (bytes: number | undefined) =>
    bytes === undefined ? '' : formatSize(bytes, locale.format);

  // A confirmation the application asks before a change reaches unseen objects.
  let confirmation = $state<{ text: () => string; resolve: (ok: boolean) => void } | undefined>();
  function confirm(text: () => string): Promise<boolean> {
    return new Promise((resolve) => {
      confirmation = { text, resolve };
    });
  }
  function settleConfirmation(ok: boolean) {
    const current = confirmation;
    confirmation = undefined;
    current?.resolve(ok);
  }

  // Rename.
  function siblingsOf(record: ResourceRecord<FileNode>) {
    return files.filter((other) => other.parentId === record.parentId && other.id !== record.id);
  }
  const localRename = {
    validate: (value: string) =>
      value.includes('/') ? t('name-no-slash', 'A name cannot contain /') : undefined,
    submit: async (record: ResourceRecord<FileNode>, value: string) => {
      await new Promise((resolve) => setTimeout(resolve, 150));
      if (siblingsOf(record).some((other) => other.value.name === value)) {
        throw new Error(`${value} already exists here`);
      }
      files = files.map((candidate) =>
        candidate.id === record.id
          ? { ...candidate, value: { ...candidate.value, name: value } }
          : candidate,
      );
    },
  };
  const remoteRename = {
    validate: (value: string, record: ResourceRecord<CabinetEntry>) =>
      record.value.marker === true
        ? t('rename-folder-marker', 'A folder marker is renamed with its folder')
        : value.includes('/')
          ? t('name-no-slash', 'A name cannot contain /')
          : undefined,
    submit: async (record: ResourceRecord<CabinetEntry>, value: string) => {
      if (record.value.kind === 'prefix') {
        const count = cabinet.objectsUnder(record.id);
        if (
          !(await confirm(() =>
            fillCopy(
              t(
                'rename-unloaded',
                'Renaming {name} copies and deletes {count} objects, including ones not loaded here.',
              ),
              { name: record.value.name, count },
            ),
          ))
        ) {
          throw new Error('Rename cancelled');
        }
      }
      // Throws, changing nothing, when the new key is taken.
      const renamed = cabinet.rename(record.id, value);
      remote.deselect(record.id);
      relisted([record.parentId]);
      focusWhenShown(renamed);
    },
  };

  // After a remote change the listings are reloaded from their first page, since the change
  // reorders them and an earlier continuation cursor no longer fits.
  function relisted(parents: readonly (ResourceId | undefined)[]) {
    for (const parent of new Set(parents)) {
      if (parent !== undefined) {
        remote.invalidate(parent);
      } else if (remote.query.page?.kind === 'cursor' && remote.query.page.cursor !== undefined) {
        remote.setQuery({
          ...remote.query,
          page: { kind: 'cursor', size: remote.query.page.size },
        });
      } else {
        remote.reload();
      }
    }
  }
  // Copy-and-delete gives the resource a new id; focus moves to it once its listing shows it.
  // If it lands on a page that is not shown, focus stays where the view put it.
  let pendingFocus = $state<ResourceId | undefined>();
  function focusWhenShown(id: ResourceId) {
    pendingFocus = id;
  }
  $effect(() => {
    const wanted = pendingFocus;
    if (wanted === undefined || !remote.rows.some((row) => row.record.id === wanted)) {
      return;
    }
    void tick().then(() => {
      const key = CSS.escape(wanted);
      document
        .querySelector<HTMLElement>(`[data-item-key="${key}"], tr[data-row-key="${key}"]`)
        ?.focus();
      pendingFocus = undefined;
    });
  });

  // Move: the action opens MoveDialog and stays pending until it closes.
  const actions: ResourceAction<unknown>[] = $derived([
    { id: 'move', label: t('move', 'Move'), placement: 'row' },
  ]);
  let moving = $state<
    | {
        ids: readonly ResourceId[];
        resolve: (outcome?: 'cancelled') => void;
        reject: (error: Error) => void;
      }
    | undefined
  >();
  let moveOpen = $state(false);
  function onAction(event: ActionEvent<unknown>) {
    if (event.action !== 'move') {
      return;
    }
    return new Promise<void | 'cancelled'>((resolve, reject) => {
      moving = { ids: event.ids, resolve, reject };
      moveOpen = true;
    });
  }
  function closeMove(outcome?: 'cancelled' | Error) {
    moveOpen = false;
    const current = moving;
    moving = undefined;
    if (outcome instanceof Error) {
      current?.reject(outcome);
    } else {
      current?.resolve(outcome);
    }
  }
  // A local move keeps names unique among siblings, as rename does.
  function localCanMove(ids: readonly ResourceId[], target: ResourceId | null): true | string {
    const names = new Set(
      files.filter((record) => ids.includes(record.id)).map((record) => record.value.name),
    );
    const clash = files.find(
      (record) =>
        (record.parentId ?? null) === target &&
        !ids.includes(record.id) &&
        names.has(record.value.name),
    );
    return clash === undefined
      ? true
      : fillCopy(t('exists-there', '{name} already exists there'), { name: clash.value.name });
  }
  const remoteCanMove = (ids: readonly ResourceId[]): true | string =>
    ids.some((id) => remote.record(id)?.value.marker === true)
      ? t('move-folder-marker', 'A folder marker moves with its folder')
      : true;
  // The local directory rearranges by drag and through the built-in Move…, Move up and Move
  // down; its order is the records' own order, so a reorder moves the record in the list.
  const localRearrange: Rearrange<FileNode> = {
    isDestination: (record) => record.value.kind === 'directory',
    canMove: localCanMove,
    onMove: (ids, target) => moveLocal(ids, target),
    reorder: { onReorder: (id, placement) => reorderLocal(id, placement) },
  };
  function reorderLocal(id: ResourceId, placement: Placement) {
    const record = files.find((candidate) => candidate.id === id);
    if (record === undefined) {
      return;
    }
    const rest = files.filter((candidate) => candidate.id !== id);
    const anchor =
      placement.before === null
        ? rest.findLastIndex((candidate) => (candidate.parentId ?? null) === placement.parent) + 1
        : rest.findIndex((candidate) => candidate.id === placement.before);
    rest.splice(anchor < 0 ? rest.length : anchor, 0, record);
    files = rest;
  }
  function moveLocal(ids: readonly ResourceId[], target: ResourceId | null) {
    files = files.map((record) => {
      if (!ids.includes(record.id)) {
        return record;
      }
      return {
        id: record.id,
        value: record.value,
        ...(record.hasChildren === undefined ? {} : { hasChildren: record.hasChildren }),
        ...(target === null ? {} : { parentId: target }),
      };
    });
    if (target !== null) {
      local.expand(target);
    }
  }
  async function moveRemote(ids: readonly ResourceId[], target: ResourceId | null) {
    const records = ids.map((id) => remote.record(id)).filter((record) => record !== undefined);
    const prefixes = records.filter((record) => record.value.kind === 'prefix');
    if (prefixes.length > 0) {
      const count = prefixes.reduce((sum, record) => sum + cabinet.objectsUnder(record.id), 0);
      if (
        !(await confirm(() =>
          fillCopy(
            t(
              'move-unloaded',
              'Moving copies and deletes {count} objects, including ones not loaded here.',
            ),
            { count },
          ),
        ))
      ) {
        closeMove('cancelled');
        return;
      }
    }
    const parents = records.map((record) => record.parentId);
    try {
      for (const record of records) {
        const next = cabinet.move(record.id, target);
        remote.deselect(record.id);
        focusWhenShown(next);
      }
    } catch (error) {
      relisted([...parents, target ?? undefined]);
      closeMove(error instanceof Error ? error : new Error("Couldn't move"));
      return;
    }
    relisted([...parents, target ?? undefined]);
    if (target !== null) {
      remote.expand(target);
    }
    closeMove();
  }

  const fileColumns: TableColumn<FileNode>[] = $derived([
    {
      id: 'name',
      header: t('name', 'Name'),
      value: (value) => value.name,
      rowHeader: true,
      edit: {
        validate: (value) => localRename.validate(value),
        submit: (record, value) => localRename.submit(record, value),
      },
    },
    {
      id: 'kind',
      header: t('kind', 'Kind'),
      value: (value) => value.kind,
      text: (value) =>
        value.kind === 'directory' ? t('directory', 'directory') : t('file', 'file'),
    },
    {
      id: 'size',
      header: t('size', 'Size'),
      value: (value) => value.size ?? -1,
      text: (value) => sizeText(value.size),
      align: 'end',
    },
  ]);
  const cabinetColumns: TableColumn<CabinetEntry>[] = $derived([
    {
      id: 'name',
      header: t('name', 'Name'),
      value: (value) => value.name,
      rowHeader: true,
      sortable: false,
      edit: {
        validate: (value, record) => remoteRename.validate(value, record),
        submit: (record, value) => remoteRename.submit(record, value),
      },
    },
    {
      id: 'kind',
      header: t('kind', 'Kind'),
      value: (value) => (value.marker ? 'folder marker' : value.kind),
      text: (value) =>
        value.marker
          ? t('folder-marker', 'folder marker')
          : value.kind === 'prefix'
            ? t('prefix', 'prefix')
            : t('object', 'Object'),
      sortable: false,
    },
    {
      id: 'size',
      header: t('size', 'Size'),
      value: (value) => value.size ?? -1,
      text: (value) => sizeText(value.size),
      align: 'end',
      sortable: false,
    },
  ]);
</script>

<h1>{t('file-browser', 'File browser')}</h1>
<nav aria-label={t('examples', 'Examples')}>
  <a href="#/">{t('home', 'Home')}</a>
</nav>
<fieldset>
  <legend>{t('data', 'Data')}</legend>
  <label>
    <input type="radio" name="files-data" bind:group={data} value="local" />
    {t('local-directory', 'Local directory')}
  </label>
  <label>
    <input type="radio" name="files-data" bind:group={data} value="remote" />
    {t('remote-cabinet', 'Remote cabinet')}
  </label>
</fieldset>
<fieldset>
  <legend>{t('view', 'View')}</legend>
  <label>
    <input type="radio" name="files-view" bind:group={view} value="tree" />
    {t('tree', 'Tree')}
  </label>
  <label>
    <input type="radio" name="files-view" bind:group={view} value="table" />
    {t('table', 'Table')}
  </label>
</fieldset>
{#if data === 'remote'}
  <SpaceBetween direction="horizontal" align="center" class="row">
    <label>
      {t('prefix-to-fail', 'Prefix to fail')}
      <input bind:value={failPrefix} />
    </label>
    <Button onclick={() => cabinet.failNext(failPrefix)}>
      {t('fail-next-listing', 'Fail its next listing')}
    </Button>
  </SpaceBetween>
{/if}

<section aria-label={t('files', 'Files')}>
  {#key data}
    {#if data === 'local'}
      {#if view === 'tree'}
        <SpaceBetween direction="horizontal" align="center" class="row">
          <TextFilter collection={local} label={t('search-files', 'Search files')} />
          <PropertyFilter
            collection={local}
            properties={fileFilters}
            label={t('filter-files', 'Filter files')}
          />
          {#if local.counts.matchingCount !== undefined && ((local.query.text ?? '') !== '' || local.query.filter !== undefined)}
            <span class="file-count">
              {local.counts.matchingCount === 1
                ? t('match-one', '1 match')
                : fillCopy(t('match-many', '{count} matches'), {
                    count: local.counts.matchingCount,
                  })}
            </span>
          {/if}
        </SpaceBetween>
        <ResourceTree
          label={t('local-directory', 'Local directory')}
          collection={local}
          itemLabel={fileName}
          rename={localRename}
          rearrange={localRearrange}
        >
          {#snippet icon(row)}
            <span class="file-kind" aria-hidden="true">
              {row.record.value.kind === 'directory' ? '📁' : '📄'}
            </span>
          {/snippet}
          {#snippet detail(row)}
            {#if row.record.value.size !== undefined}
              <Box as="span" margin={{ inlineStart: 3 }} color="secondary">
                {sizeText(row.record.value.size)}
              </Box>
            {/if}
          {/snippet}
        </ResourceTree>
        <Pagination
          collection={local}
          label={t('local-directory-pages', 'Local directory pages')}
        />
      {:else}
        <ResourceTable
          label={t('local-directory', 'Local directory')}
          collection={local}
          columns={fileColumns}
          filters={fileFilters}
          hierarchical
          rearrange={localRearrange}
        />
      {/if}
    {:else if view === 'tree'}
      <ResourceTree
        label={t('remote-cabinet', 'Remote cabinet')}
        collection={remote}
        itemLabel={entryName}
        rename={remoteRename}
        {actions}
        {onAction}
      />
      <Pagination collection={remote} label={t('remote-cabinet-pages', 'Remote cabinet pages')} />
    {:else}
      <ResourceTable
        label={t('remote-cabinet', 'Remote cabinet')}
        collection={remote}
        columns={cabinetColumns}
        hierarchical
        {actions}
        {onAction}
      />
    {/if}
  {/key}
</section>

{#if data === 'remote'}
  <MoveDialog
    bind:open={moveOpen}
    label={t('move', 'Move')}
    records={remote.loadedRecords()}
    ids={moving?.ids ?? []}
    itemLabel={entryName}
    isDestination={(record) => record.value.kind === 'prefix'}
    canMove={remoteCanMove}
    onMove={(ids, target) => void moveRemote(ids, target)}
    onDismiss={() => closeMove('cancelled')}
  />
{/if}

<Dialog
  open={confirmation !== undefined}
  header={t('change-unloaded', 'Change objects not loaded here?')}
  onDismiss={() => settleConfirmation(false)}
>
  <p>{confirmation?.text()}</p>
  {#snippet footer()}
    <Button onclick={() => settleConfirmation(false)}>{t('cancel', 'Cancel')}</Button>
    <Button variant="primary" onclick={() => settleConfirmation(true)}>
      {t('continue', 'Continue')}
    </Button>
  {/snippet}
</Dialog>

<style>
  .file-kind {
    display: inline-block;
    width: 1.5em;
  }
</style>
