<script lang="ts">
  import { ResourceTable, ResourceTree } from '@wolfmcnally/hielo';
  import '@wolfmcnally/hielo/theme.css';
  import { access, columns, files, folders, hierarchyValid } from '../lib/data';
</script>

<main>
  <h1>Hielo example</h1>
  <p data-testid="hierarchy">{hierarchyValid ? 'Hierarchy valid' : 'Hierarchy invalid'}</p>
  <ResourceTable label="Files" records={files} {columns} />
  <ResourceTable label="Folder table" records={folders} {columns} hierarchical />
  <ResourceTree
    label="Folder tree"
    records={folders}
    {access}
    itemLabel={(record) => record.value.name}
  />
</main>
