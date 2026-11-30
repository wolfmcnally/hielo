import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import FileInputProbe from './FileInputProbe.svelte';

describe('file input trigger', () => {
  it('adds the visible action to the native field name and retains its form and validation wiring', () => {
    const { body } = render(FileInputProbe, { props: { triggerText: '  Browse reports  ' } });
    const input = body.match(/<input\b[^>]*>/)?.[0] ?? '';
    const [fieldLabel, triggerLabel] =
      input.match(/aria-labelledby="([^" ]+) ([^" ]+)"/)?.slice(1) ?? [];
    const id = input.match(/\bid="([^"]+)"/)?.[1];
    expect(fieldLabel).toBeTruthy();
    expect(triggerLabel).toBeTruthy();
    expect(body).toContain(`id="${fieldLabel}" for="${id}">Report attachment</label>`);
    expect(body).toContain(`id="${triggerLabel}" aria-hidden="true">Browse reports</span>`);
    expect(input).toContain('name="report"');
    expect(input).toContain('accept="application/pdf"');
    expect(input).toMatch(/\bmultiple\b/);
    expect(input).toMatch(/\brequired\b/);
    expect(input).toContain('aria-invalid="true"');
    const descriptions = input.match(/aria-describedby="([^"]+)"/)?.[1]?.split(' ') ?? [];
    expect(descriptions).toHaveLength(2);
    for (const description of descriptions) {
      expect(body).toContain(`id="${description}"`);
    }
    expect(body).toContain('PDF files');
    expect(body).toContain('Attach the report');
  });

  it.each([undefined, '  '])(
    'keeps the native field label and localized text for %s',
    (triggerText) => {
      const { body } = render(FileInputProbe, { props: { triggerText } });
      expect(body).toContain('>Choose files</span>');
      expect(body).not.toContain('aria-labelledby');
    },
  );
});
