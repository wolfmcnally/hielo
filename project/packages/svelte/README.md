# <img src="https://wolfmcnally.github.io/hielo/favicon.svg" alt="" width="40" height="40" valign="middle"> Hielo

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

[Read the Hielo manual](https://wolfmcnally.github.io/hielo/)

Svelte 5 components for resource-management applications: a full-featured resource table, hierarchical table and tree, with the primitives and layout they are built from. Built on `@wolfmcnally/hielo-core`.

## Requirements

Svelte 5.29 or later, compiled by your application's Svelte toolchain (Vite with `@sveltejs/vite-plugin-svelte`, or SvelteKit); Node 24.22 or later for tooling. Browsers with the `popover` attribute and `<dialog>`.

## Install

```bash
npm install @wolfmcnally/hielo
```

Hielo is in public preview. The API may change before 1.0. The package installs the matching version of `@wolfmcnally/hielo-core` and compatible patches of [Agua](https://github.com/wolfmcnally/agua)'s `@wolfmcnally/istring` and `@wolfmcnally/color` through `~0.2.1`, along with Color's peer `@wolfmcnally/numeric`. The 0.4.1 release is tested with Agua 0.2.1.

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
