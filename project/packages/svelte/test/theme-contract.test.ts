import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import {
  DENSITY_COMFORTABLE,
  fences,
  DENSITY_COMPACT,
  inventory,
  libRoot,
  publicTokens,
  sources,
  theme,
  THEME_DARK,
  THEME_LIGHT,
  tokensFor,
  type Scope,
} from './theme-tokens.js';

// The public token contract: theme.css declares the public tokens, the Theming page catalogs
// them, and component source uses only those or its own `--_hielo-*` plumbing.

const tokens = publicTokens();
const project = new URL('../../../', import.meta.url);
const catalogText = readFileSync(new URL('docs/src/foundations/theming.md', project), 'utf8');

// The media conditions that adjust a token, as the catalog names them.
const ADJUSTMENTS: Record<string, { label: string; scope: Scope; selectors: string[] }> = {
  '(pointer: coarse)': { label: 'coarse pointer', scope: 'global', selectors: [':root'] },
  '(prefers-contrast: more)': {
    label: 'more contrast',
    scope: 'theme',
    selectors: [':root', '[data-hielo-theme]'],
  },
  '(forced-colors: active)': {
    label: 'forced colours',
    scope: 'theme',
    selectors: [':root', '[data-hielo-theme]'],
  },
  '(prefers-reduced-motion: reduce)': {
    label: 'reduced motion',
    scope: 'global',
    selectors: [':root'],
  },
};

// The exact selector list of each unconditional rule: :root carries the light theme, the
// comfortable density and the global tokens, so a page with no attribute has every default.
const VARIANTS: [string, string[]][] = [
  [THEME_LIGHT, [':root', THEME_LIGHT]],
  [THEME_DARK, [THEME_DARK]],
  [DENSITY_COMFORTABLE, [':root', DENSITY_COMFORTABLE]],
  [DENSITY_COMPACT, [DENSITY_COMPACT]],
];

const SYSTEM_COLOURS = new Set([
  'Highlight',
  'HighlightText',
  'CanvasText',
  'ButtonText',
  'Canvas',
]);
const REFERENCE = /^var\((--hielo-[\w-]+)\)$/;
const LENGTH = String.raw`(?:0|-?\d*\.?\d+(?:px|rem))`;
const TYPES: Record<string, (value: string) => boolean> = {
  colour: (value) =>
    /^#[0-9a-f]{6}$/i.test(value) ||
    /^rgb\(\d+ \d+ \d+ \/ \d+%\)$/.test(value) ||
    SYSTEM_COLOURS.has(value),
  length: (value) => /^\d*\.?\d+(px|rem)$/.test(value),
  duration: (value) => /^\d+ms$/.test(value),
  number: (value) => /^\d*\.?\d+$/.test(value),
  'font list': (value) =>
    value.split(',').every((family) => /^\s*('[^']+'|[\w-]+)\s*$/.test(family)),
  // Offsets and blur are lengths (a nonzero unitless offset is invalid), then a colour.
  shadow: (value) =>
    value
      .split(/,(?![^(]*\))/)
      .every((layer) =>
        new RegExp(
          String.raw`^\s*${LENGTH}(\s+${LENGTH}){1,3}\s+rgb\(\d+ \d+ \d+ \/ \d+%\)\s*$`,
        ).test(layer),
      ),
  scheme: (value) => value === 'light' || value === 'dark',
};

interface Row {
  token: string;
  type: string;
  defaults: string[];
  adjusted: string;
}

// A catalog table: the rows under a third-level heading, keyed by the token in backticks.
function table(heading: string, defaults: number): Map<string, Row> {
  const start = catalogText.indexOf(`\n### ${heading}\n`);
  expect(start, `the catalog has no "${heading}" table`).toBeGreaterThanOrEqual(0);
  const rest = catalogText.slice(start + heading.length + 6);
  const end = rest.search(/\n#{2,3} /);
  const rows = new Map<string, Row>();
  for (const line of (end < 0 ? rest : rest.slice(0, end)).split('\n')) {
    const cells = line
      .split(/(?<!\\)\|/)
      .slice(1, -1)
      .map((cell) => cell.trim());
    const token = /^`(--hielo-[\w-]+)`$/.exec(cells[0] ?? '')?.[1];
    if (!token) continue;
    const code = (cell: string) => cell.replace(/^`|`$/g, '');
    rows.set(token, {
      token,
      type: cells[2]!,
      defaults: cells.slice(3, 3 + defaults).map(code),
      adjusted: cells[3 + defaults] ?? '',
    });
  }
  return rows;
}

const catalog: Record<Scope, Map<string, Row>> = {
  theme: table('Theme tokens', 2),
  density: table('Density tokens', 2),
  global: table('Global tokens', 1),
};

describe('the public tokens in theme.css', () => {
  const names = (selector: string) => [...tokensFor(theme, selector).keys()].sort();

  it('declares every theme token in both themes and every density token in both densities', () => {
    // A token defined for one variant silently keeps another variant's value inside it.
    expect(names(THEME_DARK)).toEqual(names(THEME_LIGHT));
    expect(names(DENSITY_COMPACT)).toEqual(names(DENSITY_COMFORTABLE));
  });

  it('declares each variant on exactly its own selectors, with the defaults on :root', () => {
    // Without :root on the light or comfortable rule, a page with no attribute loses every
    // theme or density value.
    for (const declaration of theme) {
      if (declaration.media !== undefined || !declaration.name.startsWith('--')) continue;
      const variant = VARIANTS.find(([selector]) => declaration.selectors.includes(selector));
      expect(declaration.selectors, `${declaration.name} selectors`).toEqual(
        variant ? variant[1] : [':root'],
      );
    }
  });

  it('adjusts a token only under a known preference, on its scope, at its selectors', () => {
    for (const declaration of theme) {
      if (declaration.media === undefined || !declaration.name.startsWith('--')) continue;
      const adjustment = ADJUSTMENTS[declaration.media];
      expect(adjustment, `unknown condition ${declaration.media}`).toBeDefined();
      expect(tokens.get(declaration.name), `${declaration.name} under ${declaration.media}`).toBe(
        adjustment!.scope,
      );
      expect(declaration.selectors, `${declaration.name} under ${declaration.media}`).toEqual(
        adjustment!.selectors,
      );
    }
  });

  it('gives every token a value of the type its catalog row states', () => {
    // A mistyped value (`16` for `16px`) makes the browser drop the declaration.
    for (const declaration of theme) {
      if (!declaration.name.startsWith('--')) continue;
      const row = catalog[tokens.get(declaration.name)!].get(declaration.name);
      expect(row, `${declaration.name} has no catalog row`).toBeDefined();
      const valid = TYPES[row!.type];
      expect(valid, `${declaration.name}: unknown type "${row!.type}"`).toBeDefined();
      // A reference to another token takes that token's type.
      const referenced = REFERENCE.exec(declaration.value)?.[1];
      if (referenced) {
        const target = catalog[tokens.get(referenced)!]?.get(referenced);
        expect(target?.type, `${declaration.name}: ${declaration.value}`).toBe(row!.type);
      } else {
        expect(valid!(declaration.value), `${declaration.name}: ${declaration.value}`).toBe(true);
      }
    }
  });
});

describe('the catalog on the Theming page', () => {
  const unconditional = (selector: string) => tokensFor(theme, selector);
  const variants: Record<Scope, Map<string, string>[]> = {
    theme: [unconditional(THEME_LIGHT), unconditional(THEME_DARK)],
    density: [unconditional(DENSITY_COMFORTABLE), unconditional(DENSITY_COMPACT)],
    global: [unconditional(':root')],
  };

  it.each(['theme', 'density', 'global'] as const)(
    'lists exactly the %s tokens with their declared defaults',
    (scope) => {
      const declared = [...tokens].filter(([, s]) => s === scope).map(([name]) => name);
      expect([...catalog[scope].keys()].sort()).toEqual(declared.sort());
      for (const [name, row] of catalog[scope]) {
        expect(row.defaults, `${name} defaults`).toEqual(
          variants[scope].map((values) => values.get(name)),
        );
      }
    },
  );

  it('names every preference adjustment, and only those', () => {
    // A conditional value reported as a default, or a documented adjustment that no longer
    // exists, both mislead an application that sets the token.
    const expected = new Map<string, string[]>();
    for (const declaration of theme) {
      if (declaration.media === undefined || !declaration.name.startsWith('--')) continue;
      const entry = `${ADJUSTMENTS[declaration.media]!.label}: \`${declaration.value}\``;
      const list = expected.get(declaration.name) ?? [];
      if (!list.includes(entry)) list.push(entry);
      expected.set(declaration.name, list);
    }
    for (const scope of ['theme', 'global'] as const) {
      for (const [name, row] of catalog[scope]) {
        const documented = row.adjusted === '' ? [] : row.adjusted.split('; ');
        expect(documented.sort(), `${name} adjustments`).toEqual((expected.get(name) ?? []).sort());
      }
    }
  });
});

describe('custom properties in component source', () => {
  const files = sources(libRoot, ['.svelte', '.ts', '.css']).filter(
    ([path]) => path !== 'theme.css',
  );
  const sites = files.map(([path, text]) => inventory(path, text));
  const definitions = sites.flatMap((site) => site.definitions);
  const reads = sites.flatMap((site) => site.reads);
  const every = sites.flatMap((site) => [
    ...site.definitions,
    ...site.removals,
    ...site.reads,
    ...site.names,
  ]);

  it('are public tokens or private --_hielo-* plumbing with a definition and a reader', () => {
    // An unprefixed private pair, plumbing under the public prefix, a misspelt token in a list
    // of names, or an orphaned private name all blur which properties an application may set.
    const problems: string[] = [];
    for (const { file, name } of every) {
      if (tokens.has(name)) continue;
      if (!name.startsWith('--_hielo-')) {
        problems.push(`${file}: ${name} is neither a public token nor --_hielo-*`);
      } else if (
        !definitions.some((site) => site.name === name) ||
        !reads.some((site) => site.name === name)
      ) {
        problems.push(`${file}: ${name} is private but not both defined and read`);
      }
    }
    expect([...new Set(problems)]).toEqual([]);
  });

  it('never define a public token', () => {
    // Components read tokens; defining one would override an application's value. (The drag
    // label names tokens to carry their computed values from its region, which is not this.)
    expect(definitions.filter((site) => tokens.has(site.name))).toEqual([]);
  });
});

describe('custom properties outside the library', () => {
  const playground = sources(new URL('apps/playground/src/', project), [
    '.svelte',
    '.ts',
    '.css',
  ]).map(([path, text]) => inventory(`playground/${path}`, text));
  // A chapter's code blocks: its prose may mention a property without using it.
  const docs = sources(new URL('docs/src/', project), ['.md']).map(([path, text]) =>
    inventory(`docs/${path}`, fences(text)),
  );
  const all = [...playground, ...docs];

  it('read only declared public tokens', () => {
    // A misspelt or undeclared token silently falls back, and an override never reaches it.
    const unknown = all
      .flatMap((site) => site.reads)
      .filter((site) => site.name.startsWith('--hielo-') && !tokens.has(site.name));
    expect(unknown).toEqual([]);
  });

  it('never use private plumbing', () => {
    const leaked = all
      .flatMap((site) => [...site.definitions, ...site.removals, ...site.reads, ...site.names])
      .filter((site) => site.name.startsWith('--_hielo-'));
    expect(leaked).toEqual([]);
  });
});
