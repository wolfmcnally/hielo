import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import { ResourceCount } from '../src/lib/index';

// Server rendering needs no browser or display, and proves SSR stays free of DOM access.
describe('ResourceCount', () => {
  it('renders a singular and a plural count on the server', () => {
    const one = render(ResourceCount, { props: { records: [{ id: 'a', value: null }] } });
    const two = render(ResourceCount, {
      props: {
        records: [
          { id: 'a', value: null },
          { id: 'b', value: null },
        ],
      },
    });
    expect(one.body).toContain('1 resource<');
    expect(two.body).toContain('2 resources');
  });
});
