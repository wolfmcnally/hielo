import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './SplitPanelBeforeProbe.svelte';

it('renders the prefix before the title and keeps the panel and separator named by the title', () => {
  const markup = render(Probe).body.replace(/<!--[^]*?-->/g, '');
  const separatorName = /role="separator"[^>]+aria-labelledby="([^"]+)"/.exec(markup)![1];
  expect(markup).toContain(`aria-labelledby="${separatorName}" tabindex="-1"`);
  expect(markup).toMatch(
    new RegExp(
      `<h2[^>]*>\\s*<span[^>]+header-before[^>]*><span>Draft</span></span><span id="${separatorName}">Details</span>`,
    ),
  );
  expect(markup.match(/>Draft</g)).toHaveLength(1);
  expect(markup).toContain('>Description<');
  expect(markup).toContain('aria-label="Close"');
});
