// The manual's component graph: the generator run as the root tool runs it (the CLI) against
// small workspaces each case writes, and its layout and one-hop relations on this workspace.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import {
  execute,
  fullBands,
  GEOMETRY,
  inventory,
  place,
  Refusal,
  verify,
} from '../scripts/component-graph.mjs';

const workspace = fileURLToPath(new URL('..', import.meta.url));
const script = join(workspace, 'scripts', 'component-graph.mjs');
const roots = [];
const LIB = 'packages/svelte/src/lib';
const PARTS = 'docs/src/parts.md';

// Panel imports Glyph under a local name and Toolbar, and reaches Lone only through a helper
// module; Glyph's prop type is exported, which does not make Glyph public.
const FILES = {
  'tsconfig.base.json': JSON.stringify({
    compilerOptions: {
      verbatimModuleSyntax: true,
      paths: {
        '@wolfmcnally/hielo-core': ['./packages/core/src/index.ts'],
        '@wolfmcnally/hielo': [`./${LIB}/index.ts`],
      },
    },
  }),
  'packages/core/src/index.ts': 'export const core = 1;\n',
  [`${LIB}/index.ts`]: [
    "export { default as Panel } from './Panel.svelte';",
    "export { default as Toolbar } from './Toolbar.svelte';",
    "export type { GlyphProps } from './Glyph.svelte';",
    '',
  ].join('\n'),
  [`${LIB}/Panel.svelte`]: [
    '<script lang="ts">',
    "  import Body from './Glyph.svelte';",
    "  import Toolbar from './Toolbar.svelte';",
    "  import { helper } from './helper.js';",
    '</script>',
    '<Body /><Toolbar />{helper}',
    '',
  ].join('\n'),
  [`${LIB}/Toolbar.svelte`]:
    '<script lang="ts">\n  import Glyph from \'./Glyph.svelte\';\n</script>\n<Glyph />\n',
  [`${LIB}/Glyph.svelte`]:
    '<script lang="ts" module>\n  export type GlyphProps = { size: number };\n</script>\n<span>g</span>\n',
  [`${LIB}/helper.ts`]: "import Lone from './Lone.svelte';\nexport const helper = Lone ? 1 : 0;\n",
  [`${LIB}/Lone.svelte`]: '<p>lone</p>\n',
  [PARTS]: [
    '# Parts',
    '',
    'The public parts.',
    '',
    '## Panel',
    '',
    'A panel.',
    '',
    '<!-- hielo:component Panel -->',
    '',
    '## Toolbar',
    '',
    'A toolbar.',
    '',
    '<!-- hielo:component Toolbar -->',
    '',
    '## Notes',
    '',
    'Closing words.',
    '',
  ].join('\n'),
  'docs/src/internal.md': [
    '# Internal',
    '',
    'Glyph and Lone.',
    '',
    '<!-- hielo:component Glyph -->',
    '',
    '## Lone',
    '',
    'Alone.',
    '',
    '<!-- hielo:component Lone -->',
    '',
  ].join('\n'),
  'docs/src/architecture/component_dependencies.md':
    '# Dependencies\n\nIntro.\n\n<!-- hielo:graph slot full -->\n\n## Planned\n\n<!-- hielo:graph slot planned -->\n',
  'docs/src/architecture/component_roadmap.md':
    '# Roadmap\n\nIntro.\n\n<!-- hielo:graph slot roadmap -->\n',
};

const PLANNED = [{ name: 'Drawer', phase: 'drawers', title: 'Drawers', state: 'not-started' }];

function fixture(files = {}) {
  const root = mkdtempSync(join(tmpdir(), 'hielo-component-graph-'));
  roots.push(root);
  for (const [path, text] of Object.entries({ ...FILES, ...files })) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

function run(root, mode, planned = PLANNED) {
  return execute({ root, mode, planned });
}

function runCli(root, mode, planned = PLANNED, env = {}) {
  const file = join(root, 'planned.json');
  writeFileSync(file, JSON.stringify({ schema: 1, components: planned }));
  const result = spawnSync(
    process.execPath,
    [script, '--planned', file, `--${mode}`, '--root', root],
    { encoding: 'utf8', env: { ...process.env, ...env } },
  );
  return { status: result.status, output: result.stdout + result.stderr };
}

const read = (root, path) => readFileSync(join(root, path), 'utf8');
const edit = (root, path, change) => writeFileSync(join(root, path), change(read(root, path)));

/** A fixture whose manual has been written: the starting point of every drift case. */
function written(files) {
  const root = fixture(files);
  expect(run(root, 'write').status).toBe(0);
  expect(run(root, 'check')).toMatchObject({ status: 0 });
  return root;
}

// Each CLI case starts the generator several times, and each start loads the layout libraries;
// elapsed time is not part of any case's contract, so no deadline ends one (0 disables it).
const CLI = { timeout: 0 };

afterEach(() => {
  for (const root of roots.splice(0)) {
    rmSync(root, { recursive: true, force: true });
  }
});

describe('the generated regions', CLI, () => {
  it('draw the direct imports only, with visibility from value exports', () => {
    const root = written();
    const full = read(root, 'docs/src/architecture/component_dependencies.md');
    const edges = [...full.matchAll(/data-from="(\w+)" data-to="(\w+)"/g)].map(
      ([, from, to]) => `${from}->${to}`,
    );
    // Each edge is drawn once per layout.
    expect([...new Set(edges)].sort()).toEqual([
      'Panel->Glyph',
      'Panel->Toolbar',
      'Toolbar->Glyph',
    ]);
    expect(full).toContain('aria-label="Glyph, internal component, implemented"');
    expect(full).toContain('aria-label="Panel, public component, implemented"');
    expect(full).toContain('aria-label="Lone, internal component, implemented"');
    expect(full).toContain('aria-label="Drawer, public component, planned"');
    expect(full).toContain('(internal, implemented): uses none; used by none.');
  });

  it('link every node to the heading above its marker, and a planned one to the roadmap', () => {
    const root = written();
    const full = read(root, 'docs/src/architecture/component_dependencies.md');
    const hrefs = Object.fromEntries(
      [...full.matchAll(/data-name="(\w+)"[^>]*? href="([^"]+)"/g)].map(([, name, href]) => [
        name,
        href,
      ]),
    );
    expect(hrefs).toEqual({
      Panel: '../parts.md#panel',
      Toolbar: '../parts.md#toolbar',
      Glyph: '../internal.md',
      Lone: '../internal.md#lone',
      Drawer: 'component_roadmap.md#drawer',
    });
    const roadmap = read(root, 'docs/src/architecture/component_roadmap.md');
    expect(roadmap).toContain('## Drawers\n\n### Drawer\n');
    expect(roadmap).toContain('<!-- hielo:graph begin roadmap -->');
    expect(roadmap).toContain('- Planned; no implemented imports yet.');
  });

  it('say so, with no drawing, when no component is planned', () => {
    const root = fixture();
    expect(run(root, 'write', []).status).toBe(0);
    expect(run(root, 'check', [])).toMatchObject({ status: 0 });
    const full = read(root, 'docs/src/architecture/component_dependencies.md');
    expect(full).toContain('<!-- hielo:graph begin planned -->\nNo component is planned.\n');
    expect(full).not.toMatch(/height="-/);
  });

  it('give each component its users above it and its dependencies below', () => {
    const root = written();
    const parts = read(root, PARTS);
    const toolbar = parts.slice(parts.indexOf('begin one-hop Toolbar'));
    expect(toolbar).toContain('- Used by: [Panel](parts.md#panel).\n- Uses: [Glyph](internal.md).');
    expect(toolbar).toContain(
      'aria-label="This component: Toolbar, public component, implemented"',
    );
    // Arrowhead ids are unique per figure and layout.
    const ids = [...parts.matchAll(/<marker id="([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(parts.endsWith('Closing words.\n')).toBe(true);
  });
});

describe('the drift check', CLI, () => {
  const stale = (root, pattern) => {
    const result = run(root, 'check');
    expect(result.status).toBe(1);
    expect(result.output).toMatch(pattern);
    expect(run(root, 'write').status).toBe(0);
    expect(run(root, 'check').status).toBe(0);
  };

  it('passes on what a fresh process wrote under another locale', () => {
    const root = fixture();
    expect(runCli(root, 'write', PLANNED, { LC_ALL: 'C', LANG: 'C' }).status).toBe(0);
    const turkish = { LC_ALL: 'tr_TR.UTF-8', LANG: 'tr_TR.UTF-8' };
    expect(runCli(root, 'check', PLANNED, turkish)).toMatchObject({ status: 0 });
  });

  it('defaults --planned to empty on the CLI and exits non-zero on refusal', () => {
    const root = fixture();
    const write = spawnSync(process.execPath, [script, '--write', '--root', root], {
      encoding: 'utf8',
    });
    expect(write.status).toBe(0);
    const check = spawnSync(process.execPath, [script, '--check', '--root', root], {
      encoding: 'utf8',
    });
    expect(check.status).toBe(0);
    edit(root, PARTS, (text) => `${text}\n<!-- hielo:component Ghost -->\n`);
    const refused = spawnSync(process.execPath, [script, '--check', '--root', root], {
      encoding: 'utf8',
    });
    expect(refused.status).toBe(1);
    expect(refused.stderr).toMatch(/marker names Ghost/);
  });

  it("leaves an author's bytes outside the regions alone", () => {
    const plain = '# Plain\n\nNo graph here.\n\n\n';
    const root = written({ 'docs/src/plain.md': plain });
    edit(root, PARTS, (text) => `${text}\n\n`);
    const parts = read(root, PARTS);
    expect(run(root, 'check')).toMatchObject({ status: 0 });
    expect(run(root, 'write').status).toBe(0);
    expect([read(root, 'docs/src/plain.md'), read(root, PARTS)]).toEqual([plain, parts]);
  });

  it('reports a region edited by hand', () => {
    const root = written();
    edit(root, PARTS, (text) => text.replace('- Uses: [Glyph](internal.md).', '- Uses: none.'));
    stale(root, /parts\.md: stale region one-hop Toolbar/);
  });

  it('reports a deleted region', () => {
    const root = written();
    edit(root, PARTS, (text) =>
      text.replace(/<!-- hielo:graph begin one-hop Panel -->[\s\S]*?<!-- hielo:graph end -->/, ''),
    );
    stale(root, /parts\.md: missing region one-hop Panel/);
  });

  it('reports an added import', () => {
    const root = written();
    edit(
      root,
      `${LIB}/Lone.svelte`,
      () => '<script lang="ts">\n  import Glyph from \'./Glyph.svelte\';\n</script>\n<Glyph />\n',
    );
    stale(
      root,
      /\+ \*\*\[Lone\]\(\.\.\/internal\.md#lone\)\*\* \(internal, implemented\): uses \[Glyph\]/,
    );
  });

  it('reports a removed import', () => {
    const root = written();
    edit(root, `${LIB}/Toolbar.svelte`, () => '<p>toolbar</p>\n');
    stale(root, /- \*\*\[Toolbar\][^\n]*uses \[Glyph\]/);
  });

  it('reports a component made public', () => {
    const root = written();
    edit(
      root,
      `${LIB}/index.ts`,
      (text) => `${text}export { default as Lone } from './Lone.svelte';\n`,
    );
    stale(root, /\+ \*\*\[Lone\][^\n]*\(public, implemented\)/);
  });

  it('reports a renamed link target', () => {
    const root = written();
    edit(root, PARTS, (text) => text.replace('## Toolbar', '## The toolbar'));
    stale(root, /stale region full[\s\S]*parts\.md#the-toolbar/);
  });
});

describe('refusals', CLI, () => {
  it.each([
    [
      'an unknown marker',
      (text) => `${text}\n<!-- hielo:component Ghost -->\n`,
      /marker names Ghost/,
    ],
    [
      'a missing marker',
      (text) => text.replace('<!-- hielo:component Panel -->', ''),
      /no marker in the manual for Panel/,
    ],
    [
      'a duplicate marker',
      (text) => `${text}\n<!-- hielo:component Toolbar -->\n`,
      /Toolbar is marked twice/,
    ],
  ])('refuse %s', (_name, change, pattern) => {
    const root = fixture();
    edit(root, PARTS, change);
    const result = run(root, 'write');
    expect(result.status).toBe(1);
    expect(result.output).toMatch(pattern);
    expect(read(root, PARTS)).not.toContain('hielo:graph begin');
  });

  it('refuse a component the entry point exports in a form visibility is not read from', () => {
    const root = fixture({
      [`${LIB}/index.ts`]: [
        "import Panel from './Panel.svelte';",
        'export { Panel };',
        "export { default as Toolbar } from './Toolbar.svelte';",
        "export type { GlyphProps } from './Glyph.svelte';",
        '',
      ].join('\n'),
    });
    const result = run(root, 'write');
    expect(result.status).toBe(1);
    expect(result.output).toMatch(
      /import Panel from '\.\/Panel\.svelte'" names a component in a form/,
    );
  });

  it('refuse a component the entry point reaches through another module', () => {
    const root = fixture({
      [`${LIB}/index.ts`]: [
        "export { default as Panel } from './Panel.svelte';",
        "export { default as Toolbar } from './Toolbar.svelte';",
        "export type { GlyphProps } from './Glyph.svelte';",
        "export { Lone } from './parts/entry.js';",
        '',
      ].join('\n'),
      [`${LIB}/parts/entry.ts`]: "export { default as Lone } from '../Lone.svelte';\n",
    });
    const result = run(root, 'write');
    expect(result.status).toBe(1);
    expect(result.output).toMatch(
      /index\.ts -> \S+parts\/entry\.ts reaches the component \S+Lone\.svelte/,
    );
  });

  it('refuse a component a completed phase declared but the source lacks', () => {
    const result = run(fixture(), 'check', [
      { name: 'Gone', phase: 'old', title: 'Old', state: 'completed' },
    ]);
    expect(result.status).toBe(1);
    expect(result.output).toMatch(/Gone is declared by the completed old but not in the source/);
  });
});

describe('status', CLI, () => {
  const statusOf = (planned) => {
    const root = fixture();
    const { components, promotions } = inventory(root, planned);
    return {
      status: Object.fromEntries(
        [...components.values()].map(({ name, status }) => [name, status]),
      ),
      promotions: [...promotions.keys()],
    };
  };

  it('comes from the source, with in progress only for an open phase that has begun it', () => {
    const declared = (state) => [
      { name: 'Toolbar', phase: 'p', title: 'P', state },
      { name: 'Glyph', phase: 'p', title: 'P', state },
      { name: 'Drawer', phase: 'p', title: 'P', state },
    ];
    expect(statusOf(declared('in-progress'))).toMatchObject({
      status: {
        Toolbar: 'in-progress',
        Glyph: 'in-progress',
        Drawer: 'planned',
        Panel: 'implemented',
      },
      promotions: ['Glyph'],
    });
    expect(statusOf(declared('not-started')).status).toMatchObject({
      Toolbar: 'implemented',
      Drawer: 'planned',
    });
    const done = declared('completed').slice(0, 2);
    expect(statusOf(done)).toEqual({
      status: {
        Glyph: 'implemented',
        Lone: 'implemented',
        Panel: 'implemented',
        Toolbar: 'implemented',
      },
      promotions: [],
    });
  });

  it('refuses a cycle between components', () => {
    const root = fixture({
      [`${LIB}/Glyph.svelte`]:
        '<script lang="ts">\n  import Panel from \'./Panel.svelte\';\n</script>\n<Panel />\n',
    });
    expect(() => inventory(root, [])).toThrow(Refusal);
  });
});

describe("this workspace's graph", CLI, () => {
  const data = inventory(workspace, []);
  const id = (name) =>
    [...data.components.values()].find((component) => component.name === name).id;
  const names = new Map(
    [...data.components.values()].map((component) => [component.id, component.name]),
  );
  const usersOf = (name) =>
    data.edges.filter(([, to]) => to === id(name)).map(([from]) => names.get(from));
  const usesOf = (name) =>
    data.edges.filter(([from]) => from === id(name)).map(([, to]) => names.get(to));

  for (const size of Object.keys(GEOMETRY)) {
    it(`places and routes the whole graph fit to draw (${size})`, () => {
      const { bands, unconnected } = fullBands(data.components, data.edges);
      const layout = place([...bands, unconnected], data.edges, size, data.components);
      expect(layout.paths).toHaveLength(data.edges.length);
      expect(verify(layout)).toEqual([]);
      for (const box of layout.boxes) {
        expect(box.x).toBeGreaterThanOrEqual(16);
        expect(box.x + box.width).toBeLessThanOrEqual(layout.width - 16);
      }
    });
  }

  it('lays out the same graph the same way twice', () => {
    const { bands, unconnected } = fullBands(data.components, data.edges);
    const twice = [0, 1].map(() =>
      JSON.stringify(place([...bands, unconnected], data.edges, 'narrow', data.components)),
    );
    expect(twice[1]).toBe(twice[0]);
  });

  it('catches a route grazing a square corner between samples, and lets one pass a rounded corner', () => {
    const box = (id, x, y, corner) => ({ id, x, y, width: 50, height: 20, corner });
    const layout = (points) => ({
      width: 300,
      height: 300,
      boxes: [
        box('S', 0, 0, 0),
        box('T', 0, 200, 0),
        box('square', 100, 100, 0),
        box('round', 200, 100, 10),
      ],
      obstacles: [],
      paths: [
        {
          from: 'S',
          to: 'T',
          segments: points.slice(1).map((point, index) => ['L', points[index], point]),
        },
      ],
    });
    const grazing = verify(
      layout([
        [25, 20],
        [99.5, 100.75],
        [100.75, 99.5],
        [25, 200],
      ]),
    );
    expect(grazing.join('; ')).toContain('crosses square');
    const rounded = verify(
      layout([
        [25, 20],
        [201, 101],
        [25, 200],
      ]),
    );
    expect(rounded.join('; ')).not.toContain('crosses round');
  });

  it('catches a curve leaving the frame between samples and an arrival from inside the box', () => {
    // S spans x 0-50; T spans x 100-150 and y 200-220, with a rounded corner at its top left.
    const layout = (segments, corner = 0) => ({
      width: 300,
      height: 300,
      boxes: [
        { id: 'S', x: 0, y: 0, width: 50, height: 20, corner: 0 },
        { id: 'T', x: 100, y: 200, width: 50, height: 20, corner },
      ],
      obstacles: [],
      paths: [{ from: 'S', to: 'T', segments }],
    });
    // A cubic shorter than the sampling chord whose middle reaches x = -0.1.
    const excursion = verify(
      layout([
        ['L', [25, 20], [0.2, 80]],
        ['C', [0.2, 80], [-0.2, 80.33], [-0.2, 80.67], [0.2, 81]],
        ['L', [0.2, 81], [125, 200]],
      ]),
    );
    expect(excursion.join('; ')).toContain('leaves the frame');
    // Down and out through the left side, from a point inside the box.
    const outward = verify(
      layout([
        ['L', [25, 20], [110, 205]],
        ['L', [110, 205], [100, 211]],
      ]),
    );
    expect(outward.join('; ')).toContain("runs inside its dependency's box");
    // Down into the rounded top-left corner from outside it is fine.
    const corner = verify(
      layout(
        [
          ['L', [25, 20], [95, 196]],
          ['L', [95, 196], [102.9, 202.9]],
        ],
        10,
      ),
    );
    expect(corner).toEqual([]);
  });

  it('refuses a route through an unrelated box, against the page or out of the frame', () => {
    const users = data.edges.filter(([, to]) => to === id('Button')).map(([from]) => from);
    const incident = data.edges.filter(
      ([from, to]) => to === id('Button') || from === id('Button'),
    );
    const uses = incident.filter(([from]) => from === id('Button')).map(([, to]) => to);
    const layout = place([users, [id('Button')], uses], incident, 'wide', data.components);
    const path = layout.paths.find(({ to }) => to === id('Button'));
    const start = path.segments[0][1];
    const end = path.segments.at(-1).at(-1);
    const other = layout.boxes.find(({ id: each }) => each !== path.from && each !== path.to);
    const through = [other.x + other.width / 2, other.y + other.height / 2];
    const bad = (segments) => verify({ ...layout, paths: [{ ...path, segments }] });
    const name = names.get(other.id);
    expect(
      bad([
        ['L', start, through],
        ['C', through, through, end, end],
      ]).join('; '),
    ).toContain(`crosses ${other.id}`);
    expect(bad([['L', end, start]]).join('; ')).toMatch(/does not run down the page/);
    expect(
      bad([
        ['L', start, [-5, start[1]]],
        ['L', [-5, start[1]], end],
      ]).join('; '),
    ).toMatch(/leaves the frame/);
    expect(name).toBeDefined();
  });

  it('gives the one-hop relations the manual shows', () => {
    expect(usersOf('Button')).toHaveLength(32);
    expect(usesOf('Autosuggest')).toContain('Button');
    expect(usesOf('ButtonGroup')).toContain('Menu');
    expect(usesOf('List')).toEqual(['Button', 'Icon', 'LiveRegion']);
    expect(usesOf('Pagination')).toContain('LiveRegion');
    expect(usesOf('Button')).toEqual(['Spinner']);
    expect([usersOf('Box'), usesOf('Box')]).toEqual([[], []]);
    expect(usesOf('ResourceTable')).toHaveLength(24);
    expect(usesOf('MoveDialog')).toContain('TreeBody');
  });
});
