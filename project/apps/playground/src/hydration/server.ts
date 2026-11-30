// The server half of the hydration fixture: renders the probe with svelte/server.
import { render } from 'svelte/server';

import HydrationProbe from './HydrationProbe.svelte';
import FormExample from '../primitives/FormExample.svelte';

export function renderProbe(): string {
  return render(HydrationProbe).body;
}

// The form fixture's server markup: the playground's form example, as a page without scripts gets it.
export function renderForms(): string {
  return render(FormExample).body;
}
