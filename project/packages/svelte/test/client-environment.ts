import type { Environment } from 'vitest/runtime';

// Runs tests on Svelte's client runtime, so runes and effects react, with no DOM.
export default {
  name: 'svelte-client',
  viteEnvironment: 'client',
  setup() {
    return { teardown() {} };
  },
} satisfies Environment;
