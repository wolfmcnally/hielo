import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import TextareaProbe from './TextareaProbe.svelte';

// The textarea element only: hydration comments and the scoped style hash are not the contract.
const textarea = (props: Record<string, unknown> = {}) =>
  render(TextareaProbe, { props })
    .body.replace(/<!--[^>]*-->/g, '')
    .replace(/ svelte-[a-z0-9]+/g, '')
    .match(/<textarea[^>]*>/)?.[0];

// The textarea as Textarea rendered it before the resize contract existed.
const BASELINE =
  '<textarea name="policy" placeholder="Paste a policy" required="" rows="3" class="hielo-textarea" id="s1-control" aria-describedby="s1-description s1-message" aria-invalid="true">';

it('renders the unchanged textarea by default', () => {
  expect(textarea(), 'default markup').toBe(BASELINE);
});

it('renders the unchanged textarea for an explicit vertical resize', () => {
  expect(textarea({ resize: 'vertical' }), 'vertical markup').toBe(BASELINE);
});

it.each(['horizontal', 'both'])(
  'marks a textarea the user may widen (%s), and changes nothing else',
  (resize) => {
    expect(textarea({ resize }), `${resize} markup`).toBe(
      BASELINE.replace(
        'class="hielo-textarea"',
        `class="hielo-textarea hielo-textarea--${resize}"`,
      ),
    );
  },
);

it('marks a textarea whose size the user may not drag, and changes nothing else', () => {
  expect(textarea({ resize: 'none' }), 'fixed markup').toBe(
    BASELINE.replace('class="hielo-textarea"', 'class="hielo-textarea hielo-textarea--fixed"'),
  );
});

it.each([
  [false, ' spellcheck="false"'],
  [true, ' spellcheck="true"'],
])('forwards the native spellcheck=%s attribute', (spellcheck, rendered) => {
  expect(textarea({ spellcheck }), `spellcheck ${spellcheck}`).toContain(rendered);
});

it('leaves spell-check to the browser when the attribute is omitted', () => {
  expect(textarea(), 'omitted spellcheck').not.toContain('spellcheck');
});
