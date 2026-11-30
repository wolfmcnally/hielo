import { svelte } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Examples import the packages' public entry points, resolved to source so no build is needed.
// One fixed port on every interface, plain HTTP, so the playground has a stable tailnet URL:
// http://<this machine's MagicDNS name>:4791/. strictPort refuses to drift to another port.
const playground = {
  host: '0.0.0.0',
  port: 4791,
  strictPort: true,
  // Vite refuses unknown Host headers; admit tailnet MagicDNS names.
  allowedHosts: ['.ts.net'],
};

// The hydration and form fixture pages are test-only: the browser suite's build adds it, ordinary builds
// do not.
const fixture = process.env['HIELO_HYDRATION_FIXTURE'] === '1';

export default defineConfig(({ isSsrBuild }) => ({
  server: {
    ...playground,
    fs: {
      // Vite replaces the default deny list when configured. Keep its shipped protections.
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem,key,p12,pfx,cer,der}',
        '.npmrc',
        '.yarnrc.yml',
        '**/.git/**',
      ],
    },
  },
  preview: playground,
  optimizeDeps: {
    // Optimized dependencies are served with their own maps, outside the raw-source deny list.
    // Keep mappings for debugging without embedding the original supplier files.
    rolldownOptions: { output: { sourcemapExcludeSources: true } },
  },
  build:
    fixture && isSsrBuild !== true
      ? {
          rollupOptions: {
            input: {
              main: fileURLToPath(new URL('./index.html', import.meta.url)),
              hydration: fileURLToPath(new URL('./hydration.html', import.meta.url)),
              forms: fileURLToPath(new URL('./forms.html', import.meta.url)),
            },
          },
        }
      : {},
  plugins: [svelte({ configFile: fileURLToPath(new URL('./svelte.config.js', import.meta.url)) })],
  resolve: {
    alias: {
      '@wolfmcnally/hielo-core': fileURLToPath(
        new URL('../../packages/core/src/index.ts', import.meta.url),
      ),
      // Subpaths come first: Vite also applies a string alias to slash-prefixed subpaths.
      '@wolfmcnally/hielo/theme.css': fileURLToPath(
        new URL('../../packages/svelte/src/lib/theme.css', import.meta.url),
      ),
      '@wolfmcnally/hielo/layout.css': fileURLToPath(
        new URL('../../packages/svelte/src/lib/layout/layout.css', import.meta.url),
      ),
      '@wolfmcnally/hielo/state': fileURLToPath(
        new URL('../../packages/svelte/src/lib/state/index.ts', import.meta.url),
      ),
      '@wolfmcnally/hielo/locale': fileURLToPath(
        new URL('../../packages/svelte/src/lib/locale/packs', import.meta.url),
      ),
      '@wolfmcnally/hielo': fileURLToPath(
        new URL('../../packages/svelte/src/lib/index.ts', import.meta.url),
      ),
    },
  },
}));
