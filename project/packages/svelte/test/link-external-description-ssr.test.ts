import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Link, { type LinkProps } from '../src/lib/primitives/Link.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Storage guide</span>' }));
const html = (props: Omit<LinkProps, 'children'>) =>
  render(Link, { props: { children, ...props } }).body;

it('adds custom external context after caller descriptions and preserves the native anchor', () => {
  const body = html({
    href: '/guide.pdf',
    download: 'guide.pdf',
    external: true,
    externalDescription: '  Downloads the external storage guide  ',
    'aria-describedby': 'file-type policy',
  });
  expect(body).toContain('href="/guide.pdf"');
  expect(body).toContain('download="guide.pdf"');
  expect(body).not.toContain('target=');
  expect(body).toMatch(/aria-describedby="file-type policy [^"]+-external"/);
  expect(body).toMatch(
    /<span id="[^"]+-external" hidden="">\s*Downloads the external storage guide\s*<\/span>/,
  );
  expect(body).toMatch(/<svg[^>]*aria-hidden="true"/);
  expect(body).toContain('<span>Storage guide</span>');
});

it('keeps the description tied to external links and falls back when the override is blank', () => {
  const internal = html({ href: '/guide', externalDescription: 'Outside the organization' });
  expect(internal).not.toContain('Outside the organization');
  expect(internal).not.toContain('aria-describedby');
  const tab = html({ href: '/guide', external: true, externalDescription: ' ' });
  expect(tab).toContain('target="_blank"');
  expect(tab).toContain('Opens in a new tab');
  const sameTab = html({
    href: '/guide',
    external: true,
    target: '_self',
    externalDescription: ' ',
  });
  expect(sameTab).toContain('target="_self"');
  expect(sameTab).toContain('External link');
});
