# 🧊 Hielo

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

Svelte 5 components for resource-management applications: a full-featured resource table, hierarchical table and tree, with the primitives and layout they are built from. Built on `@wolfmcnally/hielo-core`.

## Requirements

Svelte 5.29 or later, compiled by your application's Svelte toolchain (Vite with `@sveltejs/vite-plugin-svelte`, or SvelteKit); Node 24.22 or later for tooling. Browsers with the `popover` attribute and `<dialog>`.

## Install

```bash
npm install @wolfmcnally/hielo
```

Version 0.1.0 is a preview: the API may change before 1.0. The package depends on `@wolfmcnally/hielo-core` and on [Agua](https://github.com/wolfmcnally/agua)'s `@wolfmcnally/istring` and `@wolfmcnally/color`; your package manager installs them, with Color's peer `@wolfmcnally/numeric`.

## Use

Import the theme once, then the components:

```svelte
<script lang="ts">
  import '@wolfmcnally/hielo/theme.css';
  import { ResourceTable, type TableColumn } from '@wolfmcnally/hielo';

  type File = { name: string; size: number };
  const records = [{ id: 'a', value: { name: 'alpha.csv', size: 300 } }];
  const columns: TableColumn<File>[] = [
    { id: 'name', header: 'Name', value: (file) => file.name },
    { id: 'size', header: 'Size', value: (file) => file.size, align: 'end' },
  ];
</script>

<ResourceTable label="Files" {records} {columns} />
```

The manual, with every component: <https://github.com/wolfmcnally/hielo/tree/master/project/docs>.
