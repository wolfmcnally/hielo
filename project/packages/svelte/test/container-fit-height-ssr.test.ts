import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Container from '../src/lib/layout/Container.svelte';

const children = createRawSnippet(() => ({ render: () => '<p>Body contents</p>' }));

describe('container fitting', () => {
  it('adds the layout class and makes the scrolling body keyboard reachable', () => {
    const { body } = render(Container, {
      props: { fitHeight: true, contentPadding: 'none', children },
    });
    expect(body).toContain('hielo-container hielo-container--fit-height');
    expect(body).toMatch(/<div[^>]*hielo-container__body[^>]*tabindex="0"[^>]*>/);
    expect(body).toContain('hielo-container__region--flush');
    expect(body).not.toContain('fitHeight=');
  });

  it('omits the class and body tab stop by default', () => {
    const { body } = render(Container, { props: { children } });
    expect(body).not.toContain('hielo-container--fit-height');
    expect(body).not.toContain('tabindex');
  });

  it('adds no content region without a content snippet', () => {
    const { body } = render(Container, { props: { fitHeight: true } });
    expect(body).not.toContain('hielo-container__body');
    expect(body).not.toContain('tabindex');
  });
});
