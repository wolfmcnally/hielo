// The lint boundary that keeps @wolfmcnally/hielo-core framework-neutral, exercised through ESLint with the
// workspace's own configuration on a core source path. Legal neighbours are the controls.
import { ESLint } from 'eslint';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const eslint = new ESLint({ cwd: fileURLToPath(new URL('..', import.meta.url)) });

async function refused(code) {
  const [result] = await eslint.lintText(`${code}\n`, { filePath: 'packages/core/src/probe.ts' });
  return result.messages.some((message) => message.message.includes('must not import'));
}

describe('the @wolfmcnally/hielo-core import boundary', () => {
  it.each([
    "import { mount } from 'svelte';",
    "import { createRoot } from 'react-dom/client';",
    "export * from '@cloudscape-design/collection-hooks';",
    "import x from '@wolfmcnally/hielo';",
    "import y from '../../svelte/src/lib/index.js';",
    "const a = await import('@cloudscape-design/components');",
    "const b = await import('svelte/store');",
    'const c = await import(`svelte`);',
    "export type C = import('svelte').Component;",
  ])('refuses %s', async (code) => {
    expect(await refused(code)).toBe(true);
  });

  it.each([
    "import z from './react/format-volume.js';",
    "import w from './svelte/format-volume.js';",
    "import v from 'reactive-lib';",
    "import u from 'svelte-like';",
    "const d = await import('./model/query.js');",
  ])('allows %s', async (code) => {
    expect(await refused(code)).toBe(false);
  });
});
