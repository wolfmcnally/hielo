import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import InputClearProbe from './InputClearProbe.svelte';

// Element markup only: hydration comments and the scoped style hash are not the contract.
const body = (props: Record<string, unknown> = {}) =>
  render(InputClearProbe, { props })
    .body.replace(/<!--[^>]*-->/g, '')
    .replace(/ svelte-[a-z0-9]+/g, '');

// The input as Input rendered it before the clear control existed.
const BASELINE =
  '<input name="prefix" placeholder="logs/" autocomplete="off" required="" maxlength="20" type="text" class="hielo-input" id="s1-control" aria-describedby="s1-description s1-message" aria-invalid="true" value="logs/"/>';

const controlContents = (html: string) =>
  html.match(/<b>Archive<\/b>|<input\b[^>]*>|<i>readable path<\/i>|<button\b/g);

it('renders the unchanged bare input without an authored clear label', () => {
  const omitted = body();
  expect(omitted.match(/<input[^>]*>/)?.[0]).toBe(BASELINE);
  expect(omitted, 'the bare textbox is a direct child of the existing control host').toContain(
    `<div class="hielo-form-field__control">${BASELINE}</div>`,
  );
  expect(omitted).not.toContain('<button');
  expect(omitted).not.toContain('hielo-input-clearable');
  expect(body({ clearLabel: '  ' })).toBe(omitted);
});

it('moves the native field caption without changing the textbox or its validation', () => {
  const regular = body({ controlId: 'archive-key' });
  const compact = body({ controlId: 'archive-key', inlineLabel: true });
  expect(compact).toContain('hielo-form-field--inline');
  expect(compact).toContain('hielo-form-field__inline-control');
  expect(compact.match(/<label\b[^>]*for="archive-key"[^>]*>Object prefix<\/label>/g)).toHaveLength(
    1,
  );
  expect(compact.match(/<input\b[^>]*>/)?.[0]).toBe(regular.match(/<input\b[^>]*>/)?.[0]);
  expect(compact.replace(/ hielo-form-field--inline| hielo-form-field__inline-control/g, '')).toBe(
    regular,
  );
});

it('offers a non-submitting Clear button after text the user may edit', () => {
  const html = body({ clearLabel: 'Clear prefix' });
  expect(html).toMatch(
    /<div class="hielo-input-clearable">\s*<input[^>]*>\s*<button[^>]*type="button"[^>]*>[\s\S]*?Clear prefix[\s\S]*?<\/button>\s*<\/div>/,
  );
  expect(html.match(/<input[^>]*>/)?.[0]).toBe(BASELINE);
});

it('offers no Clear button while there is no text', () => {
  expect(body({ clearLabel: 'Clear prefix', value: '' })).not.toContain('<button');
});

it('renders both authored sides around one native textbox and before Clear', () => {
  const html = body({ leading: true, trailing: true, clearLabel: 'Clear prefix' });
  expect(controlContents(html), 'authored content brackets the native input before Clear').toEqual([
    '<b>Archive</b>',
    BASELINE,
    '<i>readable path</i>',
    '<button',
  ]);
});

it('renders only the leading side and preserves native RDFa prefix on the textbox', () => {
  const prefix = 'dc: https://purl.org/dc/terms/';
  const contents = controlContents(body({ leading: true, prefix }))?.map((element) =>
    element.startsWith('<input') ? { rdfa: element.match(/\sprefix="([^"]*)"/)?.[1] } : element,
  );
  expect(contents, 'native RDFa reaches the adorned textbox').toEqual([
    '<b>Archive</b>',
    { rdfa: prefix },
  ]);
});

it('renders only the trailing side when no prefix snippet is supplied', () => {
  expect(
    controlContents(body({ trailing: true })),
    'only the trailing side follows the textbox',
  ).toEqual([BASELINE, '<i>readable path</i>']);
});

it('keeps the explicit field label, description, and error attached to the adorned textbox', () => {
  const html = body({ leading: true, controlId: 'archive-key' });
  const textbox = html.match(/<input[^>]*>/)?.[0];
  expect(
    {
      labelTarget: html.match(/<label[^>]*\sfor="([^"]*)"[^>]*>Object prefix<\/label>/)?.[1],
      textboxId: textbox?.match(/\sid="([^"]*)"/)?.[1],
      describedBy: textbox?.match(/\saria-describedby="([^"]*)"/)?.[1],
      invalid: textbox?.match(/\saria-invalid="([^"]*)"/)?.[1],
    },
    'textbox keeps the explicit label target',
  ).toEqual({
    labelTarget: 'archive-key',
    textboxId: 'archive-key',
    describedBy: 's1-description s1-message',
    invalid: 'true',
  });
});
