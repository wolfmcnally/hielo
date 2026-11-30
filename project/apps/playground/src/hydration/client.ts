// The browser half of the hydration fixture: hydrates the server markup without recovery, so a
// structural mismatch fails instead of being repaired by re-rendering. Hydration adopts the
// server's text as it is, so the fixture also renders the probe on the client alone, hidden,
// as the reference the hydrated markup must equal.
import '@wolfmcnally/hielo/theme.css';
import { flushSync, hydrate, mount } from 'svelte';

import HydrationProbe from './HydrationProbe.svelte';

hydrate(HydrationProbe, { target: document.getElementById('app')!, recover: false });
const reference = document.createElement('div');
reference.hidden = true;
reference.id = 'client-render';
document.body.append(reference);
mount(HydrationProbe, { target: reference });
flushSync();
(window as unknown as { hieloHydrated: boolean }).hieloHydrated = true;
