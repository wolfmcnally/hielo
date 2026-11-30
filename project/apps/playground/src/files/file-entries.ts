import type { DirectoryEntry } from './directory-adapter';

// A project-like directory: five levels, an empty directory, and file names that repeat in
// different directories (identity never depends on a name).
const directories = [
  'docs',
  'docs/guides',
  'docs/guides/advanced',
  'docs/notes',
  'docs/archive',
  'src',
  'src/components',
  'src/components/tree',
  'src/components/tree/parts',
  'src/state',
  'assets',
  'assets/icons',
  'assets/empty',
];
const files: [string, number][] = [
  ['docs/readme.md', 2_048],
  ['docs/guides/intro.md', 5_120],
  ['docs/guides/setup.md', 3_310],
  ['docs/guides/advanced/tuning.md', 8_402],
  ['docs/guides/advanced/readme.md', 1_024],
  ['docs/notes/notes-2026-10.md', 940],
  ['docs/notes/notes-2026-11.md', 1_210],
  ['docs/archive/old-roadmap.md', 4_400],
  ['src/index.ts', 812],
  ['src/components/table.ts', 12_800],
  ['src/components/tree/index.ts', 640],
  ['src/components/tree/parts/item.ts', 2_210],
  ['src/components/tree/parts/group.ts', 1_930],
  ['src/components/tree/readme.md', 760],
  ['src/state/collection.ts', 9_870],
  ['src/state/readme.md', 512],
  ['assets/logo.svg', 4_096],
  ['assets/icons/folder.svg', 1_150],
  ['assets/icons/file.svg', 1_090],
  ['package.json', 1_402],
  ['readme.md', 3_072],
];

export const fileEntries: DirectoryEntry[] = [
  ...directories.map((path, index) => ({
    path,
    kind: 'directory' as const,
    modified: new Date(Date.UTC(2026, 9, 1 + index)).toISOString(),
  })),
  ...files.map(([path, size], index) => ({
    path,
    kind: 'file' as const,
    size,
    modified: new Date(Date.UTC(2026, 9, 10 + index, 12)).toISOString(),
  })),
];
