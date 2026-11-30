import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ProgressNamingProbe from './ProgressNamingProbe.svelte';

it('supports explicit progress names and preserves all description references', () => {
  const { body } = render(ProgressNamingProbe);
  const [copy, upload, download, retry] = [
    ...body.matchAll(/<div[^>]*role="progressbar"[^>]*>/g),
  ].map(([tag]) => tag);
  expect(copy).toContain('aria-labelledby="copy-task report-context"');
  expect(copy).toContain('aria-label="Fallback copy name"');
  expect(copy).toMatch(
    /aria-describedby="[^" ]+-description [^" ]+-additional-info network-help queue-help"/,
  );
  expect(upload).toContain('aria-label="Upload progress"');
  expect(upload).not.toContain('aria-labelledby');
  expect(download).toMatch(/aria-labelledby="[^"]+-label"/);
  expect(download).not.toContain('aria-label=');
  expect(retry).toContain('aria-label="Visible retry label"');
});
