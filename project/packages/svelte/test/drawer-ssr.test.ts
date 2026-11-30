import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Drawer from '../src/lib/navigation/Drawer.svelte';

it.each([undefined, false])('keeps the same named region in SSR with autoFocus %s', (autoFocus) => {
  const children = createRawSnippet(() => ({ render: () => '<p>Help text</p>' }));
  const body = render(Drawer, {
    props: { open: true, autoFocus, header: 'Help', children },
  }).body.replace(/<!--[^>]*-->/g, '');
  const labelledBy = body.match(/<aside[^>]*aria-labelledby="([^"]+)"/)?.[1];
  expect(labelledBy).toBeTruthy();
  expect(body).toMatch(new RegExp(`<h2 id="${labelledBy}"[^>]*>\\s*Help\\s*<\\/h2>`));
  expect(body).toContain('tabindex="-1"');
  expect(body).not.toContain('autofocus');
  expect(body).toContain('<p>Help text</p>');
});

it('adds an optional footer after the body and leaves it out when omitted', () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Help text</p>' }));
  const footer = createRawSnippet(() => ({ render: () => '<button type="button">Done</button>' }));
  const props = { open: true, header: 'Help', children };
  const { body } = render(Drawer, { props: { ...props, footer } });
  expect(body).toMatch(/Help text[\s\S]*?hielo-drawer__footer[\s\S]*?>Done<\/button>/);
  expect(render(Drawer, { props }).body).not.toContain('hielo-drawer__footer');
});

it.each(['top', 'bottom'] as const)('renders the %s placement on the named aside', (placement) => {
  const children = createRawSnippet(() => ({ render: () => '<p>Help text</p>' }));
  const { body } = render(Drawer, { props: { open: true, placement, header: 'Help', children } });
  expect(body).toMatch(new RegExp(`<aside[^>]*hielo-drawer--${placement}[^>]*aria-labelledby=`));
});

it('uses referenced names ahead of an explicit label and the visible heading', () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Help text</p>' }));
  const props = {
    open: true,
    role: 'region' as const,
    header: 'Help',
    ariaLabel: 'Task instructions',
    children,
  };
  const { body } = render(Drawer, { props: { ...props, ariaLabelledby: 'title context' } });
  expect(body).toMatch(/<aside[^>]*role="region"/);
  expect(body).toMatch(/<aside[^>]*aria-label="Task instructions"/);
  expect(body).toMatch(/<aside[^>]*aria-labelledby="title context"/);
  const direct = render(Drawer, { props }).body;
  expect(direct).toMatch(/<aside[^>]*aria-label="Task instructions"/);
  expect(direct).not.toMatch(/<aside[^>]*aria-labelledby=/);
});

it('puts the default dismissal in a footer without requiring a footer snippet', () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Help text</p>' }));
  const { body } = render(Drawer, {
    props: {
      open: true,
      header: 'Help',
      closeLabel: 'Dismiss help',
      closePlacement: 'footer',
      children,
    },
  });
  expect(body).toMatch(/Help text[\s\S]*?hielo-drawer__footer[\s\S]*?aria-label="Dismiss help"/);
  expect(body.match(/aria-label="Dismiss help"/g)).toHaveLength(1);
});
