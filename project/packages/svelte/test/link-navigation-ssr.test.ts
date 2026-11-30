import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Link, { type LinkProps } from '../src/lib/primitives/Link.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Storage guide</span>' }));
const html = (variant?: LinkProps['variant']) =>
  render(Link, {
    props: {
      children,
      variant,
      href: '/guide.pdf',
      download: 'guide.pdf',
      external: true,
      'aria-describedby': 'policy',
    },
  }).body;

it('changes the link presentation without altering its native attributes or description', () => {
  expect(html('default')).toEqual(html());
  const navigation = html('navigation');
  expect(navigation).toContain(' hielo-link--navigation');
  expect(navigation.replace(' hielo-link--navigation', '')).toEqual(html());
});
