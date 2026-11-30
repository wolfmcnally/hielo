import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import StatusIndicator from '../src/lib/primitives/StatusIndicator.svelte';

it('forwards root span attributes and protects the indicator and icon semantics', () => {
  // Unchecked callers still cannot replace the indicator's role or hide its text and icon.
  const reserved = {
    role: 'button',
    'aria-label': 'Replacement',
    'aria-labelledby': 'external',
    'aria-hidden': 'true',
    tabindex: 0,
  };
  const { body } = render(StatusIndicator, {
    props: {
      ...reserved,
      type: 'pending',
      tone: 'warning',
      class: 'custom',
      id: 'status',
      title: 'Request state',
      'data-state': 'queue',
      'aria-describedby': 'details',
      iconAriaLabel: 'Pending state',
      children: createRawSnippet(() => ({ render: () => '<span>Awaiting approval</span>' })),
    },
  });
  const root = body.match(/<span[^>]*id="status"[^>]*>/)?.[0];
  expect(root).toBeDefined();
  expect(root).toContain('title="Request state"');
  expect(root).toContain('data-state="queue"');
  expect(root).toContain('aria-describedby="details"');
  expect(root).toContain('hielo-status--warning custom');
  expect(root).not.toMatch(/\s(?:role|aria-label|aria-labelledby|aria-hidden|tabindex)=/);
  expect(body).toContain('role="img" aria-label="Pending state"');
  expect(body).toContain('Awaiting approval');
});
