import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import TextFilterProbe from './TextFilterProbe.svelte';

it('renders the applied search text in a natively disabled input', () => {
  const searchInput = (initiallyDisabled: boolean) =>
    render(TextFilterProbe, { props: { initiallyDisabled } }).body.match(/<input[^>]*>/)?.[0];
  expect(searchInput(false)).toMatch(/ value="applied"/);
  expect(searchInput(false)).not.toMatch(/ disabled(?:\s|=|>)/);
  expect(searchInput(true)).toMatch(/ value="applied"/);
  expect(searchInput(true)).toMatch(/ disabled(?:\s|=|>)/);
});

it('describes an accepted zero match count without marking a settled search busy', () => {
  const { body } = render(TextFilterProbe);
  const input = body.match(/<input[^>]*>/)?.[0];
  const resultId = input?.match(/aria-describedby="([^"]+)"/)?.[1];
  expect(resultId).toBeDefined();
  expect(input).not.toContain('aria-busy');
  expect(body).toMatch(new RegExp(`id="${resultId}">\\s*0 matches`));
});

it('renders an authored clear button for accepted text only when opted in', () => {
  const props = { clearLabel: 'Clear search text' };
  expect(render(TextFilterProbe).body).not.toContain('Clear search text');
  expect(render(TextFilterProbe, { props }).body).toMatch(
    /<button[^>]*type="button"[^>]*>[\s\S]*?Clear search text[\s\S]*?<\/button>/,
  );
  expect(render(TextFilterProbe, { props: { ...props, initiallyDisabled: true } }).body).toMatch(
    /<button[^>]*disabled=""[^>]*>[\s\S]*?Clear search text[\s\S]*?<\/button>/,
  );
});
