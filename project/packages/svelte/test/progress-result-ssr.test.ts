import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import ProgressBar from '../src/lib/feedback/ProgressBar.svelte';

const resultAction = createRawSnippet(() => ({
  render: () => '<button type="button">Review import</button>',
}));
const additionalInfo = createRawSnippet(() => ({ render: () => '<p>See the import log</p>' }));

it('offers the result action only after the outcome and before supplemental information', () => {
  const props = {
    value: 42,
    label: 'Import',
    ariaLabelledby: 'import-title',
    describedBy: 'import-policy',
    description: 'Monthly records',
    resultAction,
    additionalInfo,
  };
  const active = render(ProgressBar, { props }).body;
  expect(active).toContain('role="progressbar"');
  expect(active).not.toContain('Review import');

  for (const [status, severity] of [
    ['success', 'Success'],
    ['error', 'Error'],
  ] as const) {
    const settled = render(ProgressBar, { props: { ...props, status } }).body.replace(
      /<!--[^>]*-->/g,
      '',
    );
    expect(settled).not.toContain('role="progressbar"');
    const group = settled.match(/<div[^>]*role="group"[^>]*>/)?.[0];
    expect(group, 'the finished result keeps its accessible group').toBeDefined();
    expect(group).toContain('aria-labelledby="import-title"');
    expect(group).toMatch(
      /aria-describedby="[^" ]+-description [^" ]+-additional-info import-policy"/,
    );
    expect(settled).toMatch(
      new RegExp(
        `>${severity}</span></span>[\\s\\S]*<button type="button">Review import</button>[\\s\\S]*<p>See the import log</p>`,
      ),
    );
  }

  const withoutAction = render(ProgressBar, {
    props: { value: 100, label: 'Import', status: 'success' },
  }).body;
  expect(withoutAction).not.toContain('hielo-progress__result-action');
});
