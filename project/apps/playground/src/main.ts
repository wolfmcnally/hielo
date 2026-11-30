import '@wolfmcnally/hielo/theme.css';
import { mount } from 'svelte';

import App from './App.svelte';

const target = document.getElementById('app');
if (!target) {
  throw new Error('Hielo playground: missing #app mount point');
}

export default mount(App, { target });
