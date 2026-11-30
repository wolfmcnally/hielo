import { flushSync } from 'svelte';
import { describe, expect, it, vi } from 'vitest';

import {
  createControllableSource,
  createTestAbortHandle,
} from '../../core/test/controllable-source';
import { createResourceCollection } from '../src/lib/state/index';

// Counts the controller's subscriptions to its coordinator, which the public API cannot show.
const subscriptions = vi.hoisted(() => ({ open: 0, opened: 0 }));
vi.mock('@wolfmcnally/hielo-core', async (importOriginal) => {
  const core = await importOriginal<typeof import('@wolfmcnally/hielo-core')>();
  return {
    ...core,
    createRequestCoordinator: <T>(
      options: Parameters<typeof core.createRequestCoordinator<T>>[0],
    ) => {
      const coordinator = core.createRequestCoordinator<T>(options);
      return {
        ...coordinator,
        get state() {
          return coordinator.state;
        },
        subscribe(listener: Parameters<typeof coordinator.subscribe>[0]) {
          subscriptions.open += 1;
          subscriptions.opened += 1;
          const unsubscribe = coordinator.subscribe(listener);
          let done = false;
          return () => {
            if (!done) {
              done = true;
              subscriptions.open -= 1;
              unsubscribe();
            }
          };
        },
      };
    },
  };
});

describe('collection controller connections', () => {
  it('subscribes once for overlapping connections and unsubscribes on the last disconnect', () => {
    const { source } = createControllableSource<{ name: string }>();
    const collection = createResourceCollection({
      source,
      createAbortHandle: createTestAbortHandle,
    });
    for (let mount = 0; mount < 3; mount += 1) {
      const first = collection.connect();
      const second = collection.connect();
      flushSync();
      first();
      first();
      expect(subscriptions.open).toBe(1);
      second();
      expect(subscriptions.open).toBe(0);
    }
    expect(subscriptions.opened).toBe(3);
  });
});
