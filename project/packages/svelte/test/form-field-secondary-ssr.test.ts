import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import FormFieldSecondaryProbe from './FormFieldSecondaryProbe.svelte';

it('renders primary and secondary inputs with separate field labels and validation', () => {
  const { body } = render(FormFieldSecondaryProbe);
  const primary = body.match(/<input[^>]*id="host"[^>]*>/)?.[0];
  const secondary = body.match(/<input[^>]*id="region"[^>]*>/)?.[0];
  expect(body).toContain('for="host">Host</label>');
  expect(body).toContain('for="region">Region</label>');
  expect(primary).toContain('aria-invalid="true"');
  expect(secondary).not.toContain('aria-invalid');
  const describedBy = (input: string | undefined) =>
    input?.match(/aria-describedby="([^"]+)"/)?.[1]?.split(' ') ?? [];
  expect(describedBy(primary)).toHaveLength(2);
  expect(describedBy(secondary)).toHaveLength(1);
  expect(new Set([...describedBy(primary), ...describedBy(secondary)]).size).toBe(3);
});

it('rejects a Hielo secondary input without its own FormField', () => {
  expect(
    () => render(FormFieldSecondaryProbe, { props: { attemptWithoutLabel: true } }).body,
  ).toThrow('Input must be inside a FormField, which labels it');
});

it('applies the full-width stacking class only when requested', () => {
  expect(render(FormFieldSecondaryProbe).body).not.toContain('hielo-form-field__controls--stretch');
  const { body } = render(FormFieldSecondaryProbe, { props: { initiallyStretched: true } });
  expect(body).toContain('hielo-form-field__controls--stretch');
  expect(body).toContain('for="host">Host</label>');
  expect(body).toContain('for="region">Region</label>');
});
