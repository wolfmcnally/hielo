import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// SvelteKit 3 takes its configuration here; there is no svelte.config.js.
export default defineConfig({ plugins: [sveltekit({ adapter: adapter() })] });
