import type { ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import RadioGroupProbe from './RadioGroupProbe.svelte';

const markup = (props: ComponentProps<typeof RadioGroupProbe> = {}) =>
  render(RadioGroupProbe, { props }).body;

function group(body: string) {
  const tag = /<div role="radiogroup"[^>]*>/.exec(body)![0];
  const read = (name: string) => new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1];
  return {
    readonly: read('aria-readonly'),
    required: read('aria-required'),
    controls: read('aria-controls'),
    label: read('aria-label'),
    labelledby: read('aria-labelledby'),
    describedby: read('aria-describedby'),
    id: read('id'),
  };
}

// Whether each radio, in order, carries the attribute.
const radios = (body: string, attribute: 'checked' | 'disabled' | 'required') =>
  [...body.matchAll(/<input type="radio"[^>]*>/g)].map(([tag]) => tag.includes(` ${attribute}`));

it('changes only the group layout class when direction is horizontal', () => {
  const vertical = markup();
  const horizontal = markup({ direction: 'horizontal' });
  expect(horizontal).toContain(' hielo-radio-group--horizontal');
  expect(horizontal.replace(' hielo-radio-group--horizontal', '')).toBe(vertical);
});

it('keeps every radio enabled and required, with no read-only or controls wiring, by default', () => {
  const body = markup();
  expect(group(body)).toMatchObject({
    readonly: undefined,
    required: 'true',
    controls: undefined,
    label: undefined,
  });
  expect(radios(body, 'disabled')).toEqual([false, false, false]);
  expect(radios(body, 'required')).toEqual([true, true, true]);
});

it('keeps only the chosen radio enabled when read-only, and drops required', () => {
  const body = markup({ readonly: true, value: 'eu-west' });
  expect(group(body)).toMatchObject({ readonly: 'true', required: undefined, controls: undefined });
  expect(radios(body, 'checked')).toEqual([false, true, false]);
  expect(radios(body, 'disabled')).toEqual([true, false, true]);
  expect(radios(body, 'required')).toEqual([false, false, false]);
});

it('leaves no radio available when read-only with nothing chosen, or when also disabled', () => {
  const unchosen = markup({ readonly: true, value: 'none' });
  expect(group(unchosen).readonly).toBe('true');
  expect(radios(unchosen, 'checked')).toEqual([false, false, false]);
  expect(radios(unchosen, 'disabled')).toEqual([true, true, true]);
  const both = markup({ readonly: true, disabled: true });
  expect(group(both).readonly).toBeUndefined();
  expect(radios(both, 'disabled')).toEqual([true, true, true]);
});

it('names the controlled elements on the group, not on its radios', () => {
  const body = markup({ ariaControls: 'detail summary' });
  expect(group(body).controls).toBe('detail summary');
  expect(body.match(/aria-controls/g)).toHaveLength(1);
});

it('names a group without a field by its ariaLabel, with no field wiring', () => {
  const body = markup({ bare: true, ariaLabel: 'Sort order' });
  expect(group(body)).toMatchObject({
    required: 'true',
    label: 'Sort order',
    labelledby: undefined,
    describedby: undefined,
    id: undefined,
  });
  expect(body).not.toContain('aria-invalid');
});

it('refuses a blank ariaLabel outside a FormField, which would leave the group unnamed', () => {
  for (const ariaLabel of ['', '  ']) {
    expect(
      () => markup({ bare: true, ariaLabel, id: 'sort-order' }),
      'a blank ariaLabel must refuse',
    ).toThrow('RadioGroup outside a FormField needs a nonblank ariaLabel');
  }
});

it('sets a standalone root ID without changing the generated radio wiring', () => {
  const props = { bare: true, ariaLabel: 'Sort order' };
  const omitted = markup(props);
  const addressed = markup({ ...props, id: 'region-preference' });
  expect(group(addressed).id, 'standalone group root ID').toBe('region-preference');
  expect(
    addressed.replace(/(<div role="radiogroup"[^>]*?) id="region-preference"/, '$1'),
    'standalone root ID preserves the radio wiring',
  ).toBe(omitted);
  expect(markup({ ...props, id: '' }), 'empty standalone ID omits the attribute').toBe(omitted);
});

it('refuses an ariaLabel inside a FormField, whose caption already names the group', () => {
  expect(() => markup({ ariaLabel: 'Sort order' }), 'an ariaLabel in a field must refuse').toThrow(
    'RadioGroup takes ariaLabel only outside a FormField, whose caption names it',
  );
});
