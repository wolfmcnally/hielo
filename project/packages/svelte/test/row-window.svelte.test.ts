import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';

import { createRowWindow, initialRows } from '../src/lib/virtual/row-window.svelte';
import type { Virtualization } from '../src/lib/virtual/row-window.svelte';

// A window over `count` rows with no scrolling element yet, as on the server and in the
// client's first render.
function unmounted(count: number, virtualization: Virtualization, pins: string[] = []) {
  const keys = Array.from({ length: count }, (_, n) => `k${n}`);
  let window: ReturnType<typeof createRowWindow> | undefined;
  const stop = $effect.root(() => {
    window = createRowWindow({
      count: () => count,
      key: (index) => keys[index]!,
      revision: () => keys,
      indexOf: (key) => {
        const at = keys.indexOf(key);
        return at < 0 ? undefined : at;
      },
      element: () => undefined,
      origin: () => 0,
      virtualization: () => virtualization,
      pins: () => pins,
    });
  });
  flushSync();
  return { window: window!, stop };
}

describe('row window before mounting', () => {
  it('fills the region by the shared estimate, from px or rem, else twenty rows', () => {
    expect(initialRows({ height: '160px', overscan: 2 })).toBe(7);
    expect(initialRows({ height: '20rem', overscan: 0, estimatedRowSize: 40 })).toBe(8);
    expect(initialRows({ height: '50vh', overscan: 3 })).toBe(23);
  });

  it('renders the first rows plus every pin, ascending, within the count, the same each time', () => {
    const first = unmounted(100, { height: '160px', overscan: 2 }, ['k50', 'k3', 'missing']);
    expect(first.window.indexes).toEqual([0, 1, 2, 3, 4, 5, 6, 50]);
    const second = unmounted(100, { height: '160px', overscan: 2 }, ['k50', 'k3', 'missing']);
    expect(second.window.indexes).toEqual(first.window.indexes);
    expect(unmounted(3, { height: '160px' }).window.indexes).toEqual([0, 1, 2]);
    expect(first.window.layout([0, 50])).toEqual([
      { index: 0, key: 'k0', start: 0, size: 32 },
      { index: 50, key: 'k50', start: 1600, size: 32 },
    ]);
    first.stop();
    second.stop();
  });
});
