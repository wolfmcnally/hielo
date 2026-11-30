import { render } from 'svelte/server';
import { expect, it } from 'vitest';

import Probe from './MenuTriggerProbe.svelte';

// Each trigger button with its content, in source order, without hydration comments.
const triggers = () =>
  render(Probe)
    .body.replace(/<!--[^>]*-->/g, '')
    .match(/<button[^>]*-trigger"[\s\S]*?<\/button>/g)!;

it('an icon trigger is the icon-only button, named by its undrawn label, with no chevron', () => {
  const icon = triggers()[0]!;
  const button = /<button[^>]*>/.exec(icon)![0];
  expect(button, 'the icon-only shape').toContain('hielo-button--icon');
  expect(button, 'the label names the trigger').toContain('aria-label="Pen tools"');
  expect(icon, 'the label is not drawn').not.toContain('hielo-button__label');
  expect(icon.match(/<svg/g), 'one glyph and no chevron').toHaveLength(1);
});

it('a swatch trigger draws a hidden colour square and takes the fuller ariaLabel', () => {
  const swatch = triggers()[1]!;
  const button = /<button[^>]*>/.exec(swatch)![0];
  expect(button, 'ariaLabel wins over the label').toContain('aria-label="Ink colour, blue"');
  expect(swatch, 'a hidden square in the given colour').toMatch(
    /<span class="hielo-menu__swatch[^"]*" aria-hidden="true" style="background-color: #0969da;"><\/span>/,
  );
  expect(swatch, 'no chevron').not.toContain('<svg');
});

it('a text trigger keeps its drawn label and chevron and no aria-label', () => {
  const text = triggers()[2]!;
  const button = /<button[^>]*>/.exec(text)![0];
  expect(button, 'the normal style').toContain('hielo-button--normal');
  expect(button, 'no aria-label without ariaLabel').not.toContain('aria-label=');
  expect(text, 'the drawn label').toMatch(/<span class="hielo-button__label[^"]*">Actions /);
  expect(text.match(/<svg/g), 'the chevron').toHaveLength(1);
});

it('serializes canonical trigger and grouped item paint without rounding or rewriting CSS strings', () => {
  const body = render(Probe).body;
  const adaptive = /<button[^>]*aria-label="Adaptive ink"[^>]*>[\s\S]*?<\/button>/.exec(body)![0];
  const fixed = /<button[^>]*aria-label="Fixed ink"[^>]*>[\s\S]*?<\/button>/.exec(body)![0];
  const item = (id: string) => body.split(`data-item-id="${id}"`)[1]!.split('</div>')[0]!;
  const light = 'rgb(31.875 127.5 191.25 / 0.37123456)';
  const dark = 'rgb(63.75 95.625 223.125 / 0.63987654)';

  for (const markup of [adaptive, item('adaptive'), item('bar-adaptive')]) {
    expect(markup).toContain('hielo-menu__swatch--adaptive');
    expect(markup).toContain(`--_hielo-swatch-light: ${light};`);
    expect(markup).toContain(`--_hielo-swatch-dark: ${dark};`);
    expect(markup).not.toContain('background-color:');
  }
  for (const markup of [fixed, item('fixed')]) {
    expect(markup).toContain(`background-color: ${dark};`);
    expect(markup).not.toContain('hielo-menu__swatch--adaptive');
  }
  expect(item('variable')).toContain('background-color: var(--ink);');
  expect(item('system')).toContain('background-color: ButtonText;');
  expect(body).toMatch(/<button[^>]*class="hielo-menu__bar-item[^"]*"[^>]*>Swatches<\/button>/);
});
