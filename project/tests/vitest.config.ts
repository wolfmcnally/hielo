import { defineConfig } from 'vitest/config';

// Workspace-level tests: the dependency gate and the integrity of the shared fixtures.
export default defineConfig({
  test: {
    include: ['**/*.test.mjs'],
    environment: 'node',
  },
});
