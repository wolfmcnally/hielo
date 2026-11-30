import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  contrast,
  parseCss,
  resolveColour,
  theme,
  THEME_DARK,
  THEME_LIGHT,
  tokensFor,
} from './theme-tokens.js';

// Checks the palettes' colour pairs as components draw them (WCAG 2.2 AA): 4.5:1 for text, 3:1
// for control boundaries and the focus indicator. The default palettes, and the documented
// Harbour override merged over each, so the manual never teaches an inaccessible override.

const TEXT = 4.5;
const GRAPHIC = 3;
const surfaces = ['background', 'surface', 'surface-raised', 'surface-hover'];
const pairs: [string, string, number][] = [
  ...surfaces.flatMap((s): [string, string, number][] => [
    ['text', s, TEXT],
    ['text-secondary', s, TEXT],
  ]),
  ['text-on-accent', 'accent', TEXT],
  ['text-on-accent', 'accent-hover', TEXT],
  // Accent as text: the tree's load-more row, on the page behind the tree's transparent rows
  // and on the surfaces and hover it may sit on.
  ...['background', 'surface', 'surface-raised', 'surface-hover'].map(
    (s): [string, string, number] => ['accent', s, TEXT],
  ),
  ...['success', 'error', 'warning', 'info', 'neutral'].flatMap(
    (status): [string, string, number][] => [
      [`status-${status}`, 'surface', TEXT],
      [`status-${status}`, 'surface-raised', TEXT],
    ],
  ),
  // Error text on the tree's page background and hovered or selected rows.
  ['status-error', 'background', TEXT],
  ['status-error', 'surface-hover', TEXT],
  ...['background', 'surface', 'surface-raised'].flatMap((s): [string, string, number][] => [
    ['border-control', s, GRAPHIC],
    ['focus-ring', s, GRAPHIC],
  ]),
  // An inset ring on a focused menu item or active filter option, drawn over its hover surface.
  ['focus-ring', 'surface-hover', GRAPHIC],
  // A hovered secondary button's border against its own hover fill.
  ['border-control', 'surface-hover', GRAPHIC],
];

const example = parseCss(
  readFileSync(
    new URL('../../../apps/playground/src/primitives/theming-example.css', import.meta.url),
    'utf8',
  ),
);
const BRAND = '.hielo-example-brand';
// The Harbour colours apply while forced colours are off.
const harbour = (selector: string) =>
  new Map(
    example
      .filter((d) => d.media === '(forced-colors: none)' && d.selectors.includes(selector))
      .map((d) => [d.name, d.value]),
  );

describe.each([
  ['default light', tokensFor(theme, THEME_LIGHT)],
  ['default dark', tokensFor(theme, THEME_DARK)],
  [
    'Harbour light',
    new Map([...tokensFor(theme, THEME_LIGHT), ...harbour(`${BRAND}${THEME_LIGHT}`)]),
  ],
  ['Harbour dark', new Map([...tokensFor(theme, THEME_DARK), ...harbour(`${BRAND}${THEME_DARK}`)])],
])('the %s palette', (_name, tokens) => {
  it.each(pairs)('draws %s on %s with enough contrast', (foreground, background, minimum) => {
    const ratio = contrast(
      resolveColour(tokens, `--hielo-color-${foreground}`),
      resolveColour(tokens, `--hielo-color-${background}`),
    );
    expect(ratio).toBeGreaterThanOrEqual(minimum);
  });
});

it('the Harbour override sets colours in both themes', () => {
  // Without its rules the Harbour rows above would only re-check the default palettes.
  expect(harbour(`${BRAND}${THEME_LIGHT}`).size).toBeGreaterThan(0);
  expect([...harbour(`${BRAND}${THEME_DARK}`).keys()]).toEqual([
    ...harbour(`${BRAND}${THEME_LIGHT}`).keys(),
  ]);
});
