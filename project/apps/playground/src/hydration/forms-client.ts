// The browser half of the form fixture: hydrates the server-rendered form example under the
// page's strict content security policy, without recovery, and mounts a RadioGroup whose name
// changes after mount.
import '@wolfmcnally/hielo/theme.css';
import { hydrate, mount } from 'svelte';

import FormExample from '../primitives/FormExample.svelte';
import RadioGroupLabelProbe from './RadioGroupLabelProbe.svelte';

hydrate(FormExample, { target: document.getElementById('app')!, recover: false });
const probe = document.createElement('div');
probe.id = 'radio-label-probe';
document.body.append(probe);
mount(RadioGroupLabelProbe, { target: probe });
(window as unknown as { hieloHydrated: boolean }).hieloHydrated = true;
