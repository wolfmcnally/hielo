import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';

import Probe, { type Bare } from './FormProbe.svelte';

// The field contract on the server: the label and descriptions a FormField wires to its one
// control, for single and group controls, and the refusal of a control with no field.

type Props = NonNullable<Parameters<typeof render<typeof Probe>>[1]>['props'];
// Markup without comments, inter-tag whitespace or Svelte's scoping classes.
const html = (props: Props) =>
  render(Probe, { props })
    .body.replace(/<!--[^]*?-->/g, '')
    .replace(/>\s+</g, '><')
    .replace(/ svelte-\w+/g, '');
// A tag's attribute, or null; the tag is found by a fragment of it.
const attribute = (markup: string, tag: string, name: string) => {
  const found = new RegExp(`<[^>]*${tag}[^>]*>`).exec(markup)?.[0];
  return found === undefined
    ? undefined
    : (new RegExp(` ${name}="([^"]*)"`).exec(found)?.[1] ?? null);
};
// The plain text of the element with an id, its own and its descendants'.
const text = (markup: string, id: string) => {
  const start = markup.indexOf(`id="${id}"`);
  if (start < 0) return `missing ${id}`;
  const open = markup.lastIndexOf('<', start);
  const name = /^<(\w+)/.exec(markup.slice(open))![1]!;
  let depth = 0;
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, 'g');
  tags.lastIndex = open;
  for (let match = tags.exec(markup); match; match = tags.exec(markup)) {
    depth += match[1] ? -1 : 1;
    if (depth === 0) {
      return markup
        .slice(open, match.index)
        .replace(/<[^>]*>/g, '')
        .trim();
    }
  }
  return `unclosed ${id}`;
};
const described = (markup: string, tag: string) =>
  (attribute(markup, tag, 'aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => text(markup, id));

describe('the field contract on the server', () => {
  it('labels a control and describes it by only the parts shown, an error invalidating it', () => {
    const full = html({
      probe: 'input',
      description: 'Lowercase',
      constraint: 'Up to 63 characters',
      error: 'Name is taken',
    });
    const id = attribute(full, 'class="hielo-input"', 'id');
    expect(text(full, attribute(full, `for="${id}"`, 'id')!)).toBe('Name');
    expect(described(full, 'class="hielo-input"')).toEqual([
      'Lowercase',
      'Up to 63 characters',
      'Name is taken',
    ]);
    expect(attribute(full, 'class="hielo-input"', 'aria-invalid')).toBe('true');
    // The message's icon names its severity, which its text alone does not.
    expect(full).toContain('role="img" aria-label="Error"');

    // A warning describes without invalidating; parts not shown are not named.
    const warned = html({ probe: 'input', warning: 'Looks like a typo' });
    expect(described(warned, 'class="hielo-input"')).toEqual(['Looks like a typo']);
    expect(attribute(warned, 'class="hielo-input"', 'aria-invalid')).toBeNull();
    expect(warned).toContain('role="img" aria-label="Warning"');
    expect(
      attribute(html({ probe: 'input' }), 'class="hielo-input"', 'aria-describedby'),
    ).toBeNull();
  });

  it('describes the input with count text separately from validation', () => {
    const markup = html({
      probe: 'input',
      constraint: 'Up to 63 characters',
      characterCountText: '1 of 63 characters',
      warning: 'Looks like a typo',
    });
    const input = 'class="hielo-input"';
    const count = 'class="hielo-form-field__character-count"';
    expect(described(markup, input)).toEqual([
      'Up to 63 characters',
      '1 of 63 characters',
      'Looks like a typo',
    ]);
    expect(attribute(markup, count, 'aria-live')).toBeNull();
    expect(attribute(markup, input, 'aria-invalid')).toBeNull();
    const empty = html({ probe: 'input', characterCountText: '', error: 'Name is taken' });
    expect(described(empty, input)).toEqual(['Name is taken']);
    expect(attribute(empty, count, 'id')).toBeUndefined();
    expect(attribute(empty, input, 'aria-invalid')).toBe('true');
  });

  it('puts a help button beside, and outside, the native label or group caption', () => {
    const help = '<button type="button">Field help</button>';
    const single = html({
      probe: 'input',
      withInfo: true,
      description: 'Lowercase',
      constraint: 'Up to 63 characters',
      characterCountText: '1 of 63 characters',
      error: 'Name is taken',
    });
    const input = 'class="hielo-input"';
    const id = attribute(single, input, 'id');
    expect(single).toContain(`for="${id}">Name</label>${help}`);
    expect(described(single, input)).toEqual([
      'Lowercase',
      'Up to 63 characters',
      '1 of 63 characters',
      'Name is taken',
    ]);
    const grouped = html({ probe: 'groups', withInfo: true });
    const group = 'role="radiogroup"';
    const labelId = attribute(grouped, group, 'aria-labelledby');
    expect(grouped).toContain(`id="${labelId}">Region</span>${help}`);
    expect(described(grouped, group)).toEqual(['Where data lives']);
    expect(html({ probe: 'input' })).not.toContain('hielo-form-field__label-row');
  });

  it('names group controls by the field label, with radios grouped and the value chosen', () => {
    const markup = html({ probe: 'groups', error: 'Choose a region', warning: 'Costs more' });
    const radiogroup = 'role="radiogroup"';
    const labelledBy = attribute(markup, radiogroup, 'aria-labelledby')!;
    expect(text(markup, labelledBy)).toBe('Region');
    // A caption, not a label: a label's for can only name an input.
    expect(attribute(markup, `id="${labelledBy}"`, 'for')).toBeNull();
    expect(described(markup, radiogroup)).toEqual(['Where data lives', 'Choose a region']);
    expect(attribute(markup, radiogroup, 'aria-invalid')).toBe('true');
    const radios = [...markup.matchAll(/<input type="radio"[^>]*>/g)].map(([tag]) => [
      attribute(tag, 'radio', 'name'),
      attribute(tag, 'radio', 'value'),
      attribute(tag, 'radio', 'checked') !== null,
      attribute(tag, 'radio', 'required') !== null,
    ]);
    expect(radios).toEqual([
      ['region', 'eu', false, true],
      ['region', 'us', true, true],
    ]);
    expect(described(markup, 'value="us"')).toEqual(['Lowest latency here']);

    const group = 'role="group"';
    expect(text(markup, attribute(markup, group, 'aria-labelledby')!)).toBe('Features');
    // A group has no invalid state: its message describes it, with its severity named.
    expect(described(markup, group)).toEqual(['Optional extras', 'Costs more']);
    expect(attribute(markup, group, 'aria-invalid')).toBeNull();
  });

  it('keeps the field as the only name of a text control', () => {
    const markup = html({ probe: 'renamed' });
    for (const tag of ['class="hielo-input"', 'class="hielo-textarea"']) {
      expect([
        attribute(markup, tag, 'aria-label'),
        attribute(markup, tag, 'aria-labelledby'),
      ]).toEqual([null, null]);
    }
  });

  it('settles a slider on a fractional step at its end, shown in the locale and sent plainly', () => {
    const markup = html({ probe: 'slider' });
    const sliders = [...markup.matchAll(/<input type="range"[^>]*>/g)].map(([tag]) =>
      attribute(tag, 'range', 'value'),
    );
    expect(sliders).toEqual(['0.3', '0.3']);
    expect([...markup.matchAll(/<output[^>]*>([^<]*)<\/output>/g)].map(([, text]) => text)).toEqual(
      ['0.3', '0,3'],
    );
  });

  it('uses the same custom text for the visible and accessible settled slider value', () => {
    const markup = html({ probe: 'slider', formatValue: (value) => `${value * 100}% retained` });
    const range = 'type="range"[^>]* name="ratio"';
    expect(attribute(markup, range, 'value')).toBe('0.3');
    expect(attribute(markup, range, 'aria-valuetext')).toBe('30% retained');
    expect(markup).toMatch(/<output[^>]*>30% retained<\/output>/);
    expect(attribute(markup, 'type="range"[^>]* name="anteil"', 'aria-valuetext')).toBeNull();
  });

  it('renders secondary actions after the primary tab order and keeps both inside the form', () => {
    const both = html({
      probe: 'form',
      error: 'Check the form',
      withActions: true,
      withSecondaryActions: true,
    });
    expect(both).toMatch(
      /<form id="edit" method="get"[^>]*>.*Check the form.*<button type="submit">Save<\/button>.*<button type="reset">Reset<\/button>.*<\/form>/,
    );
    const primary = html({ probe: 'form', withActions: true });
    expect(primary).toContain(
      '<div class="hielo-form__actions"><button type="submit">Save</button></div>',
    );
    const secondary = html({ probe: 'form', withSecondaryActions: true });
    expect(secondary).toContain(
      '<div class="hielo-form__secondary-actions"><button type="reset">Reset</button></div>',
    );
    expect(secondary).not.toContain('hielo-form__primary-actions');
    expect(html({ probe: 'form' })).not.toContain('hielo-form__actions');
  });

  it.each([
    ['omitted', undefined],
    ['empty', ''],
    ['whitespace-only', ' \t '],
  ] as const)(
    'uses the active localized form error icon name when the override is %s',
    (_, label) => {
      const markup = html({
        probe: 'form',
        error: 'Check the form',
        ...(label === undefined ? {} : { errorIconAriaLabel: label }),
      });
      expect(attribute(markup, 'role="img"', 'aria-label'), 'Localized form error icon name').toBe(
        'Fehler',
      );
    },
  );

  it.each<Bare>(['Input', 'Textarea', 'RadioGroup', 'Toggle', 'Slider', 'ControlGroup'])(
    'refuses a %s outside a FormField, which would be unlabelled',
    (bare) => {
      expect(() => render(Probe, { props: { probe: 'bare', bare } }).body).toThrow(
        `${bare} must be inside a FormField, which labels it`,
      );
    },
  );

  it.each([
    ['input-in-group', 'Input needs a FormField without group, whose label is for one input'],
    ['radios-in-single', 'RadioGroup needs a FormField with group, which captions a group'],
  ] as const)('refuses %s, which would mislabel a control or share its id', (probe, message) => {
    expect(() => render(Probe, { props: { probe } }).body).toThrow(message);
  });
});
