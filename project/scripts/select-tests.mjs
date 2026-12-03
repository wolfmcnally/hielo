// The product tests a change can affect, or FULL with the reason when that cannot be bounded.
//
// Called with `--request <file>` by the repository's test entry points, which then run exactly the
// answered members and verify them against discovery; `--explain <path>...` answers for the working
// tree against HEAD and says why. The answer is one framed block (see `frame`), so a truncated
// answer is detectable. The map's classes are described in `test-map.json`'s comment; anything this
// file cannot classify, resolve or bound answers FULL.
//
// Consumers are the reverse edges between components in the production module graph: a changed
// component reaches every component that imports it, transitively, and never through the public
// barrels. Any change to a non-component module is FULL, because its evaluation effects (top-level
// code, re-exports, side-effect imports) reach importers this analysis does not bound; so is a
// change to a component any such module imports, directly or through the components above it.
// What a test exercises is read from its own imports and, for a browser spec, from the pages its
// navigation opens: the playground's own dispatch in App.svelte maps each literal address to its
// page. Only a literal `page.goto('...')` and a direct call of a declared helper count as
// navigation; any other form makes the spec cross-cutting.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parse as parseSvelte } from 'svelte/compiler';
import ts from 'typescript';

import { catalog } from '../docs/examples/catalog.mjs';
import { browserProfile, releaseSpec, touchSpec } from './browser-profile.mjs';
import { aliases, analyze, resolveSpecifier, specifiersOf } from './module-graph.mjs';
import { listPlaywright, listVitest, SUITES } from './test-discovery.mjs';

export const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAP = 'scripts/test-map.json';
const INDEX = 'packages/svelte/src/lib/index.ts';
const BARRELS = new Set([INDEX, 'packages/core/src/index.ts']);
const PLAYGROUND = 'apps/playground/';
const APP = `${PLAYGROUND}src/App.svelte`;
const FIXTURES = `${SUITES.e2e}fixtures.ts`;
const EXAMPLES_SPEC = `${SUITES.manual}examples.spec.mjs`;
const GRAPH_SPEC = `${SUITES.manual}component-graph.spec.mjs`;
const FIGURE = '<figure class="cg-figure"';
const CITED = /The complete example is `project\/([^`]+)`/g;
const FS_READ = /readFileSync|readdirSync|globSync|readdir\(/;
// Any route-changing action other than a literal page.goto or a declared helper call: URL waits,
// history, reloads, link clicks and anything naming the location or hash.
const OTHER_NAVIGATION =
  /waitForURL|toHaveURL|\blocation\b|\bhash\b|\bhistory\b|goBack|goForward|\.reload\(|getByRole\(\s*['"`]link['"`]|\bhref\b|locator\(\s*['"`]a(?![\w-])/;
// A page that changes the route itself.
const PAGE_NAVIGATION =
  /location\.(?:hash|href|search|pathname)\s*=[^=]|location\.(?:assign|replace|reload)\(|history\.\w+\(/;
const LOCAL_CODE = /\.(ts|mjs|js|svelte)$/;

class Full extends Error {}

const WILDCARDS = { '**/': '(?:.*/)?', '**': '.*', '*': '[^/]*', '?': '[^/]' };
const glob = (pattern) =>
  new RegExp(
    `^${pattern
      .split(/(\*\*\/|\*\*|\*|\?)/)
      .map((part) => WILDCARDS[part] ?? part.replace(/[.+^$()|[\]\\{}]/g, '\\$&'))
      .join('')}$`,
  );
const matches = (patterns, path) => patterns.some((pattern) => glob(pattern).test(path));
const sha256 = (text) => createHash('sha256').update(text).digest('hex');

function git(root, args) {
  const result = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  if (result.status !== 0) {
    throw new Full(`git ${args[0]} failed: ${(result.stderr || '').trim().split('\n')[0]}`);
  }
  return result.stdout;
}

export function loadMap(root = ROOT) {
  return JSON.parse(readFileSync(join(root, MAP), 'utf8'));
}

/** What the runners themselves would run: Vitest files, e2e spec files, manual cases. */
export function discover(root = ROOT) {
  const manual = listPlaywright(root, 'manual');
  const e2e = listPlaywright(root, 'e2e');
  return {
    vitest: listVitest(root),
    e2e: [...new Set(e2e.map((test) => test.file))].sort(),
    manual: [...new Map(manual.map((t) => [`${t.file}\t${t.title}`, t])).values()],
    cases: [...e2e, ...manual],
  };
}

/** The first path, the path itself or an ancestor, that is a symbolic link; null if none. */
export function linkedPath(root, path, seen = new Map()) {
  const parts = path.split('/');
  for (let i = 1; i <= parts.length; i += 1) {
    const prefix = parts.slice(0, i).join('/');
    if (!seen.has(prefix)) {
      seen.set(
        prefix,
        lstatSync(join(root, prefix), { throwIfNoEntry: false })?.isSymbolicLink() ?? false,
      );
    }
    if (seen.get(prefix)) return prefix;
  }
  return null;
}

// -------------------------------------------------------------------------------------------
// Imports: the value bindings each local file takes from each specifier.

function scriptImports(code, fileName) {
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const found = new Map();
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node)) continue;
    const clause = node.importClause;
    if (clause?.phaseModifier === ts.SyntaxKind.TypeKeyword) continue;
    const names = [];
    let all = clause === undefined;
    if (clause?.name) names.push('default');
    const bindings = clause?.namedBindings;
    if (bindings && ts.isNamespaceImport(bindings)) all = true;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) {
        if (!element.isTypeOnly) names.push((element.propertyName ?? element.name).text);
      }
    }
    const previous = found.get(node.moduleSpecifier.text) ?? { names: [], count: 0 };
    found.set(node.moduleSpecifier.text, {
      names: all || previous.names === null ? null : [...previous.names, ...names],
      count: previous.count + 1,
    });
  }
  return found;
}

/**
 * The value imports of a local file as { specifier, names }: names are the bindings taken by an
 * import declaration, or null for anything else (a namespace, a side effect, a re-export, a
 * literal import() in a script or in component markup). A computed import() is FULL.
 */
function importsOf(m, file) {
  const code = m.read(file);
  const named = new Map();
  if (file.endsWith('.svelte')) {
    const ast = parseSvelte(code, { modern: true, filename: file });
    for (const script of [ast.module, ast.instance].filter((s) => s != null)) {
      for (const [specifier, names] of scriptImports(
        code.slice(script.content.start, script.content.end),
        file,
      )) {
        named.set(specifier, names);
      }
    }
  } else {
    for (const [specifier, names] of scriptImports(code, file)) named.set(specifier, names);
  }
  if (/import\.meta\.glob/.test(code)) throw new Full(`unbounded loader in ${file}`);
  // The production graph's own reader finds every evaluated specifier, markup included. A
  // specifier is reduced to its named bindings only when every use of it is a named static
  // import; a dynamic, namespace, side-effect or re-export use of the same one dominates.
  const all = m.read === m.disk ? specifiersOf(m.root, file) : specifiersFromText(file, code);
  const uses = new Map();
  for (const [specifier] of all) {
    if (specifier === null) throw new Full(`computed import() in ${file}`);
    uses.set(specifier, (uses.get(specifier) ?? 0) + 1);
  }
  return [...uses].map(([specifier, count]) => {
    const declared = named.get(specifier);
    const names = declared && declared.count === count ? declared.names : null;
    return { specifier, names };
  });
}

/** specifiersOf for in-memory text, through a scratch copy at the same relative path. */
function specifiersFromText(file, code) {
  const directory = mkdtempSync(join(tmpdir(), 'hielo-specifiers-'));
  try {
    const copy = join(directory, file);
    mkdirSync(posix.dirname(copy), { recursive: true });
    writeFileSync(copy, code);
    return specifiersOf(directory, file);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

// -------------------------------------------------------------------------------------------
// The model of the checkout: production graph, components, consumers, routes, local files.

/** Components a non-component production module imports directly, other than the public barrels. */
export function throughModuleOf(graph) {
  const found = new Set();
  for (const [file, targets] of graph) {
    if (file.endsWith('.svelte') || BARRELS.has(file)) continue;
    for (const target of targets) if (target.endsWith('.svelte')) found.add(target);
  }
  return found;
}

export function model(root = ROOT, overrides = {}) {
  const disk = (path) => readFileSync(join(root, path), 'utf8');
  const read = Object.keys(overrides).length === 0 ? disk : (path) => overrides[path] ?? disk(path);
  const { graph, refusals } = analyze(root);
  if (refusals.length > 0) throw new Full(`the module graph refuses: ${refusals[0]}`);
  const users = new Map();
  for (const [from, targets] of graph) {
    if (!from.endsWith('.svelte')) continue;
    for (const to of targets) {
      if (!to.endsWith('.svelte')) continue;
      if (!users.has(to)) users.set(to, new Set());
      users.get(to).add(from);
    }
  }
  // The public names of components: the barrel's `export { default as X } from './X.svelte'`.
  const exported = new Map();
  for (const statement of disk(INDEX).split(';')) {
    const text = statement.trim();
    if (!/\.svelte['"]$/.test(text) || /^(export|import) type /.test(text)) continue;
    const match = /^export \{ default as (\w+) \} from '\.\/([^']+)'$/.exec(text);
    if (match === null) throw new Full(`guard: ${INDEX} names a component in an unread form`);
    exported.set(match[1], `packages/svelte/src/lib/${match[2]}`);
  }
  const seen = new Map();
  const tracked = [];
  for (const path of git(root, [
    'ls-files',
    '--cached',
    '--others',
    '--exclude-standard',
    '-z',
    '.',
  ])
    .split('\0')
    .filter(Boolean)) {
    const link = linkedPath(root, path, seen);
    if (link !== null) throw new Full(`symlink:${link}`);
    if (existsSync(join(root, path))) tracked.push(path);
  }
  const known = new Set([...graph.keys(), ...tracked.filter((path) => LOCAL_CODE.test(path))]);
  const m = {
    root,
    disk,
    read,
    graph,
    production: new Set(graph.keys()),
    users,
    throughModule: throughModuleOf(graph),
    exported,
    tracked,
    known,
    seen,
    alias: aliases(root),
    walks: new Map(),
  };
  m.routes = routesOf(m);
  return m;
}

/** Every component a file reaches through its local imports, and the local files it reaches. */
export function walk(m, start, skip = new Set()) {
  const key = `${start}\0${[...skip].sort().join('\0')}`;
  if (m.walks.has(key)) return m.walks.get(key);
  const result = { components: new Set(), files: new Set(), all: false, reads: [] };
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.pop();
    if (result.files.has(file) || skip.has(file)) continue;
    result.files.add(file);
    if (FS_READ.test(m.read(file))) result.reads.push(file);
    for (const { specifier, names } of importsOf(m, file)) {
      if (/^\.\.?\/.*\.json$/.test(specifier)) {
        const data = posix.join(posix.dirname(file), specifier);
        if (!existsSync(join(m.root, data)))
          throw new Full(`unresolved import '${specifier}' in ${file}`);
        result.files.add(data);
        continue;
      }
      let target = resolveSpecifier(m.root, file, specifier, m.alias, m.known);
      if (target.unresolved && /^\.\.?\//.test(specifier)) {
        // Vite also resolves an extensionless runes module: `./x.svelte` is `./x.svelte.ts`.
        const runes = `${posix.join(posix.dirname(file), specifier)}.ts`;
        if (m.known.has(runes)) target = { file: runes };
      }
      if (target.unresolved) throw new Full(`unresolved import '${specifier}' in ${file}`);
      if (target.file === undefined || target.leaf) continue;
      if (target.file === INDEX) {
        if (names === null) result.all = true;
        else
          for (const name of names)
            if (m.exported.has(name)) result.components.add(m.exported.get(name));
      } else if (m.production.has(target.file)) {
        if (target.file.endsWith('.svelte')) result.components.add(target.file);
      } else {
        queue.push(target.file);
      }
    }
  }
  m.walks.set(key, result);
  return result;
}

function consumers(m, component) {
  const reached = new Set([component]);
  const queue = [component];
  while (queue.length > 0) {
    for (const user of m.users.get(queue.pop()) ?? []) {
      if (!reached.has(user)) {
        reached.add(user);
        queue.push(user);
      }
    }
  }
  return reached;
}

// -------------------------------------------------------------------------------------------
// Routes: App.svelte's own dispatch, from an address's hash to the page it renders.

function routesOf(m) {
  const code = m.read(APP);
  const ast = parseSvelte(code, { modern: true, filename: APP });
  const imports = new Map();
  const derived = new Map();
  for (const node of ast.instance.content.body) {
    if (node.type === 'ImportDeclaration') {
      for (const specifier of node.specifiers) {
        if (specifier.type === 'ImportDefaultSpecifier' && node.source.value.startsWith('.')) {
          imports.set(specifier.local.name, posix.join(posix.dirname(APP), node.source.value));
        }
      }
    }
    if (node.type === 'VariableDeclaration') {
      for (const declaration of node.declarations) {
        let call = declaration.init;
        if (call?.type === 'CallExpression' && call.callee.name === '$derived')
          call = call.arguments[0];
        while (call?.type === 'TSAsExpression') call = call.expression;
        const regex = call?.type === 'CallExpression' && call.callee.object?.regex;
        const onHash =
          call?.arguments?.[0]?.name === 'hash' && call.callee.property?.name === 'exec';
        if (regex && onHash)
          derived.set(declaration.id.name, new RegExp(regex.pattern, regex.flags));
      }
    }
  }
  const matcher = (test) => {
    if (test.type === 'Identifier' && derived.has(test.name))
      return (hash) => derived.get(test.name).test(hash);
    if (test.type === 'BinaryExpression' && test.operator === '===' && test.left.name === 'hash') {
      return typeof test.right.value === 'string' ? (hash) => hash === test.right.value : null;
    }
    if (test.type === 'LogicalExpression' && test.operator === '||') {
      const [a, b] = [matcher(test.left), matcher(test.right)];
      return a && b ? (hash) => a(hash) || b(hash) : null;
    }
    const call = test.type === 'CallExpression' && test.callee;
    if (call && call.object?.name === 'hash' && call.property?.name === 'startsWith') {
      const [prefix] = test.arguments;
      return typeof prefix?.value === 'string' ? (hash) => hash.startsWith(prefix.value) : null;
    }
    return null;
  };
  const components = (fragment, found = []) => {
    for (const node of fragment?.nodes ?? []) {
      if (node.type === 'Component') found.push(node.name);
      components(node.fragment, found);
    }
    return found;
  };
  const pageOf = (fragment) => {
    const names = components(fragment);
    return names.length > 0 && names.every((name) => imports.has(name))
      ? names.map((n) => imports.get(n))
      : null;
  };
  const find = (fragment) => {
    for (const node of fragment?.nodes ?? []) {
      if (node.type === 'IfBlock') return node;
      const inner = find(node.fragment);
      if (inner) return inner;
    }
    return null;
  };
  const branches = [];
  let home = null;
  for (let block = find(ast.fragment); block !== null;) {
    branches.push({ match: matcher(block.test), pages: pageOf(block.consequent) });
    const next = block.alternate?.nodes?.find((node) => node.type === 'IfBlock' && node.elseif);
    if (next) {
      block = next;
    } else {
      home = pageOf(block.alternate);
      block = null;
    }
  }
  if (branches.length === 0) throw new Full(`guard: ${APP} has no route dispatch`);
  return { branches, home };
}

/** The playground pages a literal address opens, or null when it cannot be told. */
function pagesOf(m, address) {
  const url = new URL(address, 'http://playground.invalid/');
  if (url.pathname.endsWith('.html')) {
    const entry = `${PLAYGROUND}${url.pathname.slice(1)}`;
    if (!m.tracked.includes(entry)) return null;
    const scripts = [...m.read(entry).matchAll(/<script type="module" src="\/([^"]+)"/g)];
    return scripts.length > 0 ? scripts.map((match) => `${PLAYGROUND}${match[1]}`) : null;
  }
  if (url.pathname !== '/') return null;
  for (const branch of m.routes.branches) {
    if (branch.match === null) return null;
    if (branch.match(url.hash)) return branch.pages;
  }
  return m.routes.home;
}

// -------------------------------------------------------------------------------------------
// Navigation: the narrow forms this selector accepts, and nothing else.

function sourceOf(code, fileName) {
  return ts.createSourceFile(fileName, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
}

/** Every string value a helper's goto argument can take, or null when it is not a literal choice. */
function literalChoices(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return [node.text];
  if (ts.isParenthesizedExpression(node)) return literalChoices(node.expression);
  if (ts.isConditionalExpression(node)) {
    const [a, b] = [literalChoices(node.whenTrue), literalChoices(node.whenFalse)];
    return a && b ? [...a, ...b] : null;
  }
  return null;
}

/** Each goto call in a source and the occurrences of the word goto; [args] and a count. */
function gotoCalls(source) {
  const calls = [];
  let words = 0;
  const visit = (node) => {
    if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && node.text === 'goto') words += 1;
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === 'goto'
    ) {
      calls.push(node.arguments);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return { calls, words };
}

/** The declared helpers' addresses, checked against fixtures.ts; FULL when they disagree. */
function helperRoutes(m, map) {
  const code = m.read(FIXTURES);
  const source = sourceOf(code, FIXTURES);
  const routes = new Map();
  for (const statement of source.statements) {
    const text = statement.getText(source);
    const { calls, words } = gotoCalls(sourceOf(text, FIXTURES));
    const name = ts.isFunctionDeclaration(statement) ? statement.name?.text : null;
    if (words === 0 && !OTHER_NAVIGATION.test(text)) continue;
    const entry = name ? map.helpers[name] : undefined;
    if (!entry) throw new Full(`guard: ${FIXTURES} navigates outside a declared helper`);
    if (OTHER_NAVIGATION.test(text) || words !== calls.length) {
      throw new Full(`guard: helper ${name} navigates in an unsupported form`);
    }
    const choices = calls.map(([argument]) => (argument ? literalChoices(argument) : null));
    const literal = choices.every((choice) => choice !== null);
    if (literal !== !entry.cross)
      throw new Full(`guard: helper ${name} is declared ${entry.cross ? 'cross' : 'literal'}`);
    if (literal) {
      const found = new Set(choices.flat());
      if (!sameSet(found, new Set(entry.routes ?? [])))
        throw new Full(`guard: helper ${name} routes differ`);
    }
    routes.set(name, literal ? [...new Set(choices.flat())] : null);
  }
  for (const name of Object.keys(map.helpers)) {
    if (!routes.has(name))
      throw new Full(`guard: helper ${name} is not a navigating function in ${FIXTURES}`);
  }
  return routes;
}

/**
 * A spec's navigation: { gotos, helpers } of literal page.goto calls and direct calls of helpers
 * imported by their own names, or { cross: reason } for any other form.
 */
function navigation(m, spec, helperNames) {
  const code = m.read(spec);
  if (OTHER_NAVIGATION.test(code)) return { cross: 'navigates by URL change' };
  const source = sourceOf(code, spec);
  const { calls, words } = gotoCalls(source);
  const gotos = new Set();
  for (const [argument, ...rest] of calls) {
    if (
      !argument ||
      !(ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument))
    ) {
      return { cross: 'navigates to a computed address' };
    }
    if (rest.length > 1 || (rest[0] && !ts.isObjectLiteralExpression(rest[0]))) {
      return { cross: 'navigates with unsupported arguments' };
    }
    gotos.add(argument.text);
  }
  if (words !== calls.length) return { cross: 'navigates in an unsupported form' };
  const imported = new Set();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const from = statement.moduleSpecifier.text;
    if (!from.startsWith('.')) continue;
    if (from !== './fixtures') {
      const target = resolveSpecifier(m.root, spec, from, m.alias, m.known);
      if (target.file && /\bgoto\b/.test(m.read(target.file)))
        return { cross: 'imports a navigating wrapper' };
      continue;
    }
    const bindings = statement.importClause?.namedBindings;
    if (bindings && !ts.isNamedImports(bindings))
      return { cross: 'imports the fixtures as a namespace' };
    for (const element of bindings?.elements ?? []) {
      const name = (element.propertyName ?? element.name).text;
      if (!helperNames.has(name)) continue;
      if (element.propertyName) return { cross: `imports ${name} under another name` };
      imported.add(name);
    }
  }
  const helpers = new Set();
  let references = 0;
  const visit = (node) => {
    if (ts.isIdentifier(node) && imported.has(node.text)) {
      references += 1;
      if (ts.isCallExpression(node.parent) && node.parent.expression === node)
        helpers.add(node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  // Each helper name may appear once in its import and otherwise only as the callee of a call.
  if (references !== imported.size + countCalls(source, imported)) {
    return { cross: 'uses a helper other than by calling it' };
  }
  return { gotos, helpers };
}

function countCalls(source, names) {
  let count = 0;
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      names.has(node.expression.text)
    )
      count += 1;
    ts.forEachChild(node, visit);
  };
  visit(source);
  return count;
}

const sameSet = (a, b) => a.size === b.size && [...a].every((item) => b.has(item));

// -------------------------------------------------------------------------------------------
// The guard: the map must describe the checkout exactly, or nothing scoped is answered.

function guard(m, map, found) {
  const profile = browserProfile();
  const helperNames = new Set(Object.keys(map.helpers));
  const helpers = helperRoutes(m, map);
  const specs = new Set(Object.keys(map.e2e));
  if (!profile.touch && !specs.delete(touchSpec)) {
    throw new Full(`guard: e2e map is missing release-only ${touchSpec}`);
  }
  if (profile.name !== 'release' && !specs.delete(releaseSpec)) {
    throw new Full(`guard: e2e map is missing release-only ${releaseSpec}`);
  }
  if (!sameSet(specs, new Set(found.e2e))) {
    const missing = found.e2e.filter((file) => !specs.has(file));
    const extra = [...specs].filter((file) => !found.e2e.includes(file));
    throw new Full(`guard: e2e map differs from discovery (missing ${missing}; extra ${extra})`);
  }
  const plans = new Map();
  for (const [spec, entry] of Object.entries(map.e2e)) {
    if (!specs.has(spec)) continue;
    const kinds = [
      'cross' in entry,
      'standalone' in entry,
      'goto' in entry || 'helpers' in entry,
    ].filter(Boolean);
    if (kinds.length !== 1) throw new Full(`guard: ${spec} needs exactly one class`);
    const nav = navigation(m, spec, helperNames);
    if (entry.cross) {
      plans.set(spec, { cross: entry.cross });
      continue;
    }
    if (nav.cross) throw new Full(`guard: ${spec} ${nav.cross} but is not declared cross`);
    if (entry.standalone) {
      if (nav.gotos.size > 0 || nav.helpers.size > 0)
        throw new Full(`guard: standalone ${spec} navigates`);
      plans.set(spec, { pages: [] });
      continue;
    }
    if (!sameSet(nav.gotos, new Set(entry.goto ?? []))) {
      throw new Full(`guard: ${spec} goto calls differ from its declaration`);
    }
    if (!sameSet(nav.helpers, new Set(entry.helpers ?? []))) {
      throw new Full(`guard: ${spec} helper calls differ from its declaration`);
    }
    if (nav.gotos.size + nav.helpers.size === 0)
      throw new Full(`guard: ${spec} declares no navigation`);
    const addresses = [...nav.gotos];
    let unbounded = false;
    for (const name of nav.helpers) {
      if (helpers.get(name) === null) unbounded = true;
      else addresses.push(...helpers.get(name));
    }
    const pages = addresses.map((address) => pagesOf(m, address));
    const navigating = (page) =>
      [...walk(m, page).files].some(
        (file) => LOCAL_CODE.test(file) && PAGE_NAVIGATION.test(m.read(file)),
      );
    plans.set(
      spec,
      unbounded || pages.some((page) => page === null)
        ? { cross: 'opens an address the dispatch does not bound' }
        : pages.flat().some(navigating)
          ? { cross: 'opens a page that changes the route' }
          : { pages: [...new Set(pages.flat())] },
    );
  }
  for (const file of found.vitest) {
    const reads = walk(m, file).reads.length > 0;
    const entry = map.vitest[file];
    if (reads && !(entry && (entry.inputs || entry.cross))) {
      throw new Full(`guard: ${file} reads files but declares no inputs`);
    }
  }
  for (const file of Object.keys(map.vitest)) {
    if (!found.vitest.includes(file))
      throw new Full(`guard: vitest map names ${file}, not discovered`);
  }
  for (const [owner, entry] of [...Object.entries(map.e2e), ...Object.entries(map.vitest)]) {
    if (!('inputs' in entry)) continue;
    if (!Array.isArray(entry.inputs) || entry.inputs.length === 0) {
      throw new Full(`guard: ${owner} declares empty inputs`);
    }
    for (const pattern of entry.inputs) {
      if (!m.tracked.some((path) => glob(pattern).test(path))) {
        throw new Full(`guard: ${owner} input ${pattern} matches nothing`);
      }
    }
  }
  const titles = found.manual.filter((test) => test.file === EXAMPLES_SPEC).map((t) => t.title);
  if (!sameSet(new Set(titles), new Set(Object.keys(map.manual.examples)))) {
    throw new Full('guard: examples.spec titles differ from the map');
  }
  for (const [title, declared] of Object.entries(map.manual.examples)) {
    const valid =
      declared === 'cross' ||
      (Array.isArray(declared) && declared.length > 0 && declared.every((name) => name in catalog));
    if (!valid) throw new Full(`guard: examples.spec "${title}" declares no catalog component`);
  }
  for (const file of new Set(found.manual.map((test) => test.file))) {
    if (file !== EXAMPLES_SPEC && file !== GRAPH_SPEC) {
      throw new Full(`guard: manual spec ${file} has no rule`);
    }
  }
  const knownEngines = browserProfile('release').engines;
  for (const skip of map.skips ?? []) {
    const projects = new Set(
      found.cases
        .filter((t) => t.file === skip.file && t.title === skip.title)
        .map((t) => t.project),
    );
    if (
      projects.size === 0 ||
      skip.projects.length === 0 ||
      !skip.projects.every(
        (project) =>
          projects.has(project) ||
          (knownEngines.includes(project) && !profile.engines.includes(project)),
      )
    ) {
      throw new Full(`guard: skip ${skip.file} "${skip.title}" names no discovered case`);
    }
  }
  for (const path of m.tracked) {
    if (classify(map, found, path).kind === 'unmapped') throw new Full(`guard: unmapped:${path}`);
  }
  return plans;
}

// -------------------------------------------------------------------------------------------
// Classification of one changed path, before its content is examined.

function classify(map, found, path) {
  for (const [reason, patterns] of Object.entries(map.full)) {
    if (matches(patterns, path)) return { kind: 'full', reason };
  }
  if (/^packages\/[^/]+\/src\/.*\.(ts|js)$/.test(path)) {
    return { kind: 'full', reason: 'non-component-module' };
  }
  if (/^packages\/svelte\/src\/lib\/.*\.svelte$/.test(path)) return { kind: 'component' };
  if (
    found.vitest.includes(path) ||
    found.e2e.includes(path) ||
    path === EXAMPLES_SPEC ||
    path === GRAPH_SPEC
  ) {
    return { kind: 'test' };
  }
  const snapshot = /^(apps\/playground\/e2e\/[^/]+)-snapshots\//.exec(path);
  if (snapshot) return { kind: 'snapshot', spec: snapshot[1] };
  if (/^docs\/src\/.*\.md$/.test(path)) return { kind: 'chapter' };
  if (
    /^(apps\/playground\/(src|e2e)|packages\/[^/]+\/test|tests)\/.*\.(ts|mjs|js|svelte)$/.test(path)
  ) {
    return { kind: 'local' };
  }
  if (inputOwners(map, path).length > 0) return { kind: 'input' };
  if (matches(map.untested, path)) return { kind: 'untested' };
  return { kind: 'unmapped' };
}

function inputOwners(map, path) {
  const owners = [];
  for (const [file, entry] of [...Object.entries(map.e2e), ...Object.entries(map.vitest)]) {
    if (entry.inputs && matches(entry.inputs, path)) owners.push(file);
  }
  return owners;
}

// -------------------------------------------------------------------------------------------
// Svelte file diffs: whether the changed lines can escape the file's own scope.

function changedLines(before, after) {
  const directory = mkdtempSync(join(tmpdir(), 'hielo-select-'));
  try {
    writeFileSync(join(directory, 'a'), before);
    writeFileSync(join(directory, 'b'), after);
    const result = spawnSync('git', ['diff', '--no-index', '-U0', '--no-color', 'a', 'b'], {
      cwd: directory,
      encoding: 'utf8',
    });
    if (result.status !== 0 && result.status !== 1) throw new Full('style diff failed');
    const old = [];
    const now = [];
    for (const match of result.stdout.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
      const [, a, b = '1', c, d = '1'] = match;
      for (let i = 0; i < Number(b); i += 1) old.push(Number(a) + i);
      for (let i = 0; i < Number(d); i += 1) now.push(Number(c) + i);
    }
    return { old, now };
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/**
 * The reason changed lines of one Svelte file's version can escape it, or null: a module script,
 * `:global`, a global at-rule, or a style line not wholly inside one local rule.
 */
function escapes(code, lines, file) {
  if (lines.length === 0) return null;
  const ast = parseSvelte(code, { modern: true, filename: file });
  const starts = [0];
  for (let i = 0; i < code.length; i += 1) if (code[i] === '\n') starts.push(i + 1);
  const rules = [];
  const collect = (node, globalAbove) => {
    for (const child of node?.children ?? []) {
      if (child.type === 'Rule') {
        const selector = code.slice(child.prelude.start, child.prelude.end);
        const isGlobal = globalAbove || selector.includes(':global');
        rules.push({ start: child.start, end: child.end, global: isGlobal });
        collect(child.block, isGlobal);
      } else if (child.type === 'Atrule') {
        // Only a conditional group around ordinary rules stays local; any other at-rule
        // (@font-face, @keyframes, @import, @layer, @property, @page, ...) can escape.
        const wrapper = ['media', 'supports', 'container'].includes(child.name);
        const isGlobal = globalAbove || !wrapper || /-global-|:global/.test(child.prelude);
        rules.push({ start: child.start, end: child.end, global: isGlobal });
        collect(child.block, isGlobal);
      }
    }
  };
  collect(ast.css, false);
  for (const line of lines) {
    const lineStart = starts[line - 1] ?? code.length;
    const lineEnd = (starts[line] ?? code.length + 1) - 1;
    const text = code.slice(lineStart, lineEnd);
    if (ast.module && ast.module.start <= lineEnd && ast.module.end >= lineStart)
      return 'module-script';
    if (text.includes(':global') || text.includes('-global-')) return 'global-style';
    if (!ast.css || ast.css.start > lineEnd || ast.css.end < lineStart) continue;
    if (text.trim() === '') continue;
    const from = lineStart + text.search(/\S/);
    const to = lineStart + text.trimEnd().length;
    const containing = rules.filter((rule) => rule.start <= from && rule.end >= to);
    if (containing.length === 0) return 'unclassified-style';
    if (containing.some((rule) => rule.global)) return 'global-style';
  }
  return null;
}

function svelteEscape(m, change, after) {
  if (change.status === 'A') {
    return after.includes(':global') ||
      after.includes('-global-') ||
      /<script[^>]*\bmodule\b/.test(after)
      ? 'new-global'
      : null;
  }
  if (!change.before) return 'before-unknown';
  const before = git(m.root, ['cat-file', 'blob', change.before]);
  const { old, now } = changedLines(before, after);
  return escapes(before, old, change.path) ?? escapes(after, now, change.path);
}

// -------------------------------------------------------------------------------------------
// Selection.

/** For each catalog entry, the components its variant sources import from the package. */
function catalogImports() {
  const used = new Map();
  for (const [name, entry] of Object.entries(catalog)) {
    const names = new Set([name]);
    let relative = false;
    for (const source of Object.values(entry.variants)) {
      for (const match of source.matchAll(/import\s*\{([^}]*)\}\s*from\s*'@wolfmcnally\/hielo'/g)) {
        for (const item of match[1].split(',')) {
          if (!item.trim().startsWith('type ')) names.add(item.trim().split(/\s+as\s+/)[0]);
        }
      }
      if (/from\s*'\.\.?\//.test(source)) relative = true;
    }
    used.set(name, { names, relative });
  }
  return used;
}

export async function select(
  changes,
  { root = ROOT, map = loadMap(root), found, m, after = {}, texts = {} } = {},
) {
  const why = [];
  const because = new Map();
  const add = (member, cause) => {
    if (!because.has(member)) because.set(member, cause);
  };
  try {
    const project = changes.filter((change) => change.path.startsWith('project/'));
    m ??= model(root, texts);
    found ??= discover(root);
    const read = (path) => after[path] ?? m.read(path);
    const plans = guard(m, map, found);
    const examplesUse = catalogImports();
    const dispatched = new Set([
      ...m.routes.branches.flatMap((branch) => branch.pages ?? []),
      ...(m.routes.home ?? []),
    ]);
    const shell = walk(m, APP, dispatched);
    const exercised = (spec) => {
      const parts = [spec, ...plans.get(spec).pages].map((page) => walk(m, page));
      return {
        components: new Set([...shell.components, ...parts.flatMap((p) => [...p.components])]),
        files: new Set([...shell.files, ...parts.flatMap((p) => [...p.files])]),
        all: shell.all || parts.some((p) => p.all),
      };
    };
    const testsReaching = (predicate) => {
      const hits = [];
      for (const spec of found.e2e) {
        if (plans.get(spec).pages && predicate(exercised(spec))) hits.push(`e2e ${spec}`);
      }
      for (const file of found.vitest) {
        if (!map.vitest[file]?.cross && predicate(walk(m, file))) hits.push(`vitest ${file}`);
      }
      return hits;
    };
    let productChange = false;
    const examples = found.manual.filter((test) => test.file === EXAMPLES_SPEC);
    const graphTests = found.manual.filter((test) => test.file === GRAPH_SPEC);
    const manualMember = (test) => `manual ${test.file}\t${test.title}`;
    const memberOf = (file) => (file.startsWith(SUITES.e2e) ? `e2e ${file}` : `vitest ${file}`);
    const chapters = m.tracked.filter((p) => p.startsWith('docs/src/') && p.endsWith('.md'));
    for (const change of project) {
      const path = change.path.slice('project/'.length);
      const link = linkedPath(root, path, m.seen);
      if (link !== null) throw new Full(`symlink:${link}`);
      if (change.status === 'D') throw new Full(`deleted:${path}`);
      const kind = classify(map, found, path);
      why.push(`why ${path}: ${kind.kind}${kind.reason ? ` ${kind.reason}` : ''}`);
      if (kind.kind === 'full') throw new Full(`${kind.reason}:${path}`);
      if (kind.kind === 'unmapped') throw new Full(`unmapped:${path}`);
      if (path.endsWith('.svelte') && (kind.kind === 'component' || kind.kind === 'local')) {
        const escape = svelteEscape(m, { ...change, path }, read(path));
        if (escape) throw new Full(`${escape}:${path}`);
      }
      if (kind.kind === 'component') {
        const affected = consumers(m, path);
        const through = [...affected].find((component) => m.throughModule.has(component));
        if (through) throw new Full(`reached-through-module:${through}`);
        productChange = true;
        const hit = (e) => e.all || [...e.components].some((c) => affected.has(c));
        for (const member of testsReaching(hit)) add(member, `consumer of ${path}`);
        const names = new Set(
          [...affected].map((file) =>
            file
              .split('/')
              .pop()
              .replace(/\.svelte$/, ''),
          ),
        );
        for (const test of examples) {
          const declared = map.manual.examples[test.title];
          if (declared === 'cross') continue;
          const reached = declared.some((name) => {
            const entry = examplesUse.get(name);
            return !entry || entry.relative || [...entry.names].some((used) => names.has(used));
          });
          if (reached) add(manualMember(test), `example of a consumer of ${path}`);
        }
      } else if (kind.kind === 'test') {
        if (path === EXAMPLES_SPEC || path === GRAPH_SPEC) {
          for (const test of found.manual.filter((t) => t.file === path))
            add(manualMember(test), 'changed');
        } else {
          add(memberOf(path), 'changed');
        }
      } else if (kind.kind === 'snapshot') {
        if (!found.e2e.includes(kind.spec)) throw new Full(`undiscovered-snapshot:${path}`);
        add(`e2e ${kind.spec}`, `snapshot ${path}`);
      } else if (kind.kind === 'chapter') {
        const before = change.before ? git(root, ['cat-file', 'blob', change.before]) : '';
        for (const test of examples) add(manualMember(test), `chapter ${path}`);
        if (before.includes(FIGURE) || read(path).includes(FIGURE) || !change.before) {
          const page = path.slice('docs/src/'.length).replace(/\.md$/, '.html');
          for (const test of graphTests) {
            const last = test.title.split(' › ').pop();
            const geometry = / \((web|fallback) font\): /.test(last);
            if (!geometry || last.startsWith(`${page} (`))
              add(manualMember(test), `figure chapter ${path}`);
          }
        }
      } else if (kind.kind === 'local') {
        productChange = true;
        const hits = testsReaching((e) => e.files.has(path));
        if (hits.length === 0) throw new Full(`unreached-local:${path}`);
        for (const member of hits) add(member, `imports ${path}`);
      }
      // Declared inputs select their readers whatever else the path is (when discovered in this profile).
      for (const owner of inputOwners(map, path)) {
        if (!owner.startsWith(SUITES.e2e) || plans.has(owner)) {
          add(memberOf(owner), `input ${path}`);
        }
      }
      // A cited example source also feeds the snippet proof.
      if (
        chapters.some((chapter) => [...m.read(chapter).matchAll(CITED)].some((c) => c[1] === path))
      ) {
        add('vitest tests/docs-snippets.test.mjs', 'cited by a chapter');
      }
    }
    if (productChange) {
      for (const [spec, plan] of plans) if (plan.cross) add(`e2e ${spec}`, `cross: ${plan.cross}`);
      for (const [file, entry] of Object.entries(map.vitest))
        if (entry.cross) add(`vitest ${file}`, `cross: ${entry.cross}`);
      for (const test of examples) {
        if (map.manual.examples[test.title] === 'cross')
          add(manualMember(test), 'cross: gallery-wide');
      }
    }
    const members = [...because.keys()].sort();
    const tested = project.some((c) => classify(map, found, c.path.slice(8)).kind !== 'untested');
    if (members.length === 0 && tested) throw new Full('empty-selection-for-tested-change');
    return { mode: 'SCOPED', members, why, because };
  } catch (error) {
    const reason =
      error instanceof Full
        ? error.message
        : `selector-error:${String(error.message).split('\n')[0]}`;
    return { mode: 'FULL', reason, members: [], why, because };
  }
}

/** The framed answer: header, members, and a trailer that makes truncation detectable. */
export function frame(result) {
  const body = result.members.join('\n');
  const head = result.mode === 'FULL' ? `FULL ${result.reason}` : `SCOPED ${result.members.length}`;
  return [
    'SELECT v1',
    head,
    ...result.members,
    `END ${result.members.length} ${sha256(body)}`,
  ].join('\n');
}

function explainChanges(root, paths) {
  return paths.map((path) => {
    const project = path.startsWith('project/') ? path : `project/${path}`;
    const inner = project.slice('project/'.length);
    const blob = spawnSync('git', ['rev-parse', '--verify', '-q', `HEAD:./${inner}`], {
      cwd: root,
      encoding: 'utf8',
    });
    const exists = existsSync(join(root, inner));
    const before = blob.status === 0 ? blob.stdout.trim() : null;
    return { path: project, status: !exists ? 'D' : before ? 'M' : 'A', before };
  });
}

async function main(argv) {
  const [flag, ...rest] = argv;
  let changes;
  if (flag === '--request' && rest.length === 1) {
    const request = JSON.parse(readFileSync(rest[0], 'utf8'));
    if (request.schema !== 'agentic.select-request.v1' || !Array.isArray(request.changes)) {
      console.log(frame({ mode: 'FULL', reason: 'malformed-request', members: [] }));
      return 0;
    }
    changes = request.changes;
  } else if (flag === '--explain' && rest.length > 0) {
    changes = explainChanges(ROOT, rest);
  } else {
    console.error('usage: select-tests.mjs --request <file> | --explain <path>...');
    return 2;
  }
  const result = await select(changes);
  console.log(frame(result));
  if (flag === '--explain') {
    for (const line of result.why) console.log(line);
    for (const [member, cause] of result.because) console.log(`because ${member}: ${cause}`);
  }
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).then(
    (code) => process.exit(code),
    (error) => {
      console.error(`select-tests: ${error.stack ?? error}`);
      process.exit(1);
    },
  );
}
