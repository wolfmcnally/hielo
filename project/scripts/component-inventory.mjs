// Component inventory and manual marker discovery, shared by the component graph generator
// and the manual examples builder without pulling in graph-layout dependencies (`d3-force`,
// `@msagl/core`).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { analyze } from './module-graph.mjs';

const SVELTE_LIB = 'packages/svelte/src/lib/';
const INDEX = `${SVELTE_LIB}index.ts`;
const DOCS = 'docs';
const MARKER = /<!-- hielo:component ([A-Za-z0-9]*) -->/g;

/** A finding that makes the manual or the source unfit to draw: exit 1, like a stale region. */
export class Refusal extends Error {}

/** Orders strings by code point, the same under every locale. */
export const codepoints = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Components, keyed by id (the package-relative file, or `planned:Name`), with their
 * visibility, status and declaring phase; the direct imports between components; and the
 * internal components a phase plans to make public.
 */
export function inventory(root, planned = []) {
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

export function chapters(root) {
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
export function walkHeadings(text, visit) {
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
