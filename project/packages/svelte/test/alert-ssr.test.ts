import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Alert from '../src/lib/feedback/Alert.svelte';

describe('alert icon label', () => {
  const children = createRawSnippet(() => ({ render: () => '<p>Check the import log.</p>' }));

  it.each(['warning', 'in-progress'] as const)(
    'names the %s glyph without changing the message or dismiss button',
    (type) => {
      const { body } = render(Alert, {
        props: {
          type,
          iconAriaLabel: '  Import status  ',
          header: 'Monthly import',
          children,
          onDismiss: () => {},
        },
      });
      expect(body).toMatch(/<svg[^>]*role="img"[^>]*aria-label="Import status"/);
      expect(body).toContain('>Monthly import<');
      expect(body).toContain('>Check the import log.<');
      expect(body).toMatch(/<button[^>]*aria-label="Dismiss"/);
    },
  );

  it('uses the default severity name when the override is blank', () => {
    const { body } = render(Alert, { props: { type: 'warning', iconAriaLabel: '  ' } });
    expect(body).toMatch(/<svg[^>]*role="img"[^>]*aria-label="Warning"/);
    expect(body).not.toMatch(/<button[^>]*aria-label="Dismiss"/);
  });
});
