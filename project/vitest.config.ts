import { defineConfig } from 'vitest/config';

// Each package keeps its own Vitest configuration; the workspace runs them together.
export default defineConfig({
  test: {
    projects: ['packages/*', 'tests'],
  },
});
