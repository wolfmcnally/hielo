// Draws Hielo's component dependency graph into the manual (Component Dependencies), a one-hop
// graph on each component's own page, and the Component Roadmap, from the production sources
// and the planned components the root tool hands over (`--planned <file>`, read from the plan,
// which nothing under `project/` reads itself).
//
// A component is a production `.svelte` file; it is public when `src/lib/index.ts` exports it as
// a value. An arrow from A to B means A imports B, as the module-graph analyzer resolves it.
// Each component in the source has one marker, `<!-- hielo:component Name -->`, in the section
// that documents it; its links go to the nearest heading above the marker (the chapter itself
// for a level-1 heading). The generated regions sit between `<!-- hielo:graph begin ... -->` and
// `<!-- hielo:graph end -->`: after each marker, and at the three slots
// `<!-- hielo:graph slot full|planned|roadmap -->`.
//
// `--check` renders every region in memory and reports each one that differs from the manual;
// `--write` rewrites the regions and nothing else.
//
// Usage: node scripts/component-graph.mjs --planned <file> (--check | --write) [--root <workspace>]
// Exit status: 0 current (or written), 1 stale or refused, 2 the generator could not run.
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, posix, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX } from 'd3-force';

import { analyze } from './module-graph.mjs';

const SVELTE_LIB = 'packages/svelte/src/lib/';
const INDEX = `${SVELTE_LIB}index.ts`;
const DOCS = 'docs';
const CHAPTER = 'architecture/component_dependencies.md';
const ROADMAP = 'architecture/component_roadmap.md';
const SLOTS = { full: CHAPTER, planned: CHAPTER, roadmap: ROADMAP };
const MARKER = /<!-- hielo:component ([A-Za-z0-9]*) -->/g;
const REGION =
  /<!-- hielo:graph begin ([a-z-]+)(?: ([A-Za-z0-9]+))? -->\n([\s\S]*?)\n<!-- hielo:graph end -->/g;
const SLOT = /<!-- hielo:graph slot ([a-z-]+) -->/g;

/** A finding that makes the manual or the source unfit to draw: exit 1, like a stale region. */
export class Refusal extends Error {}

/** Orders strings by code point, the same under every locale. */
export const codepoints = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// ---------------------------------------------------------------------------------------------
// Data

/**
 * Components, keyed by id (the package-relative file, or `planned:Name`), with their
 * visibility, status and declaring phase; the direct imports between components; and the
 * internal components a phase plans to make public.
 */
export function inventory(root, planned) {
  const { graph, refusals } = analyze(root);
  if (refusals.length > 0) {
    throw new Refusal(`the module graph refuses: ${refusals.join('; ')}`);
  }
  const files = [...graph.keys()].filter((file) => file.endsWith('.svelte')).sort();
  const index = readFileSync(join(root, INDEX), 'utf8');
  const exported = new Map();
  // Visibility is read from one spelling, so every other statement that names a component module
  // must be type-only; anything else would be misread as internal, so it refuses.
  for (const statement of index.split(';')) {
    const text = statement.trim();
    if (!/['"][^'"]+\.svelte['"]$/.test(text)) {
      continue;
    }
    if (
      !/^export \{ default as \w+ \} from '\.\/[^']+'$/.test(text) &&
      !/^(export|import) type /.test(text)
    ) {
      throw new Refusal(
        `${INDEX}: "${text.replace(/\s+/g, ' ')}" names a component in a form this generator does not read; export it as export { default as Name } from './Name.svelte'`,
      );
    }
  }
  // A component the entry point reaches through another module could be published unseen, so
  // components are public only through those direct statements.
  const routes = [...(graph.get(INDEX) ?? [])].filter((file) => !file.endsWith('.svelte'));
  const reached = new Map(routes.map((file) => [file, [INDEX, file]]));
  for (const [file, route] of reached) {
    for (const next of graph.get(file) ?? []) {
      if (next.endsWith('.svelte')) {
        throw new Refusal(
          `${route.join(' -> ')} reaches the component ${next}; the entry point may name a component only as export { default as Name } from './Name.svelte'`,
        );
      }
      if (!reached.has(next)) {
        reached.set(next, [...route, next]);
      }
    }
  }
  for (const match of index.matchAll(/^export \{ default as (\w+) \} from '\.\/([^']+)';$/gm)) {
    const file = `${SVELTE_LIB}${match[2]}`;
    if (!files.includes(file)) {
      throw new Refusal(
        `${INDEX} exports ${match[1]} from ${match[2]}, not a production component`,
      );
    }
    exported.set(file, match[1]);
  }
  const components = new Map();
  const byName = new Map();
  for (const file of files) {
    const name =
      exported.get(file) ??
      file
        .split('/')
        .pop()
        .replace(/\.svelte$/, '');
    if (byName.has(name)) {
      throw new Refusal(`two components are named ${name}: ${byName.get(name).id} and ${file}`);
    }
    const component = {
      id: file,
      name,
      visibility: exported.has(file) ? 'public' : 'internal',
      status: 'implemented',
      phase: null,
    };
    components.set(file, component);
    byName.set(name, component);
  }
  const edges = [];
  for (const file of files) {
    for (const target of [...graph.get(file)].sort()) {
      if (components.has(target)) {
        edges.push([file, target]);
      }
    }
  }
  const promotions = new Map();
  for (const item of planned) {
    const phase = { id: item.phase, title: item.title };
    const existing = byName.get(item.name);
    if (existing !== undefined) {
      // The source decides implementation; a component whose declaring phase is open is in
      // progress, and an internal one a phase has still to promote is listed as a promotion.
      if (item.state === 'in-progress') {
        existing.status = 'in-progress';
        existing.phase = phase;
      }
      if (existing.visibility === 'internal' && item.state !== 'completed') {
        promotions.set(item.name, phase);
      }
      continue;
    }
    if (item.state === 'completed') {
      throw new Refusal(
        `${item.name} is declared by the completed ${item.phase} but not in the source`,
      );
    }
    const component = {
      id: `planned:${item.name}`,
      name: item.name,
      visibility: 'public',
      status: 'planned',
      phase,
    };
    components.set(component.id, component);
    byName.set(item.name, component);
  }
  return { components, edges, promotions };
}

export function readPlanned(file) {
  let data;
  try {
    data = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(`cannot read the planned components from ${file}: ${error.message}`, {
      cause: error,
    });
  }
  const fields = ['name', 'phase', 'title', 'state'];
  if (
    data?.schema !== 1 ||
    !Array.isArray(data.components) ||
    !data.components.every((item) => fields.every((field) => typeof item?.[field] === 'string'))
  ) {
    throw new Error(`${file} is not a schema-1 list of {${fields.join(', ')}}`);
  }
  return data.components;
}

// ---------------------------------------------------------------------------------------------
// The manual: chapters, headings, markers and link targets

function chapters(root) {
  const base = join(root, DOCS, 'src');
  const found = [];
  const visit = (directory) => {
    for (const entry of readdirSync(directory).sort()) {
      const path = join(directory, entry);
      if (statSync(path).isDirectory()) {
        visit(path);
      } else if (entry.endsWith('.md')) {
        found.push(relative(base, path).split('\\').join('/'));
      }
    }
  };
  visit(base);
  return found;
}

/** mdBook's heading id: letters, digits, `_` and `-` kept and lowercased, spaces to `-`. */
export function headingId(text) {
  const plain = text
    .replace(/`/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]*>/g, '');
  let id = '';
  for (const character of plain.trim()) {
    if (/[\p{L}\p{N}_-]/u.test(character)) {
      id += character.toLowerCase();
    } else if (/\s/u.test(character)) {
      id += '-';
    }
  }
  return id;
}

/**
 * Walks a chapter's lines outside code fences, calling `visit(line, heading)` with the nearest
 * heading above (level and mdBook anchor, repeats numbered as mdBook numbers them).
 */
function walkHeadings(text, visit) {
  const seen = new Map();
  let heading = null;
  let fence = null;
  for (const line of text.split('\n')) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (marker !== null && (fence === null || marker[1].startsWith(fence))) {
      fence = fence === null ? marker[1] : null;
      continue;
    }
    const match = fence === null && /^(#{1,6}) +(.+?)(?: +#+)? *$/.exec(line);
    if (match) {
      const base = headingId(match[2]);
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      heading = { level: match[1].length, anchor: count === 0 ? base : `${base}-${count}` };
    }
    visit(line, heading);
  }
}

/** Each marker's component, chapter and anchor (null for a chapter's own title). */
export function markers(texts) {
  const found = new Map();
  for (const [chapter, text] of texts) {
    walkHeadings(text, (line, heading) => {
      for (const marker of line.matchAll(MARKER)) {
        const name = marker[1];
        if (found.has(name)) {
          throw new Refusal(
            `${name} is marked twice: in ${found.get(name).chapter} and ${chapter}`,
          );
        }
        if (heading === null) {
          throw new Refusal(`${chapter}: the marker for ${name} is above every heading`);
        }
        found.set(name, { chapter, anchor: heading.level === 1 ? null : heading.anchor });
      }
    });
  }
  return found;
}

/**
 * A link from a chapter to a target, relative and to the `.md` file: mdBook turns it into the
 * page's link in Markdown and in a figure's HTML alike, on the chapter's own page and on the
 * print page that joins every chapter.
 */
function href(from, target) {
  const path = posix.relative(posix.dirname(from), target.chapter);
  return target.anchor === null ? path : `${path}#${target.anchor}`;
}

// ---------------------------------------------------------------------------------------------
// Text measurement: Open Sans advance widths (units of 1/2048 em), the manual's body face.

const ADVANCE = {
  a: 1139,
  b: 1255,
  c: 975,
  d: 1255,
  e: 1149,
  f: 694,
  g: 1122,
  h: 1257,
  i: 518,
  j: 518,
  k: 1075,
  l: 518,
  m: 1905,
  n: 1257,
  o: 1237,
  p: 1255,
  q: 1255,
  r: 836,
  s: 977,
  t: 723,
  u: 1257,
  v: 1026,
  w: 1593,
  x: 1073,
  y: 1028,
  z: 977,
  A: 1296,
  B: 1327,
  C: 1292,
  D: 1493,
  E: 1139,
  F: 1057,
  G: 1491,
  H: 1511,
  I: 571,
  J: 547,
  K: 1257,
  L: 1063,
  M: 1849,
  N: 1544,
  O: 1595,
  P: 1233,
  Q: 1595,
  R: 1266,
  S: 1124,
  T: 1133,
  U: 1491,
  V: 1189,
  W: 1878,
  X: 1182,
  Y: 1147,
  Z: 1149,
  ' ': 532,
  ',': 512,
  '.': 545,
  ':': 545,
  ';': 545,
  '-': 659,
  '(': 604,
  ')': 604,
  "'": 395,
};
const FONT_SIZE = 16;
const LINE = 20;
// A fallback face can be wider than Open Sans: measure with a margin.
const SAFETY = 1.1;

export function textWidth(text) {
  let units = 0;
  for (const character of text) {
    units += ADVANCE[character] ?? 1250;
  }
  return (units / 2048) * FONT_SIZE * SAFETY;
}

/** Splits a heading at its spaces into lines no wider than `width`. */
function wrapText(text, width) {
  return pack(text.split(' '), ' ', width);
}

function pack(words, joiner, width) {
  const lines = [];
  for (const word of words) {
    const last = lines.length - 1;
    if (last >= 0 && textWidth(lines[last] + joiner + word) <= width) {
      lines[last] += joiner + word;
    } else {
      lines.push(word);
    }
  }
  return lines;
}

// ---------------------------------------------------------------------------------------------
// Layout: ranks by longest path, placed in bands by d3-force, edges routed by MSAGL
//
// Both libraries run here, at build time only; the manual receives static SVG. Placement is
// d3-force's link, charge and collision forces with every node held to its rank's band, so a
// dependency always sits below its users. Collision works on circles, so it runs in a space
// where y is scaled by the box's aspect and the radius is half the box's diagonal: rectangles
// then cannot meet even at their corners. MSAGL's spline router draws each edge around every
// other box. What they produce is checked before it is written (see `verify`).

export const GEOMETRY = {
  wide: { width: 736, box: 170, text: 146 },
  narrow: { width: 272, box: 92, text: 88 },
};
// Room at each side of the frame for the routes that pass around the outermost boxes.
const SIDE = 16;
const GAP_X = 16;
const GAP_Y = 28;
// Between one band's lowest box and the next band's highest: room for the routes that pass.
const BAND_GAP = 48;
const PADDING = 8;
const GLYPH_BAND = 14;
const TICKS = 1200;
// How many seeded layouts a figure may try before it is refused.
const SEEDS = 8;
const CORNER = 10;
// A word too wide for a narrow box is broken where it reads well, never set in smaller type.
const HYPHENATION = {
  Autosuggest: ['Auto-', 'suggest'],
  Breadcrumb: ['Bread-', 'crumb'],
  Expandable: ['Expand-', 'able'],
  Multiselect: ['Multi-', 'select'],
  Preferences: ['Prefer-', 'ences'],
  Segmented: ['Seg-', 'mented'],
};
// The separation the layout must keep between boxes, and the chord length the checks sample at.
export const SEPARATION = 10;
const CHORD = 2;

/** Ranks: 0 for a component nothing imports, else one more than its deepest user. */
export function ranks(ids, edges) {
  const users = new Map(ids.map((id) => [id, []]));
  for (const [from, to] of edges) {
    users.get(to).push(from);
  }
  const rank = new Map();
  const visit = (id, path) => {
    if (rank.has(id)) {
      return rank.get(id);
    }
    if (path.has(id)) {
      throw new Refusal(`component cycle through ${id}`);
    }
    path.add(id);
    const value = Math.max(-1, ...users.get(id).map((user) => visit(user, path))) + 1;
    path.delete(id);
    rank.set(id, value);
    return value;
  };
  ids.forEach((id) => visit(id, new Set()));
  return rank;
}

/** A name's label lines for a box `width` wide: split at capitals, a long word hyphenated. */
export function labelLines(name, width) {
  const words = [];
  for (const word of name.match(/[A-Z][a-z0-9]*|[a-z0-9]+/g) ?? [name]) {
    if (textWidth(word) <= width) {
      words.push(word);
    } else if (HYPHENATION[word] !== undefined) {
      words.push(...HYPHENATION[word].map((part) => ({ part })));
    } else {
      throw new Refusal(`"${word}" in ${name} is wider than a box and has no hyphenation`);
    }
  }
  // A hyphenated part ends its line; the rest pack as before.
  const lines = [];
  let open = false;
  for (const word of words) {
    const text = typeof word === 'string' ? word : word.part;
    const last = lines.length - 1;
    if (open && textWidth(lines[last] + text) <= width) {
      lines[last] += text;
    } else {
      lines.push(text);
    }
    open = typeof word === 'string' || !text.endsWith('-');
  }
  return lines;
}

/** d3-force's own linear congruential generator, seeded, so every run places alike. */
function seeded(seed = 1) {
  let state = seed;
  return () => {
    state = (1664525 * state + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

const require = createRequire(import.meta.url);

/** MSAGL, from its self-contained build: the module build's imports lack file extensions. */
function msagl() {
  if (globalThis.msagl === undefined) {
    require('@msagl/core/dist.min.js');
  }
  return globalThis.msagl;
}

/** Routes `edges` around `obstacles` with MSAGL; the router's timing lines are silenced. */
function route(boxes, obstacles, edges) {
  const M = msagl();
  const graph = new M.Graph('graph');
  const geometry = new M.GeomGraph(graph);
  const nodes = new Map();
  const add = (key, { x, y, width, height }, corner) => {
    const node = new M.Node(key);
    graph.addNode(node);
    const centre = new M.Point(x + width / 2, y + height / 2);
    new M.GeomNode(node).boundaryCurve =
      corner > 0
        ? M.CurveFactory.mkRectangleWithRoundedCorners(width, height, corner, corner, centre)
        : M.CurveFactory.createRectangle(width, height, centre);
    nodes.set(key, node);
  };
  for (const box of boxes) {
    add(box.id, box, box.corner);
  }
  obstacles.forEach((obstacle, index) => add(`obstacle:${index}`, obstacle, 0));
  const routed = edges.map(
    ([from, to]) => new M.GeomEdge(new M.Edge(nodes.get(from), nodes.get(to))),
  );
  const { time, timeEnd } = console;
  console.time = () => {};
  console.timeEnd = () => {};
  try {
    new M.SplineRouter(geometry, routed, 6, 12, Math.PI / 6).run();
  } finally {
    console.time = time;
    console.timeEnd = timeEnd;
  }
  const round = (point) => [Math.round(point.x * 10) / 10, Math.round(point.y * 10) / 10];
  return routed.map((edge, index) => {
    const curve = edge.curve;
    const segments = [];
    for (const segment of curve instanceof M.Curve ? curve.segs : [curve]) {
      if (segment instanceof M.LineSegment) {
        segments.push(['L', round(segment.start), round(segment.end)]);
      } else if (segment instanceof M.BezierSeg) {
        segments.push(['C', ...segment.b.map(round)]);
      } else {
        throw new Refusal(`${edges[index].join(' -> ')}: the router returned an unexpected curve`);
      }
    }
    return { from: edges[index][0], to: edges[index][1], segments };
  });
}

/**
 * The path's points, every segment subdivided into chords of at most CHORD px: a line evenly, a
 * curve by halving until its control polygon, which bounds its length, is no longer than CHORD.
 */
export function sample(segments) {
  const points = [segments[0][1]];
  const length = (p) =>
    p.slice(1).reduce((sum, q, i) => sum + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const curve = (p) => {
    if (length(p) <= CHORD) {
      points.push(p[3]);
      return;
    }
    const [ab, bc, cd] = [mid(p[0], p[1]), mid(p[1], p[2]), mid(p[2], p[3])];
    const [abc, bcd] = [mid(ab, bc), mid(bc, cd)];
    const centre = mid(abc, bcd);
    curve([p[0], ab, abc, centre]);
    curve([centre, bcd, cd, p[3]]);
  };
  for (const [kind, ...p] of segments) {
    if (kind === 'C') {
      curve(p);
      continue;
    }
    const steps = Math.max(1, Math.ceil(length(p) / CHORD));
    for (let step = 1; step <= steps; step += 1) {
      const t = step / steps;
      points.push([p[0][0] + (p[1][0] - p[0][0]) * t, p[0][1] + (p[1][1] - p[0][1]) * t]);
    }
  }
  return points;
}

/**
 * Every reason a laid-out drawing is unfit to write: boxes closer than SEPARATION, a route that
 * enters an unrelated box or heading or leaves the frame, does not start on its user's box or
 * end on its dependency's, arrives other than downward, or ends no lower than it starts. The
 * router may bring an edge in at the side of a box; the arrow still points down into it. The
 * emitted path itself is checked, its curves subdivided.
 */
/** The exact bounding box of a route, a cubic's extremes included: [left, top, right, bottom]. */
export function extent(segments) {
  const xs = [];
  const ys = [];
  for (const [kind, ...p] of segments) {
    for (const [values, axis] of [
      [xs, 0],
      [ys, 1],
    ]) {
      const v = p.map((point) => point[axis]);
      values.push(v[0], v.at(-1));
      if (kind !== 'C') {
        continue;
      }
      // Roots of the derivative, a quadratic a t^2 + b t + c.
      const a = -v[0] + 3 * v[1] - 3 * v[2] + v[3];
      const b = 2 * (v[0] - 2 * v[1] + v[2]);
      const c = v[1] - v[0];
      const roots =
        Math.abs(a) < 1e-12
          ? Math.abs(b) < 1e-12
            ? []
            : [-c / b]
          : b * b - 4 * a * c < 0
            ? []
            : [1, -1].map((sign) => (-b + sign * Math.sqrt(b * b - 4 * a * c)) / (2 * a));
      for (const t of roots.filter((root) => root > 0 && root < 1)) {
        const u = 1 - t;
        values.push(u ** 3 * v[0] + 3 * u * u * t * v[1] + 3 * u * t * t * v[2] + t ** 3 * v[3]);
      }
    }
  }
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

export function verify(layout) {
  const problems = [];
  const { boxes, obstacles, paths, width, height } = layout;
  if (!(width > 0 && height > 0)) {
    problems.push(`the frame is ${width} by ${height}`);
  }
  for (let i = 0; i < boxes.length; i += 1) {
    for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i];
      const b = boxes[j];
      const gap = Math.max(
        b.x - (a.x + a.width),
        a.x - (b.x + b.width),
        b.y - (a.y + a.height),
        a.y - (b.y + b.height),
      );
      if (gap < SEPARATION) {
        problems.push(`${a.id} and ${b.id} are ${Math.round(gap)} px apart`);
      }
    }
  }
  const at = new Map(boxes.map((box) => [box.id, box]));
  // Distance from a point to a box's drawn outline, rounded corners included.
  // Signed distance from a point to a box's drawn outline, rounded corners included: negative
  // inside. Every chord is at most CHORD long, so a route whose points all keep CHORD / 2 from
  // a box never enters it between them.
  const signed = ([x, y], box) => {
    const r = box.corner ?? 0;
    const qx = Math.abs(x - (box.x + box.width / 2)) - (box.width / 2 - r);
    const qy = Math.abs(y - (box.y + box.height / 2)) - (box.height / 2 - r);
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
  };
  const outline = (point, box) => Math.abs(signed(point, box));
  for (const path of paths) {
    const name = `${path.from} -> ${path.to}`;
    const points = sample(path.segments);
    const source = at.get(path.from);
    const target = at.get(path.to);
    const start = points[0];
    const end = points.at(-1);
    if (outline(start, source) > 1.5) {
      problems.push(`${name} does not start on its user's box`);
    }
    if (outline(end, target) > 1.5) {
      problems.push(`${name} does not end on its dependency's box`);
    }
    const last = path.segments.at(-1);
    const before = last[last.length - 2];
    if (end[1] - before[1] <= 0) {
      problems.push(`${name} does not arrive downward`);
    }
    if (end[1] <= start[1]) {
      problems.push(`${name} does not run down the page`);
    }
    // Between its ends a route stays out of both boxes, so it leaves its user and reaches its
    // dependency from outside.
    const inner = points.slice(1, -1);
    if (inner.some((point) => signed(point, source) < -1.5)) {
      problems.push(`${name} runs inside its user's box`);
    }
    if (inner.some((point) => signed(point, target) < -1.5)) {
      problems.push(`${name} runs inside its dependency's box`);
    }
    for (const box of [
      ...boxes.filter(({ id }) => id !== path.from && id !== path.to),
      ...obstacles,
    ]) {
      if (points.some((point) => signed(point, box) < CHORD / 2)) {
        problems.push(`${name} crosses ${box.id ?? 'a heading'}`);
      }
    }
    const [left, top, right, bottom] = extent(path.segments);
    if (left < 0 || right > width || top < 0 || bottom > height) {
      problems.push(`${name} leaves the frame`);
    }
  }
  return problems;
}

/**
 * Places `bands` (arrays of node ids, top to bottom), each optionally under a heading, and routes
 * every edge between placed nodes. Public components get rounded boxes, internal ones square.
 * Refuses a layout that `verify` faults.
 */
export function place(bands, edges, size, components, headings = new Map(), figure = 'figure') {
  const { width, box: boxWidth, text } = GEOMETRY[size];
  const lines = new Map();
  for (const members of bands) {
    for (const id of members) {
      lines.set(id, labelLines(components.get(id).name, text));
    }
  }
  const tallest = Math.max(1, ...[...lines.values()].map((value) => value.length));
  const boxHeight = GLYPH_BAND + tallest * LINE + PADDING;
  const perRow = Math.max(1, Math.floor((width + GAP_X) / ((boxWidth + GAP_X) * Math.SQRT2)));
  const scale = (boxWidth + GAP_X) / (boxHeight + GAP_Y);

  // Stacks the bands down the page under their headings, each band `span(index)` deep from its
  // top row to its bottom row. Run once with room for every row, for the simulation, and again
  // with the depth the simulation used, which closes the space it left empty.
  const stack = (span, gap) => {
    const tops = new Map();
    const headingLines = [];
    const obstacles = [];
    let y = 0;
    for (const [index, members] of bands.entries()) {
      if (headings.has(index)) {
        const top = y;
        for (const line of wrapText(headings.get(index), width)) {
          headingLines.push({ text: line, y: y + LINE - 5 });
          obstacles.push({ x: 0, y, width: textWidth(line), height: LINE });
          y += LINE;
        }
        y += PADDING;
        if (members.length === 0 && top > 0) {
          y += GAP_Y - PADDING;
        }
      }
      if (members.length > 0) {
        tops.set(index, y);
        y += span(index) + boxHeight + gap;
      }
    }
    return { tops, headingLines, obstacles, bottom: y - gap };
  };
  const rows = (index) => Math.ceil(bands[index].length / perRow);
  const room = stack((index) => (rows(index) - 1) * (boxHeight + GAP_Y), GAP_Y);
  const band = new Map(
    [...room.tops].map(([index, top]) => [
      index,
      { top, bottom: top + (rows(index) - 1) * (boxHeight + GAP_Y) },
    ]),
  );

  const nodes = [];
  for (const [index, members] of bands.entries()) {
    const across = Math.min(perRow, members.length);
    const spare = width - 2 * SIDE - across * boxWidth - (across - 1) * GAP_X;
    members.forEach((id, at) => {
      nodes.push({
        id,
        band: index,
        x: SIDE + Math.max(0, spare) / 2 + (at % perRow) * (boxWidth + GAP_X) + boxWidth / 2,
        y: (band.get(index).top + Math.floor(at / perRow) * (boxHeight + GAP_Y)) * scale,
      });
    });
  }
  const placed = new Set(nodes.map(({ id }) => id));
  const drawn = edges.filter(([from, to]) => placed.has(from) && placed.has(to));
  const links = drawn.map(([source, target]) => ({ source, target }));
  const pitch = (boxHeight + GAP_Y) * scale;
  // A force layout can leave a route across a box it does not join. The seeds are tried in a
  // fixed order, so the same graph is always laid out the same way; the first fit layout wins.
  const start = nodes.map(({ x, y }) => ({ x, y }));
  let first;
  for (let seed = 1; seed <= SEEDS; seed += 1) {
    nodes.forEach((node, index) => Object.assign(node, start[index], { vx: 0, vy: 0 }));
    const { layout, problems } = simulate(seed);
    if (problems.length === 0) {
      return layout;
    }
    first ??= problems;
  }
  throw new Refusal(`the ${size} layout of the ${figure} figure is unfit: ${first.join('; ')}`);

  function simulate(seed) {
    const simulation = forceSimulation(nodes)
      .stop()
      .randomSource(seeded(seed))
      .force(
        'link',
        forceLink(links)
          .id(({ id }) => id)
          .distance((link) => Math.abs(link.target.band - link.source.band) * pitch)
          .strength(0.5),
      )
      .force('charge', forceManyBody().strength(-200))
      .force('centre', forceX(width / 2).strength(0.02))
      .force(
        'collision',
        forceCollide(((boxWidth + GAP_X) / 2) * Math.SQRT2)
          .strength(1)
          .iterations(4),
      );
    for (let tick = 0; tick < TICKS; tick += 1) {
      simulation.tick();
      for (const node of nodes) {
        const { top, bottom } = band.get(node.band);
        node.x = Math.max(SIDE + boxWidth / 2, Math.min(width - SIDE - boxWidth / 2, node.x));
        node.y = Math.max(top * scale, Math.min(bottom * scale, node.y));
      }
    }
    const extent = new Map();
    for (const node of nodes) {
      const [low, high] = extent.get(node.band) ?? [Infinity, -Infinity];
      extent.set(node.band, [Math.min(low, node.y / scale), Math.max(high, node.y / scale)]);
    }
    const { tops, headingLines, obstacles, bottom } = stack(
      (index) => extent.get(index)[1] - extent.get(index)[0],
      BAND_GAP,
    );
    const round = (value) => Math.round(value * 10) / 10;
    const boxes = nodes.map((node) => ({
      id: node.id,
      x: round(node.x - boxWidth / 2),
      y: round(node.y / scale - extent.get(node.band)[0] + tops.get(node.band)),
      width: boxWidth,
      height: boxHeight,
      corner: components.get(node.id).visibility === 'public' ? CORNER : 0,
      lines: lines.get(node.id),
    }));
    const height = Math.ceil(Math.max(bottom, ...boxes.map((b) => b.y + b.height)) + 4);
    const paths = drawn.length === 0 ? [] : route(boxes, obstacles, drawn);
    const layout = { width, height, boxes, headings: headingLines, obstacles, paths };
    return { layout, problems: verify(layout) };
  }
}

/** The bands of the implemented graph by rank, and its components with no import either way. */
export function fullBands(components, edges) {
  const inSource = [...components.values()].filter((component) => component.status !== 'planned');
  const touched = new Set(edges.flat());
  const ids = inSource.filter((component) => touched.has(component.id)).map(({ id }) => id);
  const rank = ranks(ids, edges);
  const depth = Math.max(-1, ...rank.values());
  const name = (id) => components.get(id).name;
  const bands = [];
  const position = new Map();
  for (let level = 0; level <= depth; level += 1) {
    const members = ids.filter((id) => rank.get(id) === level);
    const weight = new Map(
      members.map((id) => {
        const users = edges.filter(([, to]) => to === id).map(([from]) => position.get(from));
        return [id, users.length === 0 ? 0 : users.reduce((sum, at) => sum + at, 0) / users.length];
      }),
    );
    members.sort((a, b) => weight.get(a) - weight.get(b) || codepoints(name(a), name(b)));
    members.forEach((id, at) => position.set(id, at));
    bands.push(members);
  }
  const unconnected = inSource
    .filter((component) => !touched.has(component.id))
    .map(({ id }) => id)
    .sort((a, b) => codepoints(name(a), name(b)));
  return { bands, unconnected };
}

// ---------------------------------------------------------------------------------------------
// Rendering

const STATUS_WORD = {
  implemented: 'implemented',
  'in-progress': 'in progress',
  planned: 'planned',
};
const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const byName = (components) => (a, b) => codepoints(components.get(a).name, components.get(b).name);

export function accessibleName(component) {
  return `${component.name}, ${component.visibility} component, ${STATUS_WORD[component.status]}`;
}

/** The status glyph, readable without colour: a disc, a half disc or a ring. */
function glyph(status, x, y) {
  if (status === 'implemented') {
    return `<circle class="cg-glyph" cx="${x}" cy="${y}" r="4"/>`;
  }
  if (status === 'in-progress') {
    return (
      `<circle class="cg-glyph-ring" cx="${x}" cy="${y}" r="3.5"/>` +
      `<path class="cg-glyph" d="M${x},${y - 4} A4,4 0 0 0 ${x},${y + 4} Z"/>`
    );
  }
  return `<circle class="cg-glyph-ring" cx="${x}" cy="${y}" r="3.5"/>`;
}

const n = (value) => String(Math.round(value * 10) / 10);

function svg(layout, components, relations, hrefs, { label, size, key, centre }) {
  const arrow = `cg-arrow-${key}-${size}`;
  const parts = [
    `<svg class="cg-svg cg-${size}" viewBox="0 0 ${layout.width} ${layout.height}" width="${layout.width}" height="${layout.height}" role="group" aria-label="${escape(label)}">`,
    `<defs><marker id="${arrow}" viewBox="0 0 8 8" refX="8" refY="4" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="cg-arrowhead" d="M0,0 L8,4 L0,8 z"/></marker></defs>`,
  ];
  for (const heading of layout.headings) {
    parts.push(`<text class="cg-heading" x="0" y="${n(heading.y)}">${escape(heading.text)}</text>`);
  }
  parts.push('<g class="cg-edges">');
  for (const path of layout.paths) {
    const d = [
      `M${path.segments[0][1].join(',')}`,
      ...path.segments.map(
        ([kind, , ...rest]) => `${kind}${rest.map((p) => p.join(',')).join(' ')}`,
      ),
    ].join(' ');
    parts.push(
      `<path class="cg-edge" data-from="${escape(components.get(path.from).name)}" data-to="${escape(components.get(path.to).name)}" d="${d}" marker-end="url(#${arrow})"/>`,
    );
  }
  parts.push('</g>', '<g class="cg-nodes">');
  for (const box of layout.boxes) {
    const component = components.get(box.id);
    const classes = `cg-node cg-${component.visibility} cg-${component.status}`;
    const shape =
      component.visibility === 'public'
        ? `<rect class="cg-box" x="${n(box.x)}" y="${n(box.y)}" width="${box.width}" height="${box.height}" rx="${box.corner}"/>`
        : `<rect class="cg-box" x="${n(box.x)}" y="${n(box.y)}" width="${box.width}" height="${box.height}"/>` +
          `<rect class="cg-inner" x="${n(box.x + 3)}" y="${n(box.y + 3)}" width="${box.width - 6}" height="${box.height - 6}"/>`;
    const middle = box.x + box.width / 2;
    const text =
      `<text class="cg-name" x="${n(middle)}" y="${n(box.y + GLYPH_BAND + LINE - 5)}">` +
      box.lines
        .map((line, index) =>
          index === 0
            ? `<tspan x="${n(middle)}">${escape(line)}</tspan>`
            : `<tspan x="${n(middle)}" dy="${LINE}">${escape(line)}</tspan>`,
        )
        .join('') +
      '</text>';
    const inner = shape + glyph(component.status, box.x + 12, box.y + 11) + text;
    const { users, uses } = relations;
    const named = (ids) => ids.map((id) => components.get(id).name).join(' ');
    const data = `data-name="${escape(component.name)}" data-users="${named(users(box.id))}" data-uses="${named(uses(box.id))}"`;
    if (box.id === centre) {
      parts.push(
        `<g class="${classes} cg-centre" ${data} role="img" aria-label="This component: ${escape(accessibleName(component))}">${inner}</g>`,
      );
    } else {
      parts.push(
        `<a class="${classes}" ${data} href="${escape(hrefs.get(box.id))}" aria-label="${escape(accessibleName(component))}">${inner}</a>`,
      );
    }
  }
  parts.push('</g>', '</svg>');
  return parts.join('');
}

const LEGEND = [
  '<div class="cg-legend">',
  '<span class="cg-key cg-public">Public: rounded</span>',
  '<span class="cg-key cg-internal">Internal: square, double outline</span>',
  '<span class="cg-key cg-implemented">Implemented: gold, filled disc</span>',
  '<span class="cg-key cg-in-progress">In progress: blue, half disc</span>',
  '<span class="cg-key cg-planned">Planned: green, ring</span>',
  '<span class="cg-key cg-traced-user">Traced, uses it: solid line</span>',
  '<span class="cg-key cg-traced-dep">Traced, it uses: dashed line</span>',
  '</div>',
].join('');

function figure(kind, key, label, drawings, caption, legend = false) {
  return [
    `<figure class="cg-figure" data-cg="${kind}" data-cg-key="${key}">`,
    legend ? LEGEND : null,
    `<div class="cg-viewport" aria-label="${escape(label)}">`,
    drawings,
    '</div>',
    `<figcaption>${escape(caption)}</figcaption>`,
    '</figure>',
  ]
    .filter((line) => line !== null)
    .join('\n');
}

function drawBoth(bands, edges, data, hrefs, options, headings) {
  const complete = {
    users: (id) => relations(data, id).users,
    uses: (id) => relations(data, id).uses,
  };
  return ['wide', 'narrow']
    .map((size) =>
      svg(
        place(bands, edges, size, data.components, headings, options.key),
        data.components,
        complete,
        hrefs,
        {
          ...options,
          size,
        },
      ),
    )
    .join('\n');
}

function relations(data, id) {
  const sort = byName(data.components);
  return {
    users: data.edges
      .filter(([, to]) => to === id)
      .map(([from]) => from)
      .sort(sort),
    uses: data.edges
      .filter(([from]) => from === id)
      .map(([, to]) => to)
      .sort(sort),
  };
}

/** The implemented graph on Component Dependencies, with every relation listed beside it. */
function fullRegion(data, context) {
  const { components, edges } = data;
  const { bands, unconnected } = fullBands(components, edges);
  const headings = new Map([[bands.length, 'Standalone: no import either way']]);
  const label = 'Implemented components and their direct imports';
  const lines = [
    figure(
      'full',
      'full',
      label,
      drawBoth(
        [...bands, unconnected],
        edges,
        data,
        context.hrefs(CHAPTER),
        { label, key: 'full' },
        headings,
      ),
      'Every component in the source, users above the components they use; an arrow from A to B means A imports B.',
      true,
    ),
    '',
  ];
  const ids = [...components.values()]
    .filter((component) => component.status !== 'planned')
    .map(({ id }) => id)
    .sort(byName(components));
  for (const id of ids) {
    const component = components.get(id);
    const { users, uses } = relations(data, id);
    lines.push(
      `- **${context.link(CHAPTER, id)}** (${component.visibility}, ${STATUS_WORD[component.status]}): uses ${context.list(CHAPTER, uses)}; used by ${context.list(CHAPTER, users)}.`,
    );
  }
  return lines.join('\n');
}

function plannedPhases(data) {
  const planned = [...data.components.values()].filter(({ status }) => status === 'planned');
  const phases = [...new Map(planned.map(({ phase }) => [phase.id, phase])).values()];
  phases.sort((a, b) => codepoints(a.title, b.title));
  return phases.map((phase) => ({
    phase,
    ids: planned
      .filter((component) => component.phase.id === phase.id)
      .map(({ id }) => id)
      .sort(byName(data.components)),
  }));
}

/** The planned shelf on Component Dependencies, grouped by the phase that adds each. */
function plannedRegion(data, context) {
  const groups = plannedPhases(data);
  if (groups.length === 0) {
    return 'No component is planned.';
  }
  const label = 'Planned components by phase';
  const headings = new Map(groups.map(({ phase }, index) => [index, phase.title]));
  const lines = [
    figure(
      'planned',
      'planned',
      label,
      drawBoth(
        groups.map(({ ids }) => ids),
        [],
        data,
        context.hrefs(CHAPTER),
        { label, key: 'planned' },
        headings,
      ),
      'Planned public components, by the phase that adds them; none is implemented, so none has an import to show.',
    ),
    '',
  ];
  for (const { phase, ids } of groups) {
    lines.push(`- ${phase.title}: ${context.list(CHAPTER, ids)}.`);
  }
  return lines.join('\n');
}

/** One component's graph: its users above, itself in the middle, its dependencies below. */
function oneHop(data, context, id, chapter) {
  const component = data.components.get(id);
  const { users, uses } = relations(data, id);
  const incident = data.edges.filter(([from, to]) => from === id || to === id);
  const planned = component.status === 'planned';
  const headings = new Map([
    [0, users.length === 0 ? 'Used by: none' : 'Used by'],
    [2, uses.length === 0 ? 'Uses: none' : 'Uses'],
  ]);
  const label = `${component.name}: the components it uses and the components that use it`;
  const hrefs = context.hrefs(chapter);
  const drawings = drawBoth(
    [users, [id], uses],
    incident,
    data,
    hrefs,
    { label, key: `one-hop-${component.name}`, centre: id },
    headings,
  );
  const lines = [
    figure(
      'one-hop',
      component.name,
      label,
      drawings,
      `${component.name}, ${component.visibility} and ${STATUS_WORD[component.status]}, with the components it uses below it and those that use it above.`,
    ),
    '',
    `- Used by: ${context.list(chapter, users)}.`,
    `- Uses: ${context.list(chapter, uses)}.`,
  ];
  if (planned) {
    lines.push('- Planned; no implemented imports yet.');
  }
  return lines.join('\n');
}

/** The roadmap's sections: each planned component under its phase, then the promotions. */
function roadmapRegion(data, context) {
  const lines = [];
  for (const { phase, ids } of plannedPhases(data)) {
    lines.push(`## ${phase.title}`, '');
    for (const id of ids) {
      const component = data.components.get(id);
      lines.push(
        `### ${component.name}`,
        '',
        `A planned public component that ${phase.title} adds. It is not in the current release.`,
        '',
        oneHop(data, context, id, ROADMAP),
        '',
      );
    }
  }
  if (data.promotions.size > 0) {
    lines.push('## Promotions', '');
    for (const [name, phase] of [...data.promotions].sort(([a], [b]) => codepoints(a, b))) {
      const id = [...data.components.values()].find((component) => component.name === name).id;
      lines.push(
        `- ${context.link(ROADMAP, id)} is internal today; ${phase.title} makes it public.`,
      );
    }
    lines.push('');
  }
  return lines.join('\n').trimEnd();
}

// ---------------------------------------------------------------------------------------------
// Regions

function wrap(kind, name, body) {
  return `<!-- hielo:graph begin ${kind}${name ? ` ${name}` : ''} -->\n${body}\n<!-- hielo:graph end -->`;
}

/** The chapter's text with every generated region removed. */
const strip = (text) => text.replace(REGION, '');

/** Every chapter's expected text, with its generated regions rendered from `data`. */
export function render(root, data) {
  const texts = new Map(
    chapters(root).map((chapter) => [
      chapter,
      readFileSync(join(root, DOCS, 'src', chapter), 'utf8'),
    ]),
  );
  const marked = markers(new Map([...texts].map(([chapter, text]) => [chapter, strip(text)])));
  const names = new Map(
    [...data.components.values()].map((component) => [component.name, component]),
  );
  for (const [name, target] of marked) {
    const component = names.get(name);
    if (component === undefined) {
      throw new Refusal(
        `${target.chapter}: a marker names ${name || 'nothing'}, which is not a component`,
      );
    }
    if (component.status === 'planned') {
      throw new Refusal(`${target.chapter}: ${name} is planned, so its place is the roadmap`);
    }
  }
  const missing = [...data.components.values()]
    .filter((component) => component.status !== 'planned' && !marked.has(component.name))
    .map(({ name }) => name);
  if (missing.length > 0) {
    throw new Refusal(`no marker in the manual for ${missing.join(', ')}`);
  }
  const slots = new Map(Object.keys(SLOTS).map((kind) => [kind, []]));
  for (const [chapter, text] of texts) {
    for (const [, kind] of text.matchAll(SLOT)) {
      if (!slots.has(kind)) {
        throw new Refusal(`${chapter}: unknown slot ${kind}`);
      }
      slots.get(kind).push(chapter);
    }
  }
  for (const [kind, found] of slots) {
    if (found.length !== 1 || found[0] !== SLOTS[kind]) {
      throw new Refusal(
        `the ${kind} slot belongs once in ${SLOTS[kind]}, found in [${found.join(', ')}]`,
      );
    }
  }

  // Targets: a component in the source goes to its marker; a planned one to its roadmap
  // section, whose anchor mdBook computes from the roadmap as rendered.
  const targets = new Map();
  for (const component of data.components.values()) {
    if (component.status !== 'planned') {
      targets.set(component.id, marked.get(component.name));
    }
  }
  const context = {
    hrefs: (from) => new Map([...targets].map(([id, target]) => [id, href(from, target)])),
    link: (from, id) => `[${data.components.get(id).name}](${href(from, targets.get(id))})`,
    list: (from, ids) =>
      ids.length === 0 ? 'none' : ids.map((id) => context.link(from, id)).join(', '),
  };
  const roadmapText = strip(texts.get(ROADMAP)).replace(
    SLOT,
    (slot) => `${slot}\n\n${roadmapRegion(data, { ...context, link: () => '' })}`,
  );
  const plannedNames = new Map(
    [...data.components.values()]
      .filter(({ status }) => status === 'planned')
      .map((c) => [c.name, c]),
  );
  walkHeadings(roadmapText, (line, heading) => {
    const match = /^### (\S+)$/.exec(line);
    if (match && plannedNames.has(match[1])) {
      targets.set(plannedNames.get(match[1]).id, { chapter: ROADMAP, anchor: heading.anchor });
    }
  });

  const expected = new Map();
  for (const [chapter, original] of texts) {
    let text = strip(original);
    // A region owns the blank lines around it; a chapter's other bytes are the author's.
    const after = (whole, offset, all) => (offset + whole.length === all.length ? '\n' : '\n\n');
    text = text.replace(
      /(<!-- hielo:component ([A-Za-z0-9]+) -->)\n*/g,
      (whole, marker, name, offset, all) => {
        const id = names.get(name).id;
        return `${marker}\n\n${wrap('one-hop', name, oneHop(data, context, id, chapter))}${after(whole, offset, all)}`;
      },
    );
    text = text.replace(
      /(<!-- hielo:graph slot ([a-z-]+) -->)\n*/g,
      (whole, slot, kind, offset, all) => {
        const body = { full: fullRegion, planned: plannedRegion, roadmap: roadmapRegion }[kind](
          data,
          context,
        );
        return `${slot}\n\n${wrap(kind, null, body)}${after(whole, offset, all)}`;
      },
    );
    expected.set(chapter, text);
  }
  return { texts, expected };
}

/** Each difference between the manual's regions and the expected ones, as report lines. */
export function differences(texts, expected) {
  const report = [];
  const regions = (text) =>
    new Map(
      [...text.matchAll(REGION)].map(([, kind, name, body]) => [
        `${kind}${name ? ` ${name}` : ''}`,
        body,
      ]),
    );
  for (const [chapter, text] of expected) {
    const original = texts.get(chapter);
    if (original === text) {
      continue;
    }
    const want = regions(text);
    const have = regions(original);
    let named = false;
    for (const [key, body] of want) {
      if (!have.has(key)) {
        report.push(`${chapter}: missing region ${key}`);
        named = true;
      } else if (have.get(key) !== body) {
        report.push(`${chapter}: stale region ${key}`);
        const old = new Set(
          have
            .get(key)
            .split('\n')
            .filter((line) => line.startsWith('- ')),
        );
        const now = new Set(body.split('\n').filter((line) => line.startsWith('- ')));
        for (const line of old) {
          if (!now.has(line)) {
            report.push(`    - ${line.slice(2)}`);
          }
        }
        for (const line of now) {
          if (!old.has(line)) {
            report.push(`    + ${line.slice(2)}`);
          }
        }
        named = true;
      }
    }
    for (const key of have.keys()) {
      if (!want.has(key)) {
        report.push(`${chapter}: unexpected region ${key}`);
        named = true;
      }
    }
    if (!named) {
      report.push(`${chapter}: the text around its generated regions differs`);
    }
  }
  return report;
}

// ---------------------------------------------------------------------------------------------
// Command

function options(argv) {
  const value = (flag) => {
    const at = argv.indexOf(flag);
    if (at === -1) {
      return undefined;
    }
    if (argv[at + 1] === undefined || argv[at + 1].startsWith('-')) {
      throw new Error(`${flag} needs a value`);
    }
    return argv[at + 1];
  };
  const modes = ['--check', '--write'].filter((flag) => argv.includes(flag));
  const planned = value('--planned');
  if (modes.length !== 1 || planned === undefined) {
    throw new Error(
      'usage: component-graph.mjs --planned <file> (--check | --write) [--root <workspace>]',
    );
  }
  const root = value('--root');
  return {
    mode: modes[0].slice(2),
    planned: resolve(planned),
    root: root === undefined ? fileURLToPath(new URL('..', import.meta.url)) : resolve(root),
  };
}

function main() {
  let settings;
  let outcome;
  try {
    settings = options(process.argv.slice(2));
    const data = inventory(settings.root, readPlanned(settings.planned));
    outcome = { data, ...render(settings.root, data) };
  } catch (error) {
    if (error instanceof Refusal) {
      console.error(`COMPONENT GRAPH FAIL ${error.message}`);
      process.exit(1);
    }
    console.error(`COMPONENT GRAPH ERROR ${error.message}`);
    process.exit(2);
  }
  const { data, texts, expected } = outcome;
  const counts = `${[...data.components.values()].filter(({ status }) => status !== 'planned').length} components in the source, ${data.edges.length} imports between them, ${[...data.components.values()].filter(({ status }) => status === 'planned').length} planned`;
  const report = differences(texts, expected);
  if (settings.mode === 'write') {
    for (const [chapter, text] of expected) {
      if (texts.get(chapter) !== text) {
        writeFileSync(join(settings.root, DOCS, 'src', chapter), text);
      }
    }
    console.log(
      `COMPONENT GRAPH WRITTEN ${counts}; ${report.length === 0 ? 'nothing changed' : `${report.filter((line) => !line.startsWith(' ')).length} regions rewritten`}`,
    );
    return;
  }
  if (report.length > 0) {
    console.error(
      [
        `COMPONENT GRAPH FAIL ${counts}; the manual differs (run ./bin/component-graph write):`,
        ...report,
      ].join('\n'),
    );
    process.exit(1);
  }
  console.log(`COMPONENT GRAPH PASS ${counts}`);
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
