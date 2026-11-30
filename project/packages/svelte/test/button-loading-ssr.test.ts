import { createRawSnippet } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Button from '../src/lib/primitives/Button.svelte';

const children = createRawSnippet(() => ({ render: () => '<span>Save report</span>' }));

it('keeps the label and disabled description distinct from the pending live announcement', () => {
  const { body } = render(Button, {
    props: {
      children,
      disabled: true,
      disabledReason: 'Choose a report first',
      loading: true,
      loadingDescription: 'Saving report',
      'aria-describedby': 'save-help',
      type: 'submit',
    },
  });

  const button = body.match(/<button[^>]*>.*?<\/button>/s)?.[0];
  expect(button).toContain('type="submit"');
  expect(button).toContain('aria-busy="true"');
  expect(button).toContain('aria-disabled="true"');
  expect(button).not.toMatch(/\sdisabled(?:[\s=>])/);
  expect(button).toMatch(/aria-describedby="save-help ([^" ]+-reason)"/);
  const reasonId = button?.match(/aria-describedby="save-help ([^" ]+-reason)"/)?.[1];
  expect(body).toContain(`id="${reasonId}">Choose a report first</span>`);
  expect(button).toContain('Save report');
  expect(body).toMatch(/aria-live="polite" aria-atomic="true">\s*<\/span>/);
  expect(body).not.toContain('Saving report');
});

it('primes the live region before loading only when a message is supplied', () => {
  const configured = render(Button, {
    props: { children, loadingDescription: 'Saving report' },
  }).body;
  expect(configured).toMatch(/aria-live="polite" aria-atomic="true">\s*<\/span>/);
  expect(configured).not.toContain('aria-busy');

  for (const loadingDescription of [undefined, '   ']) {
    const ordinary = render(Button, {
      props: { children, loading: true, loadingDescription },
    }).body;
    expect(ordinary).not.toContain('aria-live');
    expect(ordinary).not.toContain('loadingDescription');
  }
});

it('positions only an icon accompanying a label and preserves the loading replacement', () => {
  const icon = createRawSnippet(() => ({
    render: () => '<span aria-hidden="true">⇥</span>',
  }));
  const props = { children, icon, iconAlign: 'end' } as const;
  const trailing = render(Button, { props }).body;
  expect(trailing).toContain('hielo-button--icon-end');
  expect(trailing).not.toContain('iconAlign=');

  const loading = render(Button, { props: { ...props, loading: true } }).body;
  expect(loading).toContain('hielo-spinner');
  expect(loading).not.toContain('⇥');
  expect(loading).not.toContain('hielo-button--icon-end');

  const standalone = render(Button, {
    props: { variant: 'icon', icon, ariaLabel: 'Forward', iconAlign: 'end' },
  }).body;
  expect(standalone).toContain('aria-label="Forward"');
  expect(standalone).not.toContain('hielo-button--icon-end');
});

it('fills its container only when asked and keeps the prop off the native button', () => {
  const full = render(Button, { props: { children, fullWidth: true } }).body;
  const native = full.match(/<button[^>]*>/)?.[0];
  expect(native).toContain('hielo-button--full-width');
  expect(native).not.toMatch(/\sfullwidth[\s=>]/i);

  const ordinary = render(Button, { props: { children } }).body;
  expect(ordinary).not.toContain('hielo-button--full-width');
});

it('marks only a no-wrap button and never forwards noWrap as a native attribute', () => {
  const native = render(Button, { props: { children, noWrap: true } }).body.match(
    /<button[^>]*>/,
  )?.[0];
  expect(native).toContain('hielo-button--no-wrap');
  expect(native).not.toMatch(/\snowrap[\s=>]/i);

  const ordinary = render(Button, { props: { children } }).body;
  expect(ordinary).not.toContain('hielo-button--no-wrap');
});
