import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import HeaderProbe from './HeaderProbe.svelte';

it('includes the count in the native heading and places info before the description and actions', () => {
  const markup = render(HeaderProbe).body.replace(/<!--[^]*?-->/g, '');
  expect(markup).toMatch(
    /<h3 id="objects-title"[^>]*>\s*Objects\s+\(7\)\s*<\/h3>.*<a href="#object-info">Info<\/a>.*<p[^>]*>Recently updated<\/p>.*<button type="button">Refresh<\/button>/s,
  );
});

it.each([true, false])('renders secondary content after the title with info %s', (info) => {
  const markup = render(HeaderProbe, { props: { info, secondary: true } }).body.replace(
    /<!--[^]*?-->/g,
    '',
  );
  expect(markup).toMatch(
    /<h3 id="objects-title"[^>]*>\s*Objects\s+\(7\)\s*<\/h3>.*<a href="#last-sync">Last sync<\/a>.*<p[^>]*>Recently updated<\/p>.*<button type="button">Refresh<\/button>/s,
  );
  if (info) {
    expect(markup).toMatch(
      /<a href="#object-info">Info<\/a>.*<a href="#last-sync">Last sync<\/a>/s,
    );
  } else {
    expect(markup).not.toContain('href="#object-info"');
  }
});

it('refuses a font-size step that has no token', () => {
  // A JavaScript caller is not held to the FontSize type.
  expect(() => render(HeaderProbe, { props: { fontSize: 4 as never } }).body).toThrow(
    'Header cannot use font-size step 4',
  );
});

it('sizes the heading with the font-size step while its tag stays at the level', () => {
  expect(render(HeaderProbe, { props: { fontSize: 1 } }).body).toMatch(
    /<h3 id="objects-title" class="hielo-header__heading hielo-box--font-size-1 hielo-box--font-weight-strong">/,
  );
});
