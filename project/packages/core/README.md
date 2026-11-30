# @wolfmcnally/hielo-core

by Wolf McNally

[View on GitHub](https://github.com/wolfmcnally/hielo)

The framework-neutral collection engine behind Hielo's resource tables and trees: filtering, sorting, paging, hierarchy and selection over records with stable identities, in TypeScript with no DOM or UI framework.

Most applications use it through `@wolfmcnally/hielo`; use it directly to project a collection or validate a hierarchy outside a component.

## Requirements

Node 24.22 or later for tooling; an ECMAScript-module build. It has no runtime dependencies.

## Install

```bash
npm install @wolfmcnally/hielo-core
```

Version 0.1.0 is a preview: the API may change before 1.0.

## Use

```ts
import { validateHierarchy, type ResourceRecord } from '@wolfmcnally/hielo-core';

const records: ResourceRecord<{ name: string }>[] = [
  { id: 'docs', value: { name: 'docs' } },
  { id: 'docs/guide', value: { name: 'guide.md' }, parentId: 'docs' },
];
console.log(validateHierarchy(records)); // []
```

The manual, with the full API: <https://github.com/wolfmcnally/hielo/tree/master/project/docs>.
