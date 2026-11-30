import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import StatusIndicator, { type StatusType } from '../src/lib/primitives/StatusIndicator.svelte';

const states = [
  ['not-started', 'Not started'],
  ['log', 'Log entry'],
] as const satisfies readonly [StatusType, string][];

it('renders the neutral states with text and distinct decorative marks', () => {
  const marks = states.map(([type, text]) => {
    const children = createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
    const { body } = render(StatusIndicator, { props: { type, children } });
    expect(body).toContain('hielo-status--neutral');
    expect(body).toContain(text);
    const mark = body.match(/<svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg>/s)?.[0];
    expect(mark).toMatch(/<circle\b/);
    return mark;
  });

  expect(marks[0]).not.toEqual(marks[1]);
});

it('keeps the full status message when opting into truncation', () => {
  const message = 'Waiting for the reports to become available';
  const children = createRawSnippet(() => ({ render: () => `<span>${message}</span>` }));
  const ordinary = render(StatusIndicator, { props: { type: 'pending', children } }).body;
  const truncated = render(StatusIndicator, {
    props: { type: 'pending', children, truncate: true },
  }).body;

  expect(ordinary).not.toContain('hielo-status--truncate');
  expect(truncated).toContain('hielo-status--truncate');
  expect(truncated).toContain(message);
});

it.each(['pending', 'loading'] as const)('names only the %s icon when requested', (type) => {
  const message = 'Reports are being prepared';
  const children = createRawSnippet(() => ({ render: () => `<span>${message}</span>` }));
  for (const iconAriaLabel of [undefined, ' ', '  Background activity  ']) {
    const { body } = render(StatusIndicator, { props: { type, children, iconAriaLabel } });
    const icon = body.match(/<svg[^>]*>/)?.[0];
    expect(icon).toBeDefined();
    if (iconAriaLabel?.trim()) {
      expect(icon).toContain('role="img"');
      expect(icon).toContain('aria-label="Background activity"');
      expect(icon).not.toContain('aria-hidden');
    } else {
      expect(icon).toContain('aria-hidden="true"');
      expect(icon).not.toContain('aria-label');
    }
    expect(body).toContain(`<span>${message}</span>`);
  }
});
